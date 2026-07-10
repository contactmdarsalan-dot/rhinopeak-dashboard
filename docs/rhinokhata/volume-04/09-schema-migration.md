# Chapter 09: Schema Validation & Migration Strategy

> **Volume 4:** Database Design & ERD  
> **Chapter:** 09 of 13  
> **Est. Pages:** 20  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03

---

## 1. Schema Enforcement Strategy

RhinoKhata uses a **schema-at-read** approach: MongoDB enforces no schema constraints; instead, the application layer validates and normalizes data via Python code.

### 1.1 ENTITY_SCHEMAS

All schema definitions live in `backend/apps/rhinopeak/models/mongo_schema.py`:

```python
ENTITY_SCHEMAS = {
    "sale": {
        "fields": {
            "customerId": {"type": "string", "required": True},
            "customer": {"type": "dict", "required": True, "schema": {
                "id": {"type": "string", "required": True},
                "name": {"type": "string", "required": True},
                "pan": {"type": "string", "default": None},
                "email": {"type": "string", "default": None},
                "phone": {"type": "string", "default": None}
            }},
            "date": {"type": "string", "required": True},
            "dueDate": {"type": "string", "default": None},
            "items": {"type": "list", "required": True, "schema": {
                "productId": {"type": "string", "required": True},
                "productName": {"type": "string", "required": True},
                "sku": {"type": "string", "default": None},
                "quantity": {"type": "decimal", "required": True},
                "unitPrice": {"type": "decimal", "required": True},
                "costPrice": {"type": "decimal", "default": 0},
                "discount": {"type": "dict", "default": {"percent": 0, "amount": 0}},
                "tax": {"type": "dict", "default": {"percent": 0, "amount": 0}},
                "lineTotal": {"type": "decimal", "default": 0}
            }},
            "subtotal": {"type": "decimal", "default": 0},
            "discountTotal": {"type": "decimal", "default": 0},
            "taxTotal": {"type": "decimal", "default": 0},
            "total": {"type": "decimal", "required": True},
            "paidAmount": {"type": "decimal", "default": 0},
            "balanceDue": {"type": "decimal", "default": 0},
            "status": {"type": "string", "default": "draft"},
            "type": {"type": "string", "default": "invoice"},
            "invoiceNo": {"type": "string", "default": None},
            "notes": {"type": "string", "default": ""},
            "createdBy": {"type": "string", "required": True}
        }
    },
    "customer": {
        "fields": {
            "name": {"type": "string", "required": True},
            "company": {"type": "string", "default": None},
            "email": {"type": "string", "default": None},
            "phone": {"type": "string", "default": None},
            "pan": {"type": "string", "default": None},
            "address": {"type": "dict", "default": {}},
            "segment": {"type": "string", "default": "retail"},
            "creditLimit": {"type": "decimal", "default": 0},
            "currentBalance": {"type": "decimal", "default": 0},
            "paymentTerms": {"type": "string", "default": "cash"},
            "status": {"type": "string", "default": "active"},
            "notes": {"type": "string", "default": ""}
        }
    },
    # ... 38+ more entity schemas
}
```

### 1.2 Normalization Flow

Every write goes through `normalize_record_payload()`:

```python
def normalize_record_payload(kind: str, payload: dict) -> dict:
    """Validates and normalizes payload against ENTITY_SCHEMAS.
    Applies defaults, strips unknown fields, validates required."""
    if kind not in ENTITY_SCHEMAS:
        raise ValueError(f"Unknown entity kind: {kind}")
    
    schema = ENTITY_SCHEMAS[kind]
    normalized = {}
    
    for field_name, field_schema in schema["fields"].items():
        value = payload.get(field_name)
        
        if value is None and field_schema.get("required"):
            if "default" in field_schema:
                normalized[field_name] = field_schema["default"]
            else:
                raise ValidationError(f"Required field missing: {field_name}")
        elif value is None and "default" in field_schema:
            normalized[field_name] = field_schema["default"]
        else:
            normalized[field_name] = value
    
    return normalized
```

