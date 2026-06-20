"""
Tests for auth_service.py - registration, login, password reset, token lifecycle.
"""
from __future__ import annotations
import uuid
from django.test import SimpleTestCase, override_settings
from apps.rhinopeak.data.mongo import collection, ensure_indexes, mongo_client
from apps.rhinopeak.services.auth_service import (
    register_user, login_user, refresh_session, logout,
    request_password_reset, reset_password,
)


class AuthServiceTestCase(SimpleTestCase):
    maxDiff = None

    @classmethod
    def setUpClass(cls):
        cls.mongo_database_name = f'rhinopeak_test_auth_{uuid.uuid4().hex}'
        cls.settings_override = override_settings(
            MONGO_DB_NAME=cls.mongo_database_name,
            PLATFORM_SETUP_TOKEN='test-platform-setup-token',
            EXPOSE_RESET_TOKEN=True,
            RATE_LIMIT_AUTH_MAX_ATTEMPTS=9999,
            RATE_LIMIT_PASSWORD_RESET_MAX=9999,
        )
        cls.settings_override.enable()
        mongo_client.cache_clear()
        super().setUpClass()

    @classmethod
    def tearDownClass(cls):
        try:
            mongo_client().drop_database(cls.mongo_database_name)
            mongo_client.cache_clear()
        finally:
            super().tearDownClass()
            cls.settings_override.disable()

    def setUp(self):
        mongo_client().drop_database(self.mongo_database_name)
        ensure_indexes()
        self.suffix = uuid.uuid4().hex[:10]

    # ─── REGISTER ───────────────────────────────────────────────────────

    def test_register_user_success(self):
        result = register_user({
            'name': 'Test User', 'email': f'test-{self.suffix}@test.com',
            'password': 'ValidPass123!', 'businessName': f'Biz {self.suffix}',
        })
        self.assertIn('user', result)
        self.assertIn('session', result)
        self.assertIn('workspace', result)
        self.assertEqual(result['user']['email'], f'test-{self.suffix}@test.com')
        self.assertIn('accessToken', result['session'])

    def test_register_duplicate_email_raises(self):
        email = f'dup-{self.suffix}@test.com'
        register_user({
            'name': 'First', 'email': email,
            'password': 'ValidPass123!', 'businessName': 'Biz',
        })
        with self.assertRaises(Exception):
            register_user({
                'name': 'Second', 'email': email,
                'password': 'ValidPass123!', 'businessName': 'Biz2',
            })

    def test_register_missing_fields_raises(self):
        with self.assertRaises(Exception):
            register_user({'name': 'No Email'})
        with self.assertRaises(Exception):
            register_user({'email': 'no-name@test.com', 'password': 'ValidPass123!'})

    def test_register_weak_password_raises(self):
        with self.assertRaises(Exception):
            register_user({
                'name': 'Weak', 'email': f'weak-{self.suffix}@test.com',
                'password': '123', 'businessName': 'Biz',
            })

    # ─── LOGIN ──────────────────────────────────────────────────────────

    def test_login_success(self):
        email = f'login-{self.suffix}@test.com'
        register_user({
            'name': 'Login Test', 'email': email,
            'password': 'ValidPass123!', 'businessName': 'Biz',
        })
        result = login_user({'email': email, 'password': 'ValidPass123!'})
        self.assertIn('session', result)
        self.assertIn('accessToken', result['session'])
        self.assertIn('refreshToken', result['session'])

    def test_login_wrong_password_raises(self):
        email = f'wrong-{self.suffix}@test.com'
        register_user({
            'name': 'Wrong', 'email': email,
            'password': 'ValidPass123!', 'businessName': 'Biz',
        })
        with self.assertRaises(Exception):
            login_user({'email': email, 'password': 'WrongPass123!'})

    def test_login_nonexistent_email_raises(self):
        with self.assertRaises(Exception):
            login_user({'email': 'nobody@test.com', 'password': 'ValidPass123!'})

    def test_login_empty_email_raises(self):
        with self.assertRaises(Exception):
            login_user({'email': '', 'password': 'ValidPass123!'})

    # ─── REFRESH ────────────────────────────────────────────────────────

    def test_refresh_session_success(self):
        email = f'refresh-{self.suffix}@test.com'
        reg = register_user({
            'name': 'Refresh', 'email': email,
            'password': 'ValidPass123!', 'businessName': 'Biz',
        })
        refresh_token = reg['session']['refreshToken']
        result = refresh_session({'refreshToken': refresh_token})
        self.assertIn('session', result)
        self.assertIn('accessToken', result['session'])

    def test_refresh_invalid_token_raises(self):
        with self.assertRaises(Exception):
            refresh_session({'refreshToken': 'invalid-token'})

    def test_refresh_revoked_token_raises(self):
        email = f'revoked-{self.suffix}@test.com'
        reg = register_user({
            'name': 'Revoked', 'email': email,
            'password': 'ValidPass123!', 'businessName': 'Biz',
        })
        refresh_token = reg['session']['refreshToken']
        logout({'refreshToken': refresh_token})
        with self.assertRaises(Exception):
            refresh_session({'refreshToken': refresh_token})

    # ─── LOGOUT ─────────────────────────────────────────────────────────

    def test_logout_success(self):
        email = f'logout-{self.suffix}@test.com'
        reg = register_user({
            'name': 'Logout', 'email': email,
            'password': 'ValidPass123!', 'businessName': 'Biz',
        })
        result = logout({'refreshToken': reg['session']['refreshToken']})
        self.assertTrue(result.get('ok', True))

    def test_logout_invalid_token_raises(self):
        with self.assertRaises(Exception):
            logout({'refreshToken': 'invalid'})

    # ─── PASSWORD RESET ─────────────────────────────────────────────────

    def test_password_reset_request(self):
        email = f'reset-req-{self.suffix}@test.com'
        register_user({
            'name': 'Reset', 'email': email,
            'password': 'ValidPass123!', 'businessName': 'Biz',
        })
        result = request_password_reset({'email': email})
        self.assertIn('message', result)

    def test_password_reset_request_nonexistent(self):
        result = request_password_reset({'email': 'nobody@test.com'})
        # Should not reveal whether email exists
        self.assertIn('message', result)

    def test_password_reset_confirm_valid_token(self):
        email = f'reset-conf-{self.suffix}@test.com'
        register_user({
            'name': 'Reset Conf', 'email': email,
            'password': 'ValidPass123!', 'businessName': 'Biz',
        })
        request_password_reset({'email': email})
        token_doc = collection('password_reset_tokens').find_one({'user__email': email})
        # Use the token directly for testing
        token = token_doc['token']
        result = reset_password({'token': token, 'newPassword': 'NewValidPass123!'})
        self.assertIn('ok', result)
        # Can now login with new password
        login_result = login_user({'email': email, 'password': 'NewValidPass123!'})
        self.assertIn('session', login_result)

    def test_password_reset_invalid_token_raises(self):
        with self.assertRaises(Exception):
            reset_password({'token': 'invalid-token', 'newPassword': 'NewValidPass123!'})
