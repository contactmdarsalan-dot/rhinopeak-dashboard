"""Tests for the Rhino Marketplace store."""

import json
import tempfile
from pathlib import Path

import pytest

from apps.rhinokhata.plugin_manager.marketplace import (
    MarketplaceStore,
    PackageNotFoundError,
    VersionConflictError,
)
from apps.rhinokhata.plugin_manager.test_harness import PluginTestHarness


@pytest.fixture
def mp_store():
    store = MarketplaceStore(data_dir=Path(tempfile.mkdtemp(prefix="rhino_market_test_")))
    yield store
    import shutil
    shutil.rmtree(str(store.data_dir), ignore_errors=True)


class TestMarketplaceStore:
    def test_empty_store(self, mp_store):
        assert mp_store.get_all_plugins() == []
        assert mp_store.search() == []
        assert mp_store.list_categories() == []

    def test_publish_plugin_from_dir(self, mp_store):
        harness = PluginTestHarness()
        harness.setUp()
        plugin_dir = harness.create_plugin("test_publisher", version="1.0.0")

        entry = mp_store.publish("test_publisher", plugin_dir)
        assert entry["id"] == "test_publisher"
        assert entry["version"] == "1.0.0"
        assert entry["author"] == "Test Author"

        harness.tearDown()

    def test_publish_duplicate_version_raises(self, mp_store):
        harness = PluginTestHarness()
        harness.setUp()
        plugin_dir = harness.create_plugin("dup_plugin", version="1.0.0")
        mp_store.publish("dup_plugin", plugin_dir)

        with pytest.raises(VersionConflictError):
            mp_store.publish("dup_plugin", plugin_dir)
        harness.tearDown()

    def test_publish_multiple_versions(self, mp_store):
        harness = PluginTestHarness()
        harness.setUp()

        v1 = harness.create_plugin("multi_ver", version="1.0.0")
        mp_store.publish("multi_ver", v1)

        v2 = harness.create_plugin("multi_ver", version="2.0.0")
        mp_store.publish("multi_ver", v2)

        pkg = mp_store.get_package("multi_ver")
        assert pkg["version"] == "2.0.0"

        pkg_v1 = mp_store.get_package("multi_ver", "1.0.0")
        assert pkg_v1["version"] == "1.0.0"

        harness.tearDown()

    def test_search_by_name(self, mp_store):
        harness = PluginTestHarness()
        harness.setUp()

        inv = harness.create_plugin("inventory", title="Inventory Management",
                                    category="operations")
        acct = harness.create_plugin("accounting", title="Accounting Module",
                                     category="finance")
        mp_store.publish("inventory", inv)
        mp_store.publish("accounting", acct)

        results = mp_store.search(query="inventory")
        assert len(results) == 1
        assert results[0]["id"] == "inventory"

        results = mp_store.search(query="accounting")
        assert len(results) == 1

        results = mp_store.search(category="finance")
        assert len(results) == 1
        assert results[0]["id"] == "accounting"

        harness.tearDown()

    def test_categories(self, mp_store):
        harness = PluginTestHarness()
        harness.setUp()

        for name, cat in [("inv", "operations"), ("acct", "finance"),
                          ("hr", "people"), ("mfg", "manufacturing")]:
            d = harness.create_plugin(name, title=name, category=cat)
            mp_store.publish(name, d)

        cats = mp_store.list_categories()
        for cat in ["operations", "finance", "people", "manufacturing"]:
            assert cat in cats

        harness.tearDown()

    def test_deprecate_version(self, mp_store):
        harness = PluginTestHarness()
        harness.setUp()

        plugin_dir = harness.create_plugin("dep_test", version="1.0.0")
        mp_store.publish("dep_test", plugin_dir)

        mp_store.deprecate_version("dep_test", "1.0.0", "Security issue")

        pkg = mp_store.get_package("dep_test", "1.0.0")
        assert pkg["deprecated"] is True
        assert pkg["deprecationReason"] == "Security issue"

        harness.tearDown()

    def test_download_count(self, mp_store):
        harness = PluginTestHarness()
        harness.setUp()

        plugin_dir = harness.create_plugin("popular", version="1.0.0")
        mp_store.publish("popular", plugin_dir)

        for _ in range(5):
            mp_store.record_download("popular")

        pkg = mp_store.get_package("popular")
        assert pkg["downloads"] == 5

        harness.tearDown()

    def test_publish_id_mismatch(self, mp_store):
        harness = PluginTestHarness()
        harness.setUp()
        plugin_dir = harness.create_plugin("real_id")
        with pytest.raises(Exception, match="Plugin ID mismatch"):
            mp_store.publish("wrong_id", plugin_dir)
        harness.tearDown()

    def test_remove_plugin(self, mp_store):
        harness = PluginTestHarness()
        harness.setUp()
        plugin_dir = harness.create_plugin("to_remove")
        mp_store.publish("to_remove", plugin_dir)
        assert len(mp_store.get_all_plugins()) == 1
        mp_store.remove_plugin("to_remove")
        assert mp_store.get_all_plugins() == []
        harness.tearDown()
