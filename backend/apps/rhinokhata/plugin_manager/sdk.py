"""
RhinoKhata Plugin SDK — base classes and utilities for plugin developers.

Usage:
    from rhinokhata.plugin_manager.sdk import PluginBase, api, Model
"""

import copy
import uuid as _uuid
from typing import Any, Optional
from datetime import datetime


# ── Pluggable Storage Backend ───────────────────────────────

class StorageBackend:
    """Abstract storage backend for plugin Model persistence."""

    def save(self, collection: str, data: dict) -> dict:
        raise NotImplementedError

    def find(self, collection: str, filters: dict = None, page: int = 1,
             limit: int = 50, sort: list = None, search: str = None,
             search_fields: list = None) -> dict:
        raise NotImplementedError

    def find_by_id(self, collection: str, id: str) -> Optional[dict]:
        raise NotImplementedError

    def delete(self, collection: str, id: str) -> bool:
        raise NotImplementedError

    def count(self, collection: str, filters: dict = None) -> int:
        raise NotImplementedError

    def drop_collection(self, collection: str) -> None:
        raise NotImplementedError


class InMemoryStorageBackend(StorageBackend):
    """In-memory storage for testing."""

    def __init__(self):
        self._stores: dict[str, dict[str, dict]] = {}

    def _store(self, collection: str) -> dict[str, dict]:
        if collection not in self._stores:
            self._stores[collection] = {}
        return self._stores[collection]

    def save(self, collection: str, data: dict) -> dict:
        store = self._store(collection)
        doc_id = data.get("_id") or str(_uuid.uuid4())
        doc = {**data, "_id": doc_id}
        store[doc_id] = doc
        return doc

    def find(self, collection: str, filters: dict = None, page: int = 1,
             limit: int = 50, sort: list = None, search: str = None,
             search_fields: list = None) -> dict:
        store = self._store(collection)
        items = list(store.values())

        if filters:
            for key, value in filters.items():
                if value is not None:
                    items = [i for i in items if i.get(key) == value]

        if search and search_fields:
            q = search.lower()
            items = [
                i for i in items
                if any(q in str(i.get(f, "")).lower() for f in search_fields)
            ]

        if sort:
            for field, direction in sort:
                reverse = direction < 0
                items.sort(key=lambda x: x.get(field, ""), reverse=reverse)
        else:
            items.sort(key=lambda x: x.get("created_at", ""))

        total = len(items)
        start = (page - 1) * limit
        end = start + limit
        return {
            "items": items[start:end],
            "total": total,
            "page": page,
            "limit": limit,
            "pages": (total + limit - 1) // limit if total else 0,
        }

    def find_by_id(self, collection: str, id: str) -> Optional[dict]:
        return self._store(collection).get(id)

    def delete(self, collection: str, id: str) -> bool:
        store = self._store(collection)
        if id in store:
            del store[id]
            return True
        return False

    def count(self, collection: str, filters: dict = None) -> int:
        result = self.find(collection, filters=filters, page=1, limit=1)
        return result["total"]

    def drop_collection(self, collection: str) -> None:
        self._stores.pop(collection, None)

    def reset(self):
        self._stores.clear()


