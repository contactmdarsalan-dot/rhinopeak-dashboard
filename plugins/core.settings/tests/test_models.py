"""Tests for core.settings plugin data models."""

from apps.rhinokhata.plugin_manager.test_harness import PluginTestHarness
from plugins.core.settings.models import (
    BackupConfig, FeatureFlag, LocalizationConfig, SystemSetting,
)


class TestSystemSettingModel:
    def setup_method(self):
        self.h = PluginTestHarness()
        self.h.setUp()

    def teardown_method(self):
        self.h.tearDown()

    def test_create_setting(self):
        s = SystemSetting.create(key="app.name", value="RhinoKhata",
                                 category="general", workspace_id="ws_1")
        assert s._id is not None
        assert s.key == "app.name"
        assert s.value == "RhinoKhata"

    def test_get_by_key(self):
        SystemSetting.create(key="theme", value="dark", workspace_id="ws_1")
        result = SystemSetting.find(workspace_id="ws_1")
        found = [s for s in result["items"] if s.key == "theme"]
        assert len(found) == 1
        assert found[0].value == "dark"

    def test_workspace_isolation(self):
        SystemSetting.create(key="key1", value="v1", workspace_id="ws_1")
        SystemSetting.create(key="key2", value="v2", workspace_id="ws_2")
        assert SystemSetting.find(workspace_id="ws_1")["total"] == 1


class TestFeatureFlagModel:
    def setup_method(self):
        self.h = PluginTestHarness()
        self.h.setUp()

    def teardown_method(self):
        self.h.tearDown()

    def test_create_flag(self):
        f = FeatureFlag.create(name="enable_ai", is_enabled=True,
                               workspace_id="ws_1")
        assert f._id is not None
        assert f.is_enabled is True

    def test_disable_flag(self):
        f = FeatureFlag.create(name="enable_export", is_enabled=True,
                               workspace_id="ws_1")
        f.is_enabled = False
        f.save()
        found = FeatureFlag.find_by_id(f._id)
        assert found.is_enabled is False


class TestLocalizationConfigModel:
    def setup_method(self):
        self.h = PluginTestHarness()
        self.h.setUp()

    def teardown_method(self):
        self.h.tearDown()

    def test_create_locale(self):
        l = LocalizationConfig.create(language="ne", country="NP",
                                      date_format="YYYY-MM-DD",
                                      workspace_id="ws_1")
        assert l._id is not None
        assert l.language == "ne"


class TestBackupConfigModel:
    def setup_method(self):
        self.h = PluginTestHarness()
        self.h.setUp()

    def teardown_method(self):
        self.h.tearDown()

    def test_create_backup_config(self):
        b = BackupConfig.create(schedule_cron="0 2 * * *",
                                retention_days=30, workspace_id="ws_1")
        assert b._id is not None
        assert b.retention_days == 30