## 2. Schema Migration Strategy

### 2.1 Types of Schema Changes

| Change Type | Examples | Strategy |
|-------------|----------|----------|
| **Additive** | New optional field, new entity kind | No migration needed. Default applied on next write |
| **New Required Field** | Adding a required field to an entity | Backfill migration: update existing docs with default |
| **Deprecation** | Removing a field | Soft deprecation first (warn in logs), then drop after N months |
| **Renaming** | Changing field name | Write migration: copy old field to new, update code to write to new, then drop old |
| **Restructuring** | Changing embedded → referenced | Multi-phase: dual-write, backfill, code update, drop old |

### 2.2 Migration Runner

```python
# Migration file: migrations/2026_07_15_add_gst_field.py
MIGRATION_VERSION = "2026-07-15-001"
DESCRIPTION = "Add gstRegistered and gstNumber fields to customer schema"

def up(db):
    """Add new fields with defaults to all existing customer records."""
    result = db.records.update_many(
        {"kind": "customers", "payload.gstRegistered": {"$exists": False}},
        {"$set": {
            "payload.gstRegistered": False,
            "payload.gstNumber": None,
            "payload.gstRegistrationDate": None
        }}
    )
    print(f"Updated {result.modified_count} customer records")

def down(db):
    """Rollback: remove the added fields."""
    db.records.update_many(
        {"kind": "customers"},
        {"$unset": {
            "payload.gstRegistered": "",
            "payload.gstNumber": "",
            "payload.gstRegistrationDate": ""
        }}
    )
```

### 2.3 Migration Execution Order

```
On deployment (Kubernetes pre-sync hook):
1. Run all pending migrations in version order
2. Each migration is idempotent (checks if already applied)
3. Migration record stored in `_migrations` collection
4. Failed migration → deployment halted, alert sent

Migration status:
  GET /api/v1/system/migrations/status
  → Returns list of applied/pending migrations per workspace
```

### 2.4 Zero-Downtime Schema Evolution

```
Phase 1: Dual Write (code reads from old, writes to both)
    Old field: items[].price
    New field: items[].unitPrice

Phase 2: Backfill (copy old → new for existing docs)
    db.records.update_many(
        { kind: "sales" },
        [{ $set: { "payload.items.$[].unitPrice": "$payload.items.$[].price" } }]
    )

Phase 3: Code reads from new, still writes to both

Phase 4: Code writes only to new, reads only from new

Phase 5: Drop old field (after N months)
```

## 3. Startup Schema Backfill

On every service startup, `backfill_schema_defaults()` ensures all existing documents have all schema fields:

```python
def backfill_schema_defaults(db):
    """Backfill missing fields on existing documents per ENTITY_SCHEMAS defaults."""
    for kind, schema in ENTITY_SCHEMAS.items():
        defaults = {}
        for field_name, field_schema in schema["fields"].items():
            if "default" in field_schema:
                defaults[f"payload.{field_name}"] = field_schema["default"]
        
        if defaults:
            db.records.update_many(
                {"kind": kind},
                {"$set": defaults}
            )
```

## 4. Schema Audit

```python
# GET /api/v1/schema/audit
def schema_audit(db):
    """Compare actual documents against ENTITY_SCHEMAS and report anomalies."""
    results = {}
    for kind, schema in ENTITY_SCHEMAS.items():
        sample = db.records.find_one({"kind": kind})
        if not sample:
            results[kind] = {"status": "no_documents"}
            continue
        
        payload = sample.get("payload", {})
        missing = [f for f in schema["fields"]
                  if f not in payload
                  and schema["fields"][f].get("required")]
        unknown = [f for f in payload if f not in schema["fields"]]
        
        results[kind] = {
            "status": "ok" if not missing else "missing_fields",
            "missing_required": missing,
            "unknown_fields": unknown
        }
    return results
```

---

*End of Chapter 09: Schema Validation & Migration Strategy*