class MongoStorageBackend(StorageBackend):
    """MongoDB-backed storage for production."""

    def __init__(self):
        self._collection_fn = None

    def _get_collection(self, name: str):
        if self._collection_fn is None:
            from apps.rhinokhata.data.mongo import collection as _cfn
            self._collection_fn = _cfn
        return self._collection_fn(name)

    def save(self, collection: str, data: dict) -> dict:
        col = self._get_collection(collection)
        doc_id = data.get("_id")
        if doc_id:
            col.replace_one({"_id": doc_id}, data, upsert=True)
        else:
            doc_id = str(_uuid.uuid4())
            data["_id"] = doc_id
            col.insert_one(data)
        return data

    def find(self, collection: str, filters: dict = None, page: int = 1,
             limit: int = 50, sort: list = None, search: str = None,
             search_fields: list = None) -> dict:
        col = self._get_collection(collection)
        query = filters or {}
        cursor = col.find(query)

        if sort:
            cursor = cursor.sort([(s[0], s[1]) for s in sort])
        else:
            cursor = cursor.sort("created_at", -1)

        total = col.count_documents(query)
        skip = (page - 1) * limit
        items = list(cursor.skip(skip).limit(limit))

        return {
            "items": items,
            "total": total,
            "page": page,
            "limit": limit,
            "pages": (total + limit - 1) // limit if total else 0,
        }

    def find_by_id(self, collection: str, id: str) -> Optional[dict]:
        col = self._get_collection(collection)
        doc = col.find_one({"_id": id})
        return doc

    def delete(self, collection: str, id: str) -> bool:
        col = self._get_collection(collection)
        result = col.delete_one({"_id": id})
        return result.deleted_count > 0

    def count(self, collection: str, filters: dict = None) -> int:
        col = self._get_collection(collection)
        return col.count_documents(filters or {})

    def drop_collection(self, collection: str) -> None:
        col = self._get_collection(collection)
        col.drop()


_storage_backend: Optional[StorageBackend] = None


def set_storage_backend(backend: StorageBackend) -> None:
    global _storage_backend
    _storage_backend = backend


def get_storage_backend() -> StorageBackend:
    global _storage_backend
    if _storage_backend is None:
        try:
            _storage_backend = MongoStorageBackend()
        except Exception:
            _storage_backend = InMemoryStorageBackend()
    return _storage_backend


def reset_storage_backend() -> None:
    global _storage_backend
    if isinstance(_storage_backend, InMemoryStorageBackend):
        _storage_backend.reset()
    _storage_backend = None


# ── Cross-Plugin Query API ──────────────────────────────────

def query(collection: str, filters: dict = None, page: int = 1,
          limit: int = 50, sort: list = None, fields: list = None) -> dict:
    """Query any plugin's collection across the platform.

    Example:
        result = query("inventory_products", filters={"category": "Raw Materials"})
        for product in result["items"]:
            print(product["name"])
    """
    backend = get_storage_backend()
    result = backend.find(collection, filters=filters, page=page, limit=limit, sort=sort)
    if fields:
        result["items"] = [
            {k: v for k, v in item.items() if k in fields}
            for item in result["items"]
        ]
    return result


# ── PluginBase ──────────────────────────────────────────────

class PluginBase:
    """Base class that all plugins should subclass."""

    plugin_id: str = ""
    version: str = "1.0.0"

    def on_install(self):
        """Called after plugin is installed and registered."""

    def on_enable(self):
        """Called when plugin is enabled."""

    def on_disable(self):
        """Called when plugin is disabled."""

    def on_upgrade(self, from_version: str):
        """Called on version upgrade. 'from_version' is the previous version."""

    def on_uninstall(self):
        """Called before plugin is uninstalled. Clean up external resources."""


# ── API Decorators ────────────────────────────────────────

class _APIRegistry:
    """Decorator-based API route registration."""

    def __init__(self):
        self.routes = []

    def get(self, path: str, permission: str = None):
        return self._register("GET", path, permission)

    def post(self, path: str, permission: str = None):
        return self._register("POST", path, permission)

    def put(self, path: str, permission: str = None):
        return self._register("PUT", path, permission)

    def delete(self, path: str, permission: str = None):
        return self._register("DELETE", path, permission)

    def patch(self, path: str, permission: str = None):
        return self._register("PATCH", path, permission)

    def _register(self, method: str, path: str, permission: str = None):
        def decorator(func):
            self.routes.append({
                "method": method,
                "path": path,
                "handler": func,
                "permission": permission,
            })
            return func
        return decorator


api = _APIRegistry()


# ── Response Helpers ──────────────────────────────────────

