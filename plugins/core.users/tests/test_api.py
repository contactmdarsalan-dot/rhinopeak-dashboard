"""Tests for core.users plugin API route registration."""

from apps.rhinokhata.plugin_manager.test_harness import PluginTestHarness
from apps.rhinokhata.plugin_manager.sdk import api


class TestUsersAPIRoutes:
    """Test that the users plugin registers API routes correctly."""

    def setup_method(self):
        self.h = PluginTestHarness()
        self.h.setUp()
        from plugins.core.users import api as users_api  # noqa: F401

    def teardown_method(self):
        self.h.tearDown()

    def test_routes_are_registered(self):
        routes = api.routes
        assert len(routes) > 0

    def test_user_list_route(self):
        routes = [r for r in api.routes if r["path"] == "/users" and r["method"] == "GET"]
        assert len(routes) == 1
        assert routes[0]["permission"] == "core.users.user.view"

    def test_user_invite_route(self):
        routes = [r for r in api.routes if r["path"] == "/users/invite" and r["method"] == "POST"]
        assert len(routes) == 1

    def test_role_routes(self):
        paths = {r["path"] for r in api.routes}
        assert "/users/roles" in paths
        assert any(r["path"].startswith("/users/roles/") for r in api.routes)

    def test_team_routes(self):
        paths = {r["path"] for r in api.routes}
        assert "/users/teams" in paths
        assert any(r["path"].startswith("/users/teams/") for r in api.routes)

    def test_routes_have_handlers(self):
        for route in api.routes:
            assert route["handler"] is not None, f"Route {route['method']} {route['path']} has no handler"
