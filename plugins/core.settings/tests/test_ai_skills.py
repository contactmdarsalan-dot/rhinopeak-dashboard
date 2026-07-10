"""Tests for core.settings plugin AI skills."""

from apps.rhinokhata.plugin_manager.test_harness import PluginTestHarness
from plugins.core.settings.models import SystemSetting


class TestSettingsAISkills:
    def setup_method(self):
        self.h = PluginTestHarness()
        self.h.setUp()

    def teardown_method(self):
        self.h.tearDown()

    def test_get_setting_skill(self):
        SystemSetting.create(key="app.name", value="RhinoKhata",
                             workspace_id="ws_1")
        from plugins.core.settings.ai.skills import get_setting_value
        result = get_setting_value({"key": "app.name"},
                                   {"workspace_id": "ws_1"})
        assert result["success"] is True

    def test_get_setting_not_found(self):
        from plugins.core.settings.ai.skills import get_setting_value
        result = get_setting_value({"key": "nonexistent"},
                                   {"workspace_id": "ws_1"})
        assert result["success"] is True

    def test_skill_registry(self):
        from plugins.core.settings.ai.skills import skills
        assert len(skills) >= 1