class Response:
    """Standard API response helpers."""

    @staticmethod
    def ok(data: Any, meta: dict = None):
        return {"success": True, "data": data, "meta": meta or {}}

    @staticmethod
    def created(data: Any):
        return {"success": True, "data": data}, 201

    @staticmethod
    def error(message: str, code: str = None, status: int = 400):
        return {"success": False, "error": message, "code": code}, status

    @staticmethod
    def paginated(items: list, page: int, limit: int, total: int):
        return {
            "success": True,
            "data": items,
            "meta": {
                "page": page,
                "limit": limit,
                "total": total,
                "pages": (total + limit - 1) // limit,
            }
        }

    @staticmethod
    def not_found(message: str = "Resource not found"):
        return {"success": False, "error": message}, 404


response = Response()


# ── Model Base (for SDK users) ────────────────────────────

class Field:
    """Field descriptor for Model classes."""

    def __init__(
        self,
        field_type: type = str,
        required: bool = False,
        default: Any = None,
        unique: bool = False,
        index: bool = False,
        auto_now: bool = False,
        auto_now_add: bool = False,
        description: str = None,
    ):
        self.field_type = field_type
        self.required = required
        self.default = default
        self.unique = unique
        self.index = index
        self.auto_now = auto_now
        self.auto_now_add = auto_now_add
        self.description = description
        self.name = None


class ModelMeta(type):
    """Metaclass for Model that collects Field definitions."""

    def __new__(mcs, name, bases, namespace):
        fields = {}
        for key, value in list(namespace.items()):
            if isinstance(value, Field):
                value.name = key
                fields[key] = value
        cls = super().__new__(mcs, name, bases, namespace)
        cls._fields = fields
        cls._collection = getattr(cls, "__collection__", None) or name.lower()
        cls._search_fields = getattr(cls, "__search_fields__", None) or ["name"]
        return cls


