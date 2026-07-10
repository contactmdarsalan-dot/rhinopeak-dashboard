from __future__ import annotations

import mongomock
import pytest

from apps.rhinokhata.data import mongo as data_mongo


@pytest.fixture(scope="session", autouse=True)
def mongomock_patch():
    """Replace real MongoClient with mongomock for test isolation."""
    mock_client = mongomock.MongoClient()
    data_mongo.mongo_client.cache_clear()
    original = data_mongo.mongo_client
    data_mongo.mongo_client = lambda: mock_client  # type: ignore[assignment]
    yield
    data_mongo.mongo_client = original


@pytest.fixture(scope="session")
def mongodb_session():
    """Override parent conftest with mongomock."""
    client = mongomock.MongoClient()
    client.admin.command("ping")
    yield client
