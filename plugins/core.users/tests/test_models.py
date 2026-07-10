"""Tests for core.users plugin data models."""

from apps.rhinokhata.plugin_manager.test_harness import PluginTestHarness
from plugins.core.users.models import Role, Team, UserProfile


class TestUserProfileModel:
    """Test UserProfile model CRUD."""

    def setup_method(self):
        self.h = PluginTestHarness()
        self.h.setUp()

    def teardown_method(self):
        self.h.tearDown()

    def test_create_profile(self):
        u = UserProfile.create(
            user_id="u1", email="test@example.com",
            display_name="Test User", role_name="admin",
            workspace_id="ws_1",
        )
        assert u._id is not None
        assert u.email == "test@example.com"
        assert u.is_active is True

    def test_find_by_id(self):
        created = UserProfile.create(
            user_id="u1", email="a@b.com", workspace_id="ws_1",
        )
        found = UserProfile.find_by_id(created._id)
        assert found is not None
        assert found.email == "a@b.com"

    def test_update_profile(self):
        u = UserProfile.create(
            user_id="u1", email="a@b.com", workspace_id="ws_1",
        )
        u.display_name = "Updated Name"
        u.save()
        found = UserProfile.find_by_id(u._id)
        assert found.display_name == "Updated Name"

    def test_workspace_isolation(self):
        UserProfile.create(user_id="u1", email="a@b.com", workspace_id="ws_1")
        UserProfile.create(user_id="u2", email="c@d.com", workspace_id="ws_2")
        r1 = UserProfile.find(workspace_id="ws_1")
        assert r1["total"] == 1
        r2 = UserProfile.find(workspace_id="ws_2")
        assert r2["total"] == 1

    def test_deactivate_user(self):
        u = UserProfile.create(
            user_id="u1", email="a@b.com", workspace_id="ws_1",
        )
        u.is_active = False
        u.save()
        found = UserProfile.find_by_id(u._id)
        assert found.is_active is False

    def test_search_users(self):
        UserProfile.create(user_id="u1", email="alice@test.com",
                           display_name="Alice", workspace_id="ws_1")
        UserProfile.create(user_id="u2", email="bob@test.com",
                           display_name="Bob", workspace_id="ws_1")
        result = UserProfile.find(workspace_id="ws_1", search="Alice")
        assert result["total"] == 1


class TestRoleModel:
    """Test Role model."""

    def setup_method(self):
        self.h = PluginTestHarness()
        self.h.setUp()

    def teardown_method(self):
        self.h.tearDown()

    def test_create_role(self):
        r = Role.create(
            name="editor", label="Editor",
            permissions=["inventory.view", "sales.view"],
            workspace_id="ws_1",
        )
        assert r._id is not None
        assert r.name == "editor"
        assert len(r.permissions) == 2

    def test_system_role(self):
        r = Role.create(
            name="owner", is_system_role=True, workspace_id="ws_1",
        )
        assert r.is_system_role is True

    def test_get_defaults(self):
        defaults = Role.get_defaults()
        assert len(defaults) >= 4
        names = [d["name"] for d in defaults]
        assert "owner" in names
        assert "admin" in names
        assert "manager" in names
        assert "viewer" in names


class TestTeamModel:
    """Test Team model."""

    def setup_method(self):
        self.h = PluginTestHarness()
        self.h.setUp()

    def teardown_method(self):
        self.h.tearDown()

    def test_create_team(self):
        t = Team.create(name="Engineering", workspace_id="ws_1")
        assert t._id is not None
        assert t.name == "Engineering"

    def test_add_member(self):
        t = Team.create(name="Team A", workspace_id="ws_1")
        assert t.add_member("user_1") is True
        assert "user_1" in t.member_ids
        assert t.add_member("user_1") is False  # Duplicate

    def test_remove_member(self):
        t = Team.create(name="Team B", member_ids=["u1", "u2"], workspace_id="ws_1")
        assert t.remove_member("u1") is True
        assert "u1" not in t.member_ids
        assert t.remove_member("nonexistent") is False