class Model(metaclass=ModelMeta):
    """Base class for plugin data models.

    Example:
        class Product(Model):
            __collection__ = "inventory_products"
            name = Field(str, required=True)
            sku = Field(str, unique=True)
    """

    __collection__: str = ""
    __search_fields__: list = None
    _fields: dict[str, Field] = {}

    def __init__(self, **kwargs):
        self._id = None
        for field_name, field_def in self._fields.items():
            value = kwargs.get(field_name, copy.deepcopy(field_def.default))
            if value is None and field_def.auto_now_add:
                value = datetime.now()
            if value is None and field_def.auto_now:
                value = datetime.now()
            setattr(self, field_name, value)

        for key, value in kwargs.items():
            if key not in self._fields:
                setattr(self, key, value)

    def to_dict(self) -> dict:
        return {k: v for k, v in self.__dict__.items() if not k.startswith("_")}

    def save(self) -> dict:
        """Persist this model instance to the storage backend."""
        now = datetime.now()
        if getattr(self, "updated_at", None) is not None:
            self.updated_at = now
        if getattr(self, "created_at", None) is None and hasattr(self, "created_at"):
            self.created_at = now

        data = self.to_dict()
        if self._id:
            data["_id"] = self._id

        backend = get_storage_backend()
        result = backend.save(self.__collection__, data)
        self._id = result.get("_id")
        return result

    def delete(self) -> bool:
        """Hard-delete this instance from storage."""
        if self._id:
            backend = get_storage_backend()
            return backend.delete(self.__collection__, self._id)
        return False

    @classmethod
    def find_by_id(cls, id: str) -> Optional["Model"]:
        """Find a single document by _id."""
        backend = get_storage_backend()
        data = backend.find_by_id(cls.__collection__, id)
        if data:
            instance = cls(**{k: v for k, v in data.items() if k != "_id"})
            instance._id = data["_id"]
            return instance
        return None

    @classmethod
    def find(cls, workspace_id: str = None, page: int = 1, limit: int = 50,
             search: str = None, sort: list = None, **filters) -> dict:
        """Query documents with filters, pagination, and optional search.

        Returns:
            dict with keys: items, total, page, limit, pages
        """
        f = {}
        if workspace_id is not None:
            f["workspace_id"] = workspace_id
        f.update({k: v for k, v in filters.items() if v is not None})

        backend = get_storage_backend()
        result = backend.find(
            cls.__collection__,
            filters=f or None,
            page=page,
            limit=limit,
            sort=sort,
            search=search,
            search_fields=cls.__search_fields__,
        )

        items = []
        for data in result["items"]:
            instance = cls(**{k: v for k, v in data.items() if k != "_id"})
            instance._id = data["_id"]
            items.append(instance)

        return {
            "items": items,
            "total": result["total"],
            "page": result["page"],
            "limit": result["limit"],
            "pages": result["pages"],
        }

    @classmethod
    def find_all_active(cls, workspace_id: str) -> list["Model"]:
        """Convenience: find all active records for a workspace."""
        result = cls.find(workspace_id=workspace_id, is_active=True, limit=9999)
        return result["items"]

    @classmethod
    def find_low_stock(cls, workspace_id: str) -> list["Model"]:
        """Convenience: find items where current_stock <= min_stock_level."""
        backend = get_storage_backend()
        result = backend.find(
            cls.__collection__,
            filters={"workspace_id": workspace_id},
            limit=9999,
        )
        items = []
        for data in result["items"]:
            instance = cls(**{k: v for k, v in data.items() if k != "_id"})
            instance._id = data["_id"]
            if getattr(instance, "current_stock", 0) <= getattr(instance, "min_stock_level", 0):
                items.append(instance)
        return items

    @classmethod
    def create(cls, **kwargs) -> "Model":
        """Create and persist a new instance in one step."""
        instance = cls(**kwargs)
        instance.save()
        return instance

    @classmethod
    def count(cls, workspace_id: str = None, **filters) -> int:
        """Count documents matching filters."""
        f = {}
        if workspace_id is not None:
            f["workspace_id"] = workspace_id
        f.update(filters)
        backend = get_storage_backend()
        return backend.count(cls.__collection__, f or None)

    def soft_delete(self):
        """Mark as inactive instead of hard-deleting."""
        if hasattr(self, "is_active"):
            self.is_active = False
            self.save()

    def __repr__(self):
        name = getattr(self, "name", getattr(self, "_id", id(self)))
        return f"<{self.__class__.__name__}: {name}>"


# ── Event Utilities ───────────────────────────────────────

class EventBus:
    """Helper for publishing and subscribing to events.

    Supports:
    - In-process dispatch (synchronous, for testing)
    - Redis pub/sub (asynchronous, for production)
    - Auto-audit logging via AuditBridge
    """

    def publish(self, event_type: str, data: dict):
        """Publish an event to the event bus.

        Dispatches via:
        1. Redis pub/sub if available (async, cross-process)
        2. In-process subscribers (sync, same process)
        3. Audit bridge (auto-logged)

        Args:
            event_type: The event type string (e.g., 'inventory.stock.updated')
            data: Event payload dict
        """
        from .event_bus import get_event_bus as _get_bus
        from .audit import audit_bridge

        _get_bus().publish(event_type, data)

        try:
            audit_bridge.log_event(event_type, data)
        except Exception:
            pass

    def subscribe(self, event_type: str, handler: dict):
        """Subscribe a handler to an event type.

        Args:
            event_type: The event type string (e.g., 'inventory.stock.updated')
            handler: Dict with 'plugin_id' and 'handler' (callable) keys
        """
        from .event_bus import get_event_bus as _get_bus

        _get_bus().subscribe(event_type, handler)


event = EventBus()


# ── Permission Checker ────────────────────────────────────

def has_permission(user_permissions: list[str], required: str) -> bool:
    """Check if user has a specific permission."""
    if not required:
        return True
    return required in user_permissions
