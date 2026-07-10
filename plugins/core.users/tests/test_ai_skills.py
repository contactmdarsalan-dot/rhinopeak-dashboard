"""Tests for core.users plugin AI skills and signals."""

from apps.rhinokhata.plugin_manager.test_harness import PluginTestHarness
from plugins.core.users.models import Role, Team, UserProfile
from plugins.core.users.ai.skills import list_my_team, list_roles, list_teams


class TestUsersAISkills:
    """Test users AI skill handlers."""

    def setup_method(self):
        self.h = PluginTestHarness()
        self.h.setUp()

    def teardown_method(self):
        self.h.tearDown()

    def test_list_my_team(self):
        UserProfile.create(user_id="u1", email="alice@test.com",
                           display_name="Alice", role_name="admin",
                           workspace_id="ws_1")
        UserProfile.create(user_id="u2", email="bob@test.com",
                           display_name="Bob", role_name="viewer",
                           workspace_id="ws_1")
        result = list_my_team({}, {"workspace_id": "ws_1"})
        assert result["success"] is True
        assert len(result["data"]) == 2

    def test_list_my_team_no_users(self):
        result = list_my_team({}, {"workspace_id": "ws_empty"})
        assert result["success"] is True
        assert len(result["data"]) == 0

    def test_list_roles(self):
        Role.create(name="admin", label="Admin", permissions=["*"], workspace_id="ws_1")
        Role.create(name="viewer", label="Viewer", permissions=["inventory.view"], workspace_id="ws_1")
        result = list_roles({}, {"workspace_id": "ws_1"})
        assert result["success"] is True
        assert len(result["data"]) == 2

    def test_list_teams(self):
        Team.create(name="Engineering", workspace_id="ws_1")
        Team.create(name="Sales", workspace_id="ws_1")
        result = list_teams({}, {"workspace_id": "ws_1"})
        assert result["success"] is True
        assert len(result["data"]) == 2

    def test_skill_registry(self):
        from plugins.core.users.ai.skills import skills
        assert "list_my_team" in skills
        assert "list_roles" in skills
        assert "list_teams" in skills
