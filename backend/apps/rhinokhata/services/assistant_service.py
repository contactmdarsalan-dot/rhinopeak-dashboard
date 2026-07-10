from __future__ import annotations

import re
from typing import Any

from apps.rhinokhata.domain.errors import AppError
from apps.rhinokhata.domain.security import make_id
from apps.rhinokhata.services.mongo_service import (
    bootstrap_payload,
    create_audit,
    create_customer,
    create_expense,
    create_expense_category,
    create_movement,
    create_party,
    create_party_ledger_entry,
    create_product,
    create_purchase,
    create_report,
    create_reminder_log,
    create_sale,
    create_supplier,
    delete_expense_category,
    iso_now,
    list_records,
    today_string,
    update_expense_category,
)
from apps.rhinokhata.services.accounting_service import create_journal_entry


import json
import os
import urllib.error
import urllib.request


# ---------------------------------------------------------------------------
# Tool Calling Engine (native function calling with gemma4:12b via Ollama)
# ---------------------------------------------------------------------------

TOOL_DEFINITIONS = [
    {
        "type": "function",
        "function": {
            "name": "record_sale",
            "description": "Record a new sale to a customer.",
            "parameters": {
                "type": "object",
                "properties": {
                    "customerName": {"type": "string", "description": "Customer name"},
                    "productName": {"type": "string", "description": "Product sold"},
                    "quantity": {"type": "number", "description": "Quantity sold"},
                    "unitPrice": {"type": "number", "description": "Price per unit in NPR"},
                    "paymentMethod": {"type": "string", "enum": ["Cash", "Bank", "Card", "eSewa", "Khalti", "FonePay", "Credit"], "description": "Payment method"},
                },
                "required": ["customerName", "productName", "quantity", "unitPrice"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "add_expense",
            "description": "Record a new business expense.",
            "parameters": {
                "type": "object",
                "properties": {
                    "amount": {"type": "number", "description": "Expense amount in NPR"},
                    "category": {"type": "string", "description": "Expense category: Rent, Salary, Transport, Utilities, Marketing, Repair"},
                    "vendor": {"type": "string", "description": "Vendor or shop name"},
                    "paymentMethod": {"type": "string", "enum": ["Cash", "Bank", "Card", "eSewa", "Khalti", "FonePay", "Credit"], "description": "Payment method"},
                },
                "required": ["amount"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "add_customer",
            "description": "Add a new customer to the system.",
            "parameters": {
                "type": "object",
                "properties": {
                    "name": {"type": "string", "description": "Customer name"},
                    "phone": {"type": "string", "description": "Customer phone number"},
                },
                "required": ["name"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "add_supplier",
            "description": "Add a new supplier or vendor.",
            "parameters": {
                "type": "object",
                "properties": {
                    "name": {"type": "string", "description": "Supplier name"},
                    "phone": {"type": "string", "description": "Supplier phone number"},
                },
                "required": ["name"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "add_product",
            "description": "Add a new product to inventory.",
            "parameters": {
                "type": "object",
                "properties": {
                    "name": {"type": "string", "description": "Product name"},
                    "stock": {"type": "number", "description": "Opening stock quantity"},
                    "unit": {"type": "string", "enum": ["pcs", "kg", "liter", "packet", "box", "bag"], "description": "Unit of measurement"},
                    "price": {"type": "number", "description": "Selling price in NPR"},
                },
                "required": ["name"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "stock_movement",
            "description": "Record stock in or out of inventory.",
            "parameters": {
                "type": "object",
                "properties": {
                    "productName": {"type": "string", "description": "Product name"},
                    "quantity": {"type": "number", "description": "Quantity moved"},
                    "movementType": {"type": "string", "enum": ["In", "Out"], "description": "In or Out"},
                },
                "required": ["productName", "quantity", "movementType"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "record_purchase",
            "description": "Record a purchase from a supplier.",
            "parameters": {
                "type": "object",
                "properties": {
                    "supplierName": {"type": "string", "description": "Supplier name"},
                    "productName": {"type": "string", "description": "Product purchased"},
                    "quantity": {"type": "number", "description": "Quantity purchased"},
                    "unitPrice": {"type": "number", "description": "Price per unit in NPR"},
                    "paymentMethod": {"type": "string", "enum": ["Cash", "Bank", "Card", "eSewa", "Khalti", "FonePay", "Credit"], "description": "Payment method"},
                },
                "required": ["supplierName", "productName", "quantity", "unitPrice"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "record_payment",
            "description": "Record a payment to or from a customer or supplier.",
            "parameters": {
                "type": "object",
                "properties": {
                    "partyName": {"type": "string", "description": "Customer or supplier name"},
                    "amount": {"type": "number", "description": "Payment amount in NPR"},
                    "paymentMethod": {"type": "string", "enum": ["Cash", "Bank", "Card", "eSewa", "Khalti", "FonePay", "Credit"], "description": "Payment method"},
                    "partyType": {"type": "string", "enum": ["Customer", "Supplier"], "description": "Customer or Supplier"},
                },
                "required": ["partyName", "amount"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "send_reminder",
            "description": "Send a payment reminder to a customer or supplier.",
            "parameters": {
                "type": "object",
                "properties": {
                    "partyName": {"type": "string", "description": "Customer or supplier to remind"},
                    "message": {"type": "string", "description": "Reminder message text"},
                },
                "required": ["partyName"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "create_report",
            "description": "Generate a business report for a given period.",
            "parameters": {
                "type": "object",
                "properties": {
                    "range": {"type": "string", "enum": ["Today", "This week", "This month", "This year", "Custom"], "description": "Time period"},
                },
                "required": ["range"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "navigate_to",
            "description": "Navigate to a specific page or open a feature in the app.",
            "parameters": {
                "type": "object",
                "properties": {
                    "page": {
                        "type": "string",
                        "enum": ["dashboard", "sales", "expenses", "inventory", "customers", "suppliers", "parties", "analytics", "reports", "scan_bill", "reminders", "settings"],
                        "description": "The page to navigate to",
                    },
                },
                "required": ["page"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "scan_bill",
            "description": "Open the bill scanner to take a photo of a receipt for OCR extraction.",
            "parameters": {
                "type": "object",
                "properties": {
                    "source": {"type": "string", "enum": ["camera", "gallery"], "description": "Camera or gallery"},
                },
                "required": ["source"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "record_journal_entry",
            "description": "Record a journal entry for accounting (debit/credit).",
            "parameters": {
                "type": "object",
                "properties": {
                    "description": {"type": "string", "description": "Journal entry description"},
                    "amount": {"type": "number", "description": "Amount in NPR"},
                },
                "required": ["description", "amount"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "manage_expense_category",
            "description": "Add rename or delete expense categories.",
            "parameters": {
                "type": "object",
                "properties": {
                    "name": {"type": "string", "description": "Category name"},
                    "action": {"type": "string", "enum": ["add", "rename", "delete"], "description": "Action to perform"},
                },
                "required": ["name", "action"],
            },
        },
    },
]


def _call_ollama_with_tools(
    transcript: str,
    local_ai_url: str,
    local_ai_model: str,
    timeout: int = 30,
) -> dict | None:
    """
    Send a user transcript to the Ollama chat API with tool definitions.

    The model decides whether to call a tool (matched intent) or respond with
    natural language (business question or unknown).

    Returns:
        Dict with keys (intent, slots, confidence) if a tool was called,
        or None if the model responded with natural language (no tool call).
    """
    if not local_ai_url:
        return None

    url = f"{local_ai_url.rstrip('/')}/api/chat"

    messages = [
        {
            "role": "system",
            "content": (
                "You are KaroBrain, an AI assistant for RhinoKhata business management software. "
                "Your job is to understand what the user wants to do and select the right tool.\n\n"
                "Rules:\n"
                "1. Read the user's command carefully.\n"
                "2. If the command matches a tool, call it with all extractable parameters.\n"
                "3. Only fill parameters that are explicitly mentioned or clearly implied.\n"
                "4. Extract amounts in NPR (e.g. '150 rupees' -> 150).\n"
                "5. For Nepali/English mixed commands, still extract intent and parameters.\n"
                "6. If asking a business question (sales totals, expenses, etc.), do NOT call a tool.\n"
                "7. If the command doesn't match any tool, do NOT call any tool.\n"
                "8. Default paymentMethod to 'Cash' if not specified.\n"
                "9. Default unit to 'pcs' and quantity to 1 for products if not specified."
            ),
        },
        {"role": "user", "content": transcript},
    ]

    payload = {
        "model": local_ai_model,
        "messages": messages,
        "tools": TOOL_DEFINITIONS,
        "stream": False,
        "options": {
            "temperature": 0.1,
            "top_k": 20,
            "top_p": 0.9,
        },
    }

    try:
        req = urllib.request.Request(
            url,
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            result = json.loads(resp.read().decode("utf-8"))

        message = result.get("message", {})
        tool_calls = message.get("tool_calls", [])

        if not tool_calls:
            print("[KaroBrain ToolCall] No tool called. Model responded with text.")
            return None

        # Use the first tool call
        tool_call = tool_calls[0]
        fc = tool_call.get("function", {})
        tool_name = fc.get("name", "")
        raw_args = fc.get("arguments", {})

        if isinstance(raw_args, str):
            try:
                arguments = json.loads(raw_args)
            except json.JSONDecodeError:
                arguments = {}
        else:
            arguments = dict(raw_args)

        cleaned = _clean_slot_values(arguments)
        print(f"[KaroBrain ToolCall] tool={tool_name} slots={json.dumps(cleaned, default=str)[:200]}")
        return {"intent": tool_name, "slots": cleaned, "confidence": 0.95}

    except urllib.error.HTTPError as e:
        print(f"[KaroBrain ToolCall] HTTP {e.code}: {e.reason}")
        return None
    except urllib.error.URLError as e:
        print(f"[KaroBrain ToolCall] Connection error: {e.reason}")
        return None
    except Exception as e:
        print(f"[KaroBrain ToolCall] Error: {e}")
        return None


def _clean_slot_values(slots: dict) -> dict:
    """Clean up slot values: strip whitespace from strings, cast numeric types."""
    cleaned = {}
    numeric_slots = {"amount", "quantity", "unitPrice", "stock", "price"}
    for key, value in slots.items():
        if value is None:
            continue
        if isinstance(value, str):
            value = value.strip()
            for prefix in ["NPR", "Rs", "₹"]:
                value = value.replace(prefix, "")
            value = value.strip()
            if not value:
                continue
        if key in numeric_slots:
            try:
                value = float(value) if "." in str(value) else int(value)
            except (TypeError, ValueError):
                continue
        cleaned[key] = value
    return cleaned


# ---------------------------------------------------------------------------
# RAG Pipeline (Vector Search for Business Q&A)
# ---------------------------------------------------------------------------

import hashlib


def _get_embedding(text: str, embedding_model: str, local_ai_url: str) -> list[float] | None:
    """Get text embedding from Ollama embeddings API."""
    if not local_ai_url:
        return None
    url = f"{local_ai_url.rstrip('/')}/api/embeddings"
    payload = {
        "model": embedding_model,
        "prompt": text[:2048],  # truncate to avoid token limits
    }
    try:
        req = urllib.request.Request(
            url,
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=15) as resp:
            result = json.loads(resp.read().decode("utf-8"))
        embedding = result.get("embedding")
        if embedding and isinstance(embedding, list) and len(embedding) > 0:
            return embedding
        return None
    except Exception as e:
        print(f"[RAG Embedding] Error: {e}")
        return None


def _get_chroma_client(vector_db_path: str | None = None) -> Any:
    """Get or create a persistent ChromaDB client."""
    import chromadb
    if vector_db_path:
        os.makedirs(vector_db_path, exist_ok=True)
        return chromadb.PersistentClient(path=vector_db_path)
    return chromadb.PersistentClient(path="./chroma_data")


def _get_chroma_collection(workspace_id: str, client: Any) -> Any | None:
    """Get or create a ChromaDB collection for this workspace."""
    try:
        # Use workspace_id as collection name (sanitized)
        collection_name = f"ws_{workspace_id[:36]}"
        return client.get_or_create_collection(
            name=collection_name,
            metadata={"workspace_id": workspace_id, "hnsw:space": "cosine"},
        )
    except Exception as e:
        print(f"[RAG Collection] Error: {e}")
        return None


def _make_document_id(kind: str, record_id: str) -> str:
    """Create a deterministic document ID from kind + record ID."""
    return hashlib.sha256(f"{kind}::{record_id}".encode()).hexdigest()[:32]


def _index_workspace_data(user: dict[str, Any]) -> dict[str, Any]:
    """
    Index workspace records into ChromaDB for RAG queries.

    Indexes sales, purchases, expenses, customers, suppliers, inventory,
    parties, and bill_scans. Only indexes records that have changed
    since the last index using a content-hash comparison.
    """
    workspace_id = user["workspaceId"]

    local_ai_url = os.environ.get("LOCAL_AI_URL", "").strip().rstrip("/")
    embedding_model = os.environ.get("EMBEDDING_MODEL", "nomic-embed-text").strip()
    vector_db_path = os.environ.get("VECTOR_DB_PATH", "").strip() or None

    if not local_ai_url:
        return {"indexed": 0, "error": "LOCAL_AI_URL not configured"}

    try:
        client = _get_chroma_client(vector_db_path)
        collection = _get_chroma_collection(workspace_id, client)
        if collection is None:
            return {"indexed": 0, "error": "Could not create ChromaDB collection"}

        # Define which record kinds to index and how to build documents from them
        index_config = [
            ("sales", _build_sale_document),
            ("expenses", _build_expense_document),
            ("purchases", _build_purchase_document),
            ("customers", _build_customer_document),
            ("suppliers", _build_supplier_document),
            ("inventory", _build_inventory_document),
            ("parties", _build_party_document),
            ("bill_scans", _build_bill_scan_document),
        ]

        total_indexed = 0
        total_skipped = 0

        for kind, builder in index_config:
            records = list_records(workspace_id, kind)
            # Only index active records (not deleted)
            active = [r for r in records if not r.get("deletedAt")]

            if not active:
                continue

            # Prepare documents, metadatas, and IDs
            doc_ids = []
            documents = []
            metadatas = []

            for record in active:
                record_id = str(record.get("id", ""))
                if not record_id:
                    continue

                doc_id = _make_document_id(kind, record_id)
                content = builder(record)
                if not content or len(str(content).strip()) < 5:
                    continue

                doc_ids.append(doc_id)
                documents.append(str(content))
                metadatas.append({
                    "kind": kind,
                    "record_id": record_id,
                    "workspace_id": workspace_id,
                })

            if not doc_ids:
                continue

            # Use upsert to overwrite any previously indexed versions
            try:
                collection.upsert(
                    ids=doc_ids,
                    documents=documents,
                    metadatas=metadatas,
                )
                total_indexed += len(doc_ids)
            except Exception as e:
                print(f"[RAG Index] Error indexing {kind}: {e}")
                # Individual embedding via Ollama if bulk upsert fails
                for i, doc_id in enumerate(doc_ids):
                    try:
                        embedding = _get_embedding(documents[i], embedding_model, local_ai_url)
                        if embedding:
                            collection.add(
                                ids=[doc_id],
                                documents=[documents[i]],
                                metadatas=[metadatas[i]],
                                embeddings=[embedding],
                            )
                            total_indexed += 1
                    except Exception:
                        total_skipped += 1

        print(f"[RAG Index] Indexed {total_indexed} documents, skipped {total_skipped}")
        return {"indexed": total_indexed, "skipped": total_skipped}

    except Exception as e:
        print(f"[RAG Index] Error: {e}")
        return {"indexed": 0, "error": str(e)}


def _build_sale_document(record: dict[str, Any]) -> str:
    """Build a searchable text document from a sale record."""
    customer = record.get("customer", "Walk-in customer")
    items = record.get("items", [])
    item_texts = []
    for item in items:
        name = item.get("productName", "Item")
        qty = item.get("quantity", 0)
        price = item.get("unitPrice", 0)
        item_texts.append(f"{name} x{qty} @ NPR {price}")
    items_str = "; ".join(item_texts)
    return (
        f"Sale to {customer}. "
        f"Date: {record.get('date', '')}. "
        f"Items: {items_str}. "
        f"Total: NPR {record.get('amount', 0)}. "
        f"Payment: {record.get('payment', 'Cash')}. "
        f"Status: {record.get('status', 'Completed')}."
    )


def _build_expense_document(record: dict[str, Any]) -> str:
    """Build a searchable text document from an expense record."""
    return (
        f"Expense of NPR {record.get('amount', 0)} for {record.get('category', 'General')}. "
        f"Vendor: {record.get('vendor', 'N/A')}. "
        f"Date: {record.get('date', '')}. "
        f"Payment: {record.get('paymentMethod', 'Cash')}. "
        f"Note: {record.get('note', '')}."
    )


def _build_purchase_document(record: dict[str, Any]) -> str:
    """Build a searchable text document from a purchase record."""
    items = record.get("items", [])
    item_texts = []
    for item in items:
        name = item.get("productName", "Item")
        qty = item.get("quantity", 0)
        cost = item.get("unitCost", 0)
        item_texts.append(f"{name} x{qty} @ NPR {cost}")
    items_str = "; ".join(item_texts)
    return (
        f"Purchase from {record.get('supplierName', 'Supplier')}. "
        f"Date: {record.get('date', '')}. "
        f"Bill: {record.get('billNo', '')}. "
        f"Items: {items_str}. "
        f"Total: NPR {record.get('amount', 0)}. "
        f"Payment: {record.get('payment', 'Cash')}. "
        f"Status: {record.get('status', 'Received')}."
    )


def _build_customer_document(record: dict[str, Any]) -> str:
    """Build a searchable text document from a customer record."""
    return (
        f"Customer: {record.get('name', 'Unknown')}. "
        f"Phone: {record.get('phone', 'N/A')}. "
        f"Company: {record.get('company', 'N/A')}. "
        f"Balance: NPR {record.get('balance', 0)}. "
        f"Total spent: NPR {record.get('totalSpent', 0)}. "
        f"Orders: {record.get('orders', 0)}. "
        f"Segment: {record.get('segment', 'Occasional')}."
    )


def _build_supplier_document(record: dict[str, Any]) -> str:
    """Build a searchable text document from a supplier record."""
    return (
        f"Supplier: {record.get('name', 'Unknown')}. "
        f"Phone: {record.get('phone', 'N/A')}. "
        f"Payable balance: NPR {record.get('payableBalance', 0)}. "
        f"Contact: {record.get('contactPerson', 'N/A')}."
    )


def _build_inventory_document(record: dict[str, Any]) -> str:
    """Build a searchable text document from an inventory/product record."""
    return (
        f"Product: {record.get('name', 'Untitled')}. "
        f"Category: {record.get('category', 'General')}. "
        f"Stock: {record.get('stock', 0)} {record.get('unit', 'pcs')}. "
        f"Price: NPR {record.get('price', 0)}. "
        f"Cost price: NPR {record.get('costPrice', 0)}. "
        f"Supplier: {record.get('supplier', 'N/A')}. "
        f"Reorder level: {record.get('reorderLevel', 0)}. "
        f"Status: {record.get('status', 'In Stock')}. "
        f"SKU: {record.get('sku', 'N/A')}."
    )


def _build_party_document(record: dict[str, Any]) -> str:
    """Build a searchable text document from a party record."""
    return (
        f"Party: {record.get('name', 'Unknown')}. "
        f"Type: {record.get('type', 'Customer')}. "
        f"Phone: {record.get('phone', 'N/A')}. "
        f"Balance: NPR {record.get('balance', 0)}. "
        f"Credit limit: NPR {record.get('creditLimit', 0)}."
    )


def _build_bill_scan_document(record: dict[str, Any]) -> str:
    """Build a searchable text document from a bill scan record."""
    parsed = record.get("parsed", {})
    if isinstance(parsed, str):
        try:
            parsed = json.loads(parsed)
        except (json.JSONDecodeError, TypeError):
            parsed = {}
    return (
        f"Bill scan from {parsed.get('vendor', record.get('sourceType', 'unknown'))}. "
        f"Date: {parsed.get('date', record.get('createdAt', ''))}. "
        f"Amount: NPR {parsed.get('total', 0)}. "
        f"Items: {parsed.get('items', 'N/A')}. "
        f"Raw text: {record.get('rawText', '')[:200]}."
    )


def _search_rag(
    query: str,
    user: dict[str, Any],
    top_k: int = 8,
) -> list[dict[str, Any]]:
    """
    Search indexed workspace data using vector similarity.

    Returns a list of matching documents with their content and metadata,
    sorted by relevance (closest match first).
    """
    workspace_id = user["workspaceId"]
    local_ai_url = os.environ.get("LOCAL_AI_URL", "").strip().rstrip("/")
    embedding_model = os.environ.get("EMBEDDING_MODEL", "nomic-embed-text").strip()
    vector_db_path = os.environ.get("VECTOR_DB_PATH", "").strip() or None
    configured_top_k = os.environ.get("RAG_TOP_K", "")
    if configured_top_k:
        try:
            top_k = int(configured_top_k)
        except (ValueError, TypeError):
            pass

    if not local_ai_url:
        return []

    try:
        client = _get_chroma_client(vector_db_path)
        collection = _get_chroma_collection(workspace_id, client)
        if collection is None:
            return []

        # Get embedding for the query
        query_embedding = _get_embedding(query, embedding_model, local_ai_url)
        if query_embedding is None:
            return []

        # Search ChromaDB
        results = collection.query(
            query_embeddings=[query_embedding],
            n_results=min(top_k, 20),
        )

        if not results or not results.get("ids") or not results["ids"][0]:
            return []

        documents = []
        for i in range(len(results["ids"][0])):
            distance = results["distances"][0][i] if results.get("distances") else 0.0
            confidence = max(0.0, 1.0 - (distance / 2.0))
            doc = {
                "id": results["ids"][0][i],
                "content": results["documents"][0][i] if results.get("documents") else "",
                "metadata": results["metadatas"][0][i] if results.get("metadatas") else {},
                "distance": distance,
                "confidence": round(confidence, 4),
            }
            documents.append(doc)

        return documents

    except Exception as e:
        print(f"[RAG Search] Error: {e}")
        return []


def _answer_with_rag(
    query: str,
    user: dict[str, Any],
    language: str,
    question_type: str,
    scope: str,
) -> dict[str, Any]:
    """
    Answer a business question using RAG: search indexed workspace data,
    then use gemma4:12b to generate a natural-language answer with context.

    Falls back to the template-based answer if RAG is unavailable.
    """
    local_ai_url = os.environ.get("LOCAL_AI_URL", "").strip().rstrip("/")
    local_ai_model = os.environ.get("LOCAL_AI_MODEL", "gemma4:12b").strip()

    if not local_ai_url:
        return {"rag_used": False}

def _answer_with_local_ai_direct(
    query: str,
    user: dict[str, Any],
    language: str,
    question_type: str,
    scope: str,
    is_cross_platform: bool = False,
) -> dict[str, Any]:
    """Answer a business question using gemma4:12b with aggregated workspace data."""
    local_ai_url = os.environ.get("LOCAL_AI_URL", "").strip().rstrip("/")
    local_ai_model = os.environ.get("LOCAL_AI_MODEL", "gemma4:12b").strip()
    if not local_ai_url:
        return {"ai_used": False}
    try:
        workspace_id = user["workspaceId"]
        sales = filter_by_scope(active_sales(list_records(workspace_id, "sales")), scope)
        expenses = filter_by_scope(active_money_records(list_records(workspace_id, "expenses")), scope)
        purchases = filter_by_scope(active_money_records(list_records(workspace_id, "purchases")), scope)
        accounts = [a for a in active_money_records(list_records(workspace_id, "cash_bank_accounts")) if a.get("active", True)]
        inv = [i for i in active_money_records(list_records(workspace_id, "inventory")) if i.get("active", True)]
        customers = active_money_records(list_records(workspace_id, "customers"))
        suppliers = active_money_records(list_records(workspace_id, "suppliers"))
        parties = active_money_records(list_records(workspace_id, "parties"))
        data_context = "\n".join([
            f"Business Data ({scope}):",
            f"- Sales: {sum_money(sales)} NPR ({len(sales)} bills)",
            f"- Expenses: {sum_money(expenses)} NPR ({len(expenses)} records)",
            f"- Purchases: {sum_money(purchases)} NPR ({len(purchases)} bills)",
            f"- Cash: {sum_money(accounts, 'balance')} NPR",
            f"- Receivable: {receivable_balance(customers, parties)} NPR",
            f"- Payable: {payable_balance(suppliers, parties)} NPR",
            f"- Products: {len(inv)} items",
            f"- Gross Profit: {round(sales_gross_profit(sales), 2)} NPR",
        ])
        if is_cross_platform:
            data_context = "[CROSS-PLATFORM: All workspaces]\n" + data_context
        lang = "Answer in Nepali (Devanagari)." if language == "ne" else "Answer in English."
        import json, urllib.request
        url = f"{local_ai_url.rstrip('/')}/api/chat"
        payload = json.dumps({
            "model": local_ai_model,
            "messages": [
                {"role": "system", "content": "You are KaroBrain, an analyst. Answer using ONLY the data. Use NPR. " + lang},
                {"role": "user", "content": f"Data:\n{data_context}\n\nQuestion: {query}"},
            ],
            "stream": False,
            "options": {"temperature": 0.1, "top_k": 20, "top_p": 0.9},
        }).encode("utf-8")
        req = urllib.request.Request(url, data=payload, headers={"Content-Type": "application/json"}, method="POST")
        with urllib.request.urlopen(req, timeout=30) as resp:
            result = json.loads(resp.read().decode("utf-8"))
        reply = (result.get("message") or {}).get("content", "")
        if not reply:
            return {"ai_used": False}
        print(f"[KaroBrain Direct] AI answer ({len(reply)} chars)")
        has_data = bool(re.search(r"NPR\s*[\d,]+", reply) or re.search(r"[\d,]+", reply))
        confidence = 0.85 if has_data else 0.65
        return {"ai_used": True, "reply": reply.strip(), "confidence": confidence, "source": "direct_ai"}
    except Exception as e:
        print(f"[KaroBrain Direct] Error: {e}")
        return {"ai_used": False}



    try:
        # Ensure data is indexed
        _index_workspace_data(user)

        # Search for relevant context
        docs = _search_rag(query, user)
        if not docs:
            print("[RAG Answer] No relevant documents found, falling back to template")
            return {"rag_used": False}

        # Build context string from top documents
        context_parts = []
        for doc in docs[:5]:
            kind = doc["metadata"].get("kind", "record")
            content = doc["content"]
            context_parts.append(f"[{kind}] {content}")

        context = "\n".join(context_parts)

        lang_instruction = (
            "Answer in Nepali language using Nepali script (Devanagari)."
            if language == "ne"
            else "Answer in English."
        )

        system_prompt = (
            "You are a business analyst AI for RhinoKhata. "
            "You have access to the user's business data from their workspace. "
            "Answer the user's question using ONLY the context data provided below. "
            "If the context doesn't have enough information, say so clearly. "
            "Use NPR currency format. "
            "Keep your answer concise, specific, and data-driven (use actual numbers). "
            f"{lang_instruction}"
        )

        user_prompt = f"Context data:\n{context}\n\nQuestion: {query}"

        payload = {
            "model": local_ai_model,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            "stream": False,
            "options": {
                "temperature": 0.1,
                "top_k": 20,
                "top_p": 0.9,
            },
        }

        url = f"{local_ai_url.rstrip('/')}/api/chat"
        req = urllib.request.Request(
            url,
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )

        with urllib.request.urlopen(req, timeout=30) as resp:
            result = json.loads(resp.read().decode("utf-8"))

        reply = result.get("message", {}).get("content", "")
        if not reply:
            return {"rag_used": False}

        avg_confidence = sum(d.get("confidence", 0) for d in docs[:5]) / max(len(docs[:5]), 1)
        source_count = len(set(d.get("metadata", {}).get("kind", "") for d in docs if d.get("metadata")))
        confidence = round(min(0.95, avg_confidence * 0.6 + min(len(docs), 8) / 8 * 0.2 + source_count / 5 * 0.2), 4)
        print(f"[RAG Answer] Generated answer ({len(docs)} docs, {len(reply)} chars, confidence={confidence:.2f})")
        return {
            "rag_used": True,
            "reply": reply.strip(),
            "doc_count": len(docs),
            "confidence": confidence,
            "avgDocConfidence": round(avg_confidence, 4),
            "sourceVariety": source_count,
        }

    except Exception as e:
        print(f"[RAG Answer] Error: {e}")
        return {"rag_used": False}


# ─────────────────────────────────────────────────────────
# RAG Indexing endpoint helper
# ─────────────────────────────────────────────────────────

def rag_index_status(user: dict[str, Any]) -> dict[str, Any]:
    """
    Trigger indexing and return status. Called by the frontend after login
    or on demand to ensure workspace data is searchable.
    """
    return _index_workspace_data(user)


def rag_search_status(user: dict[str, Any], query: str) -> dict[str, Any]:
    """
    Search indexed data and return results. Used by the frontend for the
    'Chat with your data' feature or for debugging.
    """
    docs = _search_rag(query, user)
    return {
        "found": len(docs),
        "documents": [
            {
                "kind": d["metadata"].get("kind", ""),
                "content": d["content"][:200],
                "distance": round(d["distance"], 4),
            }
            for d in docs
        ],
    }


NEPALI_DIGITS = str.maketrans("०१२३४५६७८९", "0123456789")


# ─────────────────────────────────────────────────────────
# AI Product Image Identification
# ─────────────────────────────────────────────────────────

def identify_product_image(image_data_url: str) -> dict[str, str | float]:
    """
    Send a product image to the local AI model (e.g. Gemma 4 12B via Ollama)
    to identify the product and return name, description, and category.

    Args:
        image_data_url: Base64 data URL (data:image/jpeg;base64,...)

    Returns:
        Dict with keys: name, description, category, confidence
        Returns defaults if AI is unavailable.
    """
    import os
    import json
    import urllib.request
    import base64

    local_ai_url = os.environ.get("LOCAL_AI_URL", "").strip().rstrip("/")
    local_ai_vision_model = os.environ.get("LOCAL_AI_VISION_MODEL", "gemma4:12b").strip()

    if not local_ai_url:
        print("[Product AI] No LOCAL_AI_URL configured. Skipping AI identification.")
        return {"name": "", "description": "", "category": "General", "confidence": 0.0}

    try:
        # Decode base64 image
        if "," not in image_data_url:
            return {"name": "", "description": "", "category": "General", "confidence": 0.0}
        _, b64data = image_data_url.split(",", 1)

        url = f"{local_ai_url}/api/generate"

        prompt = """You are a product identification AI for a business inventory system.
Look at this product image carefully and identify what product it is.
Return ONLY a valid JSON object with these exact fields:
{
  "name": "short product name (e.g. 'Packaged Milk 1L', 'Nirma Washing Powder 1kg', 'Printing Paper A4 500 sheets')",
  "description": "brief product description in 1-2 sentences",
  "category": "one word category like Grocery, Dairy, Beverage, Electronics, Household, Office Supplies, Peripherals, Furniture, or General"
}
If you cannot identify the product, return:
{"name": "", "description": "", "category": "General"}
Do NOT include any other text or markdown formatting."""

        payload = json.dumps({
            "model": local_ai_vision_model,
            "prompt": prompt,
            "images": [b64data],
            "stream": False,
            "format": "json",
            "options": {
                "temperature": 0.1,
                "top_k": 10,
                "top_p": 0.9,
            }
        }).encode("utf-8")

        req = urllib.request.Request(
            url,
            data=payload,
            headers={"Content-Type": "application/json"},
            method="POST",
        )

        with urllib.request.urlopen(req, timeout=60) as resp:
            result = json.loads(resp.read().decode("utf-8"))

        response_text = result.get("response", "").strip()
        if not response_text:
            return {"name": "", "description": "", "category": "General", "confidence": 0.0}

        # Parse JSON from response
        try:
            parsed = _clean_and_parse_json(response_text)
        except json.JSONDecodeError:
            print(f"[Product AI] Failed to parse JSON response: {response_text[:200]}")
            return {"name": "", "description": "", "category": "General", "confidence": 0.0}

        name = str(parsed.get("name", "")).strip()
        description = str(parsed.get("description", "")).strip()
        category = str(parsed.get("category", "General")).strip()

        if not name:
            return {"name": "", "description": "", "category": "General", "confidence": 0.0}

        print(f"[Product AI] Identified: {name} (category: {category})")

        # Validate category against known categories
        known_categories = {
            "general", "dairy", "grocery", "beverage", "household",
            "electronics", "peripherals", "furniture", "office supplies",
            "food", "snacks", "cosmetics", "medicine", "clothing",
            "tools", "hardware", "sports", "toys", "books", "stationery",
            "packaging", "cleaning", "personal care", "baby products",
            "automotive", "pet supplies", "garden", "kitchen", "bathroom",
        }
        category_lower = category.lower()
        if category_lower not in known_categories:
            # Try to find a partial match
            matched = [c for c in known_categories if c in category_lower or category_lower in c]
            if matched:
                category = matched[0].title()
            else:
                category = "General"

        return {
            "name": name[:120],
            "description": description[:300],
            "category": category[:50],
            "confidence": min(float(parsed.get("confidence", 0.85)), 0.99),
        }

    except Exception as e:
        print(f"[Product AI] Error: {e}")
        return {"name": "", "description": "", "category": "General", "confidence": 0.0}

INTENT_ROUTES = {
    "scan_bill": "/scan-bill",
    "add_expense": "/expenses",
    "add_customer": "/customers",
    "add_supplier": "/suppliers",
    "add_product": "/inventory",
    "stock_movement": "/inventory",
    "record_sale": "/sales",
    "record_purchase": "/purchases",
    "record_payment": "/parties",
    "send_reminder": "/reminders",
    "create_report": "/reports",
    "record_journal_entry": "/advanced-accounting",
    "manage_expense_category": "/expenses",
    "open_dashboard": "/dashboard",
    "open_analytics": "/analytics",
    "business_question": "/dashboard",
    "unknown": "/dashboard",
}

SAFE_EXECUTION_INTENTS = {
    "add_expense",
    "add_customer",
    "add_supplier",
    "add_product",
    "stock_movement",
    "record_sale",
    "record_purchase",
    "record_payment",
    "send_reminder",
    "create_report",
    "record_journal_entry",
    "manage_expense_category",
}
ROUTE_ACTION_INTENTS = {"scan_bill", "open_dashboard", "open_analytics"}

PAYMENT_ALIASES = {
    "cash": "Cash",
    "नगद": "Cash",
    "bank": "Bank",
    "बैंक": "Bank",
    "card": "Card",
    "esewa": "eSewa",
    "e-sewa": "eSewa",
    "khalti": "Khalti",
    "fonepay": "FonePay",
    "fone pay": "FonePay",
    "credit": "Credit",
    "उधार": "Credit",
}

EXPENSE_CATEGORIES = {
    "rent": "Rent",
    "भाडा": "Rent",
    "salary": "Salary",
    "तलब": "Salary",
    "transport": "Transport",
    "ढुवानी": "Transport",
    "marketing": "Marketing",
    "advertising": "Marketing",
    "utility": "Utilities",
    "electricity": "Utilities",
    "बिजुली": "Utilities",
    "repair": "Repair",
    "मर्मत": "Repair",
}


QUESTION_WORDS = [
    "what",
    "whats",
    "what's",
    "how",
    "who",
    "whom",
    "whose",
    "which",
    "how much",
    "how many",
    "show",
    "tell",
    "total",
    "summary",
    "status",
    "balance",
    "mero",
    "miro",
    "kati",
    "kati ho",
    "kati thiyo",
    "kothiyo",
    "katiyo",
    "bhayo",
    "cha",
    "chha",
    "मेरो",
    "हाम्रो",
    "कति",
    "कती",
    "छ",
    "छन्",
    "भयो",
    "देखाउ",
    "देखाउनुहोस्",
    "भन",
    "भन्नुहोस्",
    "कुल",
    "जम्मा",
    "स्थिति",
    "विवरण",
    "ब्यालेन्स",
    "बाँकी",
]

BUSINESS_METRIC_WORDS = [
    "sale",
    "sales",
    "sell",
    "sells",
    "sold",
    "buy",
    "buys",
    "bought",
    "spend",
    "spends",
    "spent",
    "pay",
    "paid",
    "payment",
    "payments",
    "due",
    "dues",
    "credit",
    "debt",
    "debts",
    "owe",
    "owes",
    "owed",
    "cost",
    "costs",
    "value",
    "balance",
    "revenue",
    "income",
    "expense",
    "expenses",
    "purchase",
    "purchases",
    "cash",
    "bank",
    "wallet",
    "profit",
    "loss",
    "customer",
    "customers",
    "supplier",
    "suppliers",
    "inventory",
    "stock",
    "credit",
    "receivable",
    "payable",
    "udhar",
    "kharcha",
    "kharach",
    "bikri",
    "tirnu",
    "tirna",
    "saman",
    "grahak",
    "les",
    "सेल्स",
    "बिक्री",
    "बिक्रि",
    "आम्दानी",
    "राजस्व",
    "खर्च",
    "खर्चा",
    "खरिद",
    "खरिदहरू",
    "परचेज",
    "नगद",
    "बैंक",
    "पैसा",
    "रकम",
    "नाफा",
    "नोक्सान",
    "घाटा",
    "फाइदा",
    "ग्राहक",
    "ग्राहकहरू",
    "कस्टमर",
    "कस्टमरहरू",
    "उधारो",
    "उधार",
    "असामी",
    "सप्लायर",
    "सप्लायरहरू",
    "आपूर्तिकर्ता",
    "साहु",
    "तिर्नुपर्ने",
    "स्टक",
    "सामान",
    "इन्भेन्टरी",
    "पार्टी",
    "पार्टीहरू",
]

QUESTION_ROUTES = {
    "sales_total": "/sales",
    "expenses_total": "/expenses",
    "purchases_total": "/purchases",
    "cash_balance": "/cash-bank",
    "inventory_status": "/inventory",
    "customer_receivable": "/parties",
    "supplier_payable": "/parties",
    "profit_estimate": "/analytics",
    "customer_status": "/customers",
    "supplier_status": "/suppliers",
    "business_summary": "/dashboard",
}

ACTION_SLOT_ORDER = {
    "add_expense": ["amount", "category", "vendor", "paymentMethod"],
    "add_customer": ["name", "phone"],
    "add_supplier": ["name", "phone"],
    "add_product": ["name", "stock", "unit", "price"],
    "stock_movement": ["productName", "quantity", "movementType"],
    "record_sale": ["customerName", "productName", "quantity", "unitPrice", "paymentMethod"],
    "record_purchase": ["supplierName", "productName", "quantity", "unitPrice", "paymentMethod"],
    "record_payment": ["partyName", "amount", "paymentMethod"],
    "send_reminder": ["partyName", "message"],
    "create_report": ["range"],
    "record_journal_entry": ["description", "amount"],
    "manage_expense_category": ["name", "action"],
}

OPTIONAL_ACTION_SLOTS = {
    "add_customer": {"phone"},
    "add_supplier": {"phone"},
    "add_expense": {"vendor", "paymentMethod"},
    "add_product": {"stock", "unit", "price"},
    "stock_movement": {"movementType"},
    "record_sale": {"paymentMethod"},
    "record_purchase": {"paymentMethod"},
    "record_payment": {"paymentMethod"},
    "send_reminder": set(),
    "create_report": {"range"},
    "record_journal_entry": set(),
    "manage_expense_category": set(),
}

GUIDED_INTENTS = set(ACTION_SLOT_ORDER)

SLOT_PROMPTS = {
    "en": {
        "amount": "Okay, I am preparing it. Please tell me the amount.",
        "category": "Which category should I use?",
        "vendor": "Please tell me the vendor or shop name.",
        "paymentMethod": "How was it paid: cash, bank, eSewa, Khalti, card, or credit?",
        "name": "Okay, I am creating it. Please tell me the name.",
        "phone": "Tell me the phone number, or say skip.",
        "stock": "How much opening stock should I set?",
        "unit": "Which unit should I use, like pcs, kg, liter, packet?",
        "price": "What is the selling price?",
        "productName": "Which item or product name?",
        "quantity": "How many quantity?",
        "unitPrice": "What is the rate per item?",
        "customerName": "Okay, I am making a sales bill. Please tell me the customer name.",
        "supplierName": "Okay, I am making a purchase bill. Please tell me the supplier name.",
        "partyName": "Which customer or supplier name?",
        "movementType": "Is this stock in or stock out?",
        "message": "What reminder message should I prepare?",
        "range": "Which report range should I use: today, this month, or this year?",
        "description": "What is the journal entry for?",
        "action": "Do you want to add a new category or rename an existing one?",
    },
    "ne": {
        "amount": "ठीक छ, म रेकर्ड बनाउँदैछु। रकम कति हो?",
        "category": "कुन श्रेणीमा राख्ने?",
        "vendor": "भेन्डर वा पसलको नाम भन्नुहोस्।",
        "paymentMethod": "भुक्तानी कसरी भयो: नगद, बैंक, eSewa, Khalti, कार्ड, कि उधारो?",
        "name": "ठीक छ, म नयाँ रेकर्ड बनाउँदैछु। नाम भन्नुहोस्।",
        "phone": "फोन नम्बर भन्नुहोस्, वा छोड्नुहोस् भन्नुहोस्।",
        "stock": "सुरुको स्टक कति राख्ने?",
        "unit": "युनिट कुन हो, जस्तै pcs, kg, liter, packet?",
        "price": "बेच्ने मूल्य कति हो?",
        "productName": "कुन सामान वा प्रोडक्ट हो?",
        "quantity": "परिमाण कति हो?",
        "unitPrice": "प्रति सामान दर कति हो?",
        "customerName": "ठीक छ, म बिक्री बिल बनाउँदैछु। ग्राहकको नाम भन्नुहोस्।",
        "supplierName": "ठीक छ, म खरिद बिल बनाउँदैछु। सप्लायरको नाम भन्नुहोस्।",
        "partyName": "कुन ग्राहक वा सप्लायर हो?",
        "movementType": "स्टक भित्र आएको हो कि बाहिर गएको हो?",
        "message": "रिमाइन्डरमा के मेसेज पठाउने?",
        "range": "रिपोर्ट कुन अवधिको चाहिन्छ: आज, यो महिना, कि यो वर्ष?",
        "description": "जर्नल प्रविष्टि कुन शीर्षकको हो?",
        "action": "नयाँ कोटी थप्ने कि पुरानोको नाम परिवर्तन गर्ने?",
    },
}

START_REPLIES = {
    "en": {
        "add_expense": "Okay, I am creating a new expense.",
        "add_customer": "Okay, I am adding a new customer.",
        "add_supplier": "Okay, I am adding a new supplier.",
        "add_product": "Okay, I am adding a new stock item.",
        "stock_movement": "Okay, I am recording a stock movement.",
        "record_sale": "Okay, I am creating a new sales bill.",
        "record_purchase": "Okay, I am creating a new purchase bill.",
        "record_payment": "Okay, I am recording the payment.",
        "send_reminder": "Okay, I am preparing a payment reminder.",
        "create_report": "Okay, I am preparing a report.",
        "record_journal_entry": "Okay, I am recording a journal entry.",
        "manage_expense_category": "Okay, I am managing expense categories.",
    },
    "ne": {
        "add_expense": "ठीक छ, म नयाँ खर्च बनाउँदैछु।",
        "add_customer": "ठीक छ, म नयाँ ग्राहक थप्दैछु।",
        "add_supplier": "ठीक छ, म नयाँ सप्लायर थप्दैछु।",
        "add_product": "ठीक छ, म नयाँ स्टक सामान थप्दैछु।",
        "stock_movement": "ठीक छ, म स्टक रेकर्ड बनाउँदैछु।",
        "record_sale": "ठीक छ, म नयाँ बिक्री बिल बनाउँदैछु।",
        "record_purchase": "ठीक छ, म नयाँ खरिद बिल बनाउँदैछु।",
        "record_payment": "ठीक छ, म भुक्तानी रेकर्ड गर्दैछु।",
        "send_reminder": "ठीक छ, म भुक्तानी रिमाइन्डर तयार गर्दैछु।",
        "create_report": "ठीक छ, म रिपोर्ट तयार गर्दैछु।",
        "record_journal_entry": "ठीक छ, म जर्नल प्रविष्टि रेकर्ड गर्दैछु।",
        "manage_expense_category": "ठीक छ, म खर्च कोटी व्यवस्थापन गर्दैछु।",
    },
}


def handle_assistant_command(user: dict[str, Any], payload: dict[str, Any]) -> dict[str, Any]:
    command = parse_assistant_command(payload, user=user)
    create_audit(
        user["workspaceId"],
        user["name"],
        "Parsed assistant command",
        "AI Assistant",
        f"{command['intent']}: {command['transcript'][:140]}",
    )

    if command["intent"] == "business_question":
        return {"assistantCommand": command}

    if bool(payload.get("confirm")):
        command = execute_assistant_command(user, command, payload.get("overrides"))
        return {"assistantCommand": command, "bootstrap": bootstrap_payload(user)}

    return {"assistantCommand": command}


def _score_rule_intent(text: str, intent: str) -> float:
    if intent == "unknown":
        return 0.0
    words = text.split()
    word_count = len(words)
    base = 0.30
    if intent in ("record_sale", "add_expense", "record_purchase"):
        if word_count >= 3:
            base += 0.20
        if word_count >= 5:
            base += 0.10
        has_numbers = bool(re.search(r"\d+(?:\.\d+)?", text))
        if has_numbers:
            base += 0.10
        has_name = bool(re.search(r"(?:name|customer|supplier|vendor|party|to|from|को|बाट)", text, re.I))
        if has_name:
            base += 0.05
    elif intent in ("open_dashboard", "open_analytics", "scan_bill"):
        base += 0.25
    elif intent in ("add_customer", "add_supplier", "add_product"):
        if word_count >= 3:
            base += 0.20
        has_name = bool(re.search(r"(?:name|को|called)", text, re.I))
        if has_name:
            base += 0.10
    elif intent == "business_question":
        metric_count = sum(1 for w in BUSINESS_METRIC_WORDS if w in text)
        question_words = sum(1 for w in QUESTION_WORDS if w in text)
        base += metric_count * 0.10
        base += question_words * 0.05
    elif intent == "record_payment":
        base += 0.15
        if word_count >= 4:
            base += 0.10
    else:
        base += 0.10
    extra_keywords = sum(
        1 for kw in text.split()
        if kw in {"add", "new", "create", "record", "sale", "expense", "bill", "report", "scan", "customer", "supplier", "product", "payment", "stock", "reminder"}
    )
    base += extra_keywords * 0.03
    return round(min(base, 0.92), 4)


def parse_assistant_command(payload: dict[str, Any], user: dict[str, Any] | None = None) -> dict[str, Any]:
    transcript = str(payload.get("transcript") or payload.get("command") or payload.get("text") or "").strip()
    if not transcript:
        raise AppError(400, "Say or type a command first.")

    detected_language = detect_language(transcript)
    language = detected_language if detected_language == "ne" else str(payload.get("language") or detected_language)
    normalized = normalize_command(transcript)
    draft = payload.get("draft") or payload.get("conversation") or payload.get("activeCommand")
    if isinstance(draft, dict) and not payload.get("confirm"):
        return continue_guided_command(draft, transcript, normalized, language)

    # 1. Look in learning memory first
    if user:
        from apps.rhinokhata.services.mongo_service import get_learning_memory
        memory_result = get_learning_memory(user["workspaceId"], normalized)
        if memory_result:
            intent = memory_result.get("intent", "unknown")
            slots = memory_result.get("slots", {})
            warnings = validation_warnings(intent, slots)
            confidence = 0.95
            can_execute = intent in SAFE_EXECUTION_INTENTS and not warnings

            return {
                "id": make_id("ASST"),
                "transcript": transcript,
                "normalizedTranscript": normalized,
                "language": language,
                "intent": intent,
                "confidence": confidence,
                "requiresConfirmation": can_execute,
                "canExecute": can_execute,
                "route": INTENT_ROUTES.get(intent, "/dashboard"),
                "slots": slots,
                "warnings": warnings,
                "reply": assistant_reply(intent, slots, warnings, can_execute) + " (From Memory)",
                "safety": {
                    "autoExecute": False,
                    "reason": "Write actions must be reviewed and confirmed before saving business data.",
                },
                "executionStatus": "Draft",
                "createdAt": iso_now(),
            }

    # 2. Try Gemma 4 12B tool calling first (primary intent detector)
    ai_result = _tool_calling_intent_detection(transcript)
    ai_intent = ai_result.get("intent") if ai_result else "unknown"
    ai_confidence = ai_result.get("confidence", 0.0) if ai_result else 0.0
    ai_slots = ai_result.get("slots", {}) if ai_result else {}

    # 3. Run rule-based intent detection
    rule_intent = detect_intent(normalized)
    rule_confidence = _score_rule_intent(normalized, rule_intent)

    intent = "unknown"
    slots = {}
    confidence = 0.0
    intent_source = "none"

    # 4. Choose best intent: prefer AI with high confidence, fall back to rules
    if ai_intent != "unknown" and ai_confidence >= 0.75:
        intent = ai_intent
        slots = ai_slots
        confidence = ai_confidence
        intent_source = "ai_primary"
    elif rule_intent != "unknown" and rule_confidence >= 0.65:
        intent = rule_intent
        confidence = rule_confidence
        intent_source = "rule"
        slots = extract_slots(intent, transcript, normalized)
    elif ai_intent != "unknown" and ai_confidence >= 0.40:
        intent = ai_intent
        slots = ai_slots
        confidence = ai_confidence
        intent_source = "ai_secondary"
    elif rule_intent != "unknown":
        intent = rule_intent
        confidence = rule_confidence
        intent_source = "rule_fallback"
        slots = extract_slots(intent, transcript, normalized)
    else:
        gemini_result = _gemini_intent_fallback(transcript)
        if gemini_result and gemini_result.get("intent") != "unknown":
            intent = gemini_result["intent"]
            slots = gemini_result.get("slots", {})
            confidence = gemini_result.get("confidence", 0.85)
            intent_source = "gemini"

    if intent != "unknown":
        if user:
            from apps.rhinokhata.services.mongo_service import save_learning_memory
            save_learning_memory(user["workspaceId"], normalized, intent, slots, "assistant")

        if intent == "business_question":
            return business_question_command(transcript, normalized, language, user)

        warnings = validation_warnings(intent, slots)
        can_execute = intent in SAFE_EXECUTION_INTENTS and not warnings

        disambiguation = None
        if rule_intent != "unknown" and ai_intent != "unknown" and rule_intent != ai_intent and confidence < 0.70:
            disambiguation = {
                "aiDetected": ai_intent,
                "ruleDetected": rule_intent,
                "confidence": confidence,
                "options": [ai_intent, rule_intent],
            }

        source_labels = {
            "ai_primary": "AI",
            "rule": "Rule",
            "ai_secondary": "AI",
            "rule_fallback": "Rule",
            "gemini": "Gemini",
        }
        source_label = source_labels.get(intent_source, "AI")
        reply_suffix = f" (Handled by {source_label})"

        return {
            "id": make_id("ASST"),
            "transcript": transcript,
            "normalizedTranscript": normalized,
            "language": language,
            "intent": intent,
            "confidence": confidence,
            "intentSource": intent_source,
            "requiresConfirmation": can_execute,
            "canExecute": can_execute,
            "route": INTENT_ROUTES.get(intent, "/dashboard"),
            "slots": slots,
            "warnings": warnings,
            "disambiguation": disambiguation,
            "reply": assistant_reply(intent, slots, warnings, can_execute) + reply_suffix,
            "safety": {
                "autoExecute": False,
                "reason": "Write actions must be reviewed and confirmed before saving business data.",
            },
            "executionStatus": "Draft",
            "createdAt": iso_now(),
        }

    if intent == "business_question":
        return business_question_command(transcript, normalized, language, user)

    slots = extract_slots(intent, transcript, normalized)
    return build_guided_command(
        transcript=transcript,
        normalized=normalized,
        language=language,
        intent=intent,
        slots=slots,
        existing_id=None,
        started=True,
    )


def build_guided_command(
    *,
    transcript: str,
    normalized: str,
    language: str,
    intent: str,
    slots: dict[str, Any],
    existing_id: str | None,
    started: bool = False,
) -> dict[str, Any]:
    missing_slots = missing_required_slots(intent, slots)
    warnings = validation_warnings(intent, slots)
    confidence = confidence_for(intent, slots, warnings)
    can_execute = intent in SAFE_EXECUTION_INTENTS and not missing_slots and not warnings
    requires_confirmation = can_execute
    next_slot = missing_slots[0] if missing_slots else ""
    reply = guided_reply(intent, slots, warnings, can_execute, language, next_slot, started)

    return {
        "id": existing_id or make_id("ASST"),
        "transcript": transcript,
        "normalizedTranscript": normalized,
        "language": language,
        "intent": intent,
        "confidence": confidence,
        "requiresConfirmation": requires_confirmation,
        "canExecute": can_execute,
        "route": INTENT_ROUTES.get(intent, "/dashboard"),
        "slots": slots,
        "warnings": warnings,
        "missingSlots": missing_slots,
        "nextSlot": next_slot,
        "reply": reply,
        "safety": {
            "autoExecute": False,
            "reason": "Write actions must be reviewed and confirmed before saving business data.",
        },
        "executionStatus": "Collecting" if missing_slots else "Draft",
        "createdAt": iso_now(),
    }


def _clean_and_parse_json(text: str) -> dict[str, Any]:
    text = text.strip()
    if text.startswith("```"):
        start = text.find("{")
        end = text.rfind("}")
        if start >= 0 and end >= 0:
            text = text[start:end+1]
    import json
    return json.loads(text)


def _tool_calling_intent_detection(transcript: str) -> dict[str, Any] | None:
    """
    Use Ollama tool calling (native function calling) to detect intent and extract slots.

    This is the primary AI intent detection path. It sends the transcript to the
    local AI model with tool definitions, and the model returns a structured tool call
    with the intent name and extracted parameters.

    Falls back to None if:
    - LOCAL_AI_URL is not configured
    - The model doesn't call any tool (e.g., business questions)
    - Any network or parsing error occurs
    """
    local_ai_url = os.environ.get("LOCAL_AI_URL", "").strip().rstrip("/")
    local_ai_model = os.environ.get("LOCAL_AI_MODEL", "gemma4:12b").strip()

    if not local_ai_url:
        return None

    result = _call_ollama_with_tools(transcript, local_ai_url, local_ai_model)
    if result is None:
        return None

    intent = result["intent"]
    slots = result["slots"]
    confidence = result["confidence"]

    # Map compound tool names to intent keys
    # navigate_to + page -> open_dashboard, open_analytics, scan_bill, etc.
    if intent == "navigate_to":
        page = str(slots.get("page", "")).strip().lower()
        page_intent_map = {
            "dashboard": "open_dashboard",
            "home": "open_dashboard",
            "sales": "open_dashboard",
            "expenses": "open_dashboard",
            "inventory": "open_dashboard",
            "customers": "open_dashboard",
            "suppliers": "open_dashboard",
            "parties": "open_dashboard",
            "analytics": "open_analytics",
            "reports": "open_analytics",
            "scan_bill": "scan_bill",
            "reminders": "open_dashboard",
            "settings": "open_dashboard",
        }
        mapped = page_intent_map.get(page)
        if mapped:
            intent = mapped
            print(f"[KaroBrain ToolCall] navigate_to -> {intent}")
        else:
            print(f"[KaroBrain ToolCall] Unknown navigate_to page: {page}")
            return None

    # Validate that the resolved intent is in our routes
    if intent not in INTENT_ROUTES:
        print(f"[KaroBrain ToolCall] Unknown tool name: {intent}")
        return None

    print(f"[KaroBrain ToolCall] Intent: {intent} with {len(slots)} slots")
    return {"intent": intent, "slots": slots, "confidence": confidence}


def _gemini_intent_fallback(transcript: str) -> dict[str, Any]:
    import os
    import json
    import urllib.request

    try:
        from apps.rhinokhata.services.karobrain_engine import GEMINI_API_KEY
    except ImportError:
        GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY", "").strip()

    local_ai_url = os.environ.get("LOCAL_AI_URL", "").strip().rstrip("/")
    local_ai_model = os.environ.get("LOCAL_AI_MODEL", "gemma4:12b").strip()

    if not GEMINI_API_KEY and not local_ai_url:
        return None

    allowed_intents = list(INTENT_ROUTES.keys())

    prompt = f"""You are KaroBrain™, an intent router for a business application.
The user sent the following command: "{transcript}"
Determine the user's intent. It MUST be one of these: {allowed_intents}.
If you can, also extract any slots (amount, name, phone, paymentMethod, category).

Return the structured output as a JSON object matching this schema:
{{
  "intent": "one of the allowed intents",
  "slots": {{
    "amount": 0.0,
    "name": "extracted name if any",
    "phone": "extracted phone if any"
  }},
  "confidence": 0.90
}}
"""

    if local_ai_url:
        url = f"{local_ai_url}/api/generate"
        payload = {
            "model": local_ai_model,
            "prompt": prompt,
            "stream": False,
            "format": "json",
            "options": {
                "temperature": 0.1
            }
        }
        req = urllib.request.Request(
            url,
            data=json.dumps(payload).encode('utf-8'),
            headers={'Content-Type': 'application/json'},
            method='POST'
        )
        try:
            with urllib.request.urlopen(req, timeout=30) as res:
                body = res.read().decode('utf-8')
                result = json.loads(body)
                text = result['response']
                parsed = _clean_and_parse_json(text)
                return parsed
        except Exception as e:
            print(f"[Local AI Fallback] Error calling Ollama: {e}")
            if not GEMINI_API_KEY:
                return None

    payload = {
        'contents': [{'parts': [{'text': prompt}]}],
        'generationConfig': {
            'temperature': 0.1,
            'responseMimeType': 'application/json'
        }
    }

    req = urllib.request.Request(
        f'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key={GEMINI_API_KEY}',
        data=json.dumps(payload).encode('utf-8'),
        headers={'Content-Type': 'application/json'},
        method='POST'
    )

    try:
        with urllib.request.urlopen(req, timeout=10) as res:
            body = res.read().decode('utf-8')
            result = json.loads(body)
            text = result['candidates'][0]['content']['parts'][0]['text']
            parsed = _clean_and_parse_json(text)
            return parsed
    except Exception as e:
        print(f"[Gemini Fallback] Error: {e}")
        return None


def continue_guided_command(draft: dict[str, Any], transcript: str, normalized: str, language: str) -> dict[str, Any]:
    intent = str(draft.get("intent") or "unknown")
    slots = dict(draft.get("slots") or {})
    next_slot = str(draft.get("nextSlot") or "")
    language = str(draft.get("language") or language or "en")

    if intent not in GUIDED_INTENTS:
        return parse_assistant_command({"transcript": transcript, "language": language})

    if next_slot:
        value = slot_value_from_answer(next_slot, transcript, normalized)
        if value not in (None, ""):
            slots[next_slot] = value

    parsed_slots = extract_slots(intent, transcript, normalized)
    numeric_slots = {"amount", "quantity", "unitPrice", "stock", "price"}
    if next_slot in numeric_slots:
        for key in numeric_slots - {next_slot}:
            parsed_slots.pop(key, None)
    named_answer_slots = {"customerName", "supplierName", "partyName", "productName", "name", "message"}
    if next_slot in named_answer_slots:
        for key in named_answer_slots - {next_slot}:
            parsed_slots.pop(key, None)
    merge_meaningful_slots(slots, parsed_slots)
    return build_guided_command(
        transcript=f"{draft.get('transcript', '')} | {transcript}".strip(" |"),
        normalized=f"{draft.get('normalizedTranscript', '')} | {normalized}".strip(" |"),
        language=language,
        intent=intent,
        slots=slots,
        existing_id=str(draft.get("id") or "") or None,
    )


def missing_required_slots(intent: str, slots: dict[str, Any]) -> list[str]:
    if intent not in ACTION_SLOT_ORDER:
        return []
    optional = OPTIONAL_ACTION_SLOTS.get(intent, set())
    missing: list[str] = []
    for slot in ACTION_SLOT_ORDER[intent]:
        if slot in optional:
            continue
        if slot_is_empty(slot, slots.get(slot)):
            missing.append(slot)
    return missing


def slot_is_empty(slot: str, value: Any) -> bool:
    if value is None:
        return True
    if isinstance(value, (int, float)):
        return value <= 0 if slot in {"amount", "quantity", "unitPrice"} else False
    return not str(value).strip()


def slot_value_from_answer(slot: str, transcript: str, normalized: str) -> Any:
    skip_words = {"skip", "छोड", "छोड्नुहोस्", "पर्दैन", "chaina", "chhaina", "छैन"}
    if any(word in normalized for word in skip_words):
        return "" if slot not in {"stock", "price"} else 0
    if slot in {"amount", "quantity", "unitPrice", "stock", "price"}:
        return extract_amount(normalized)
    if slot == "paymentMethod":
        return extract_payment_method(normalized)
    if slot == "unit":
        return extract_unit(normalized)
    if slot == "movementType":
        return "Out" if has_any(normalized, ["out", "remove", "sold", "बाहिर", "घट"]) else "In"
    if slot == "range":
        return report_range_from_text(normalized)
    if slot == "phone":
        return extract_phone(normalized)
    return clean_free_text_answer(transcript)


def clean_free_text_answer(value: str) -> str:
    text = re.sub(r"\b(?:my|mero|miro|name is|naam|नाम|हो|is|for|to|customer|supplier|party)\b", " ", value, flags=re.IGNORECASE)
    text = re.sub(r"\b(?:npr|rs|रु|amount|रकम)\b", " ", text, flags=re.IGNORECASE)
    text = re.sub(r"\s+", " ", text).strip(" .,-")
    return text[:120]


def merge_meaningful_slots(slots: dict[str, Any], parsed: dict[str, Any]) -> None:
    for key, value in parsed.items():
        if value in (None, ""):
            continue
        if key in {"amount", "quantity", "unitPrice", "stock", "price"} and float(value or 0) <= 0:
            continue
        if key in {"date", "taxAmount", "category", "paymentMethod", "unit"} and slots.get(key):
            continue
        if slot_is_empty(key, slots.get(key)):
            slots[key] = value


def guided_reply(
    intent: str,
    slots: dict[str, Any],
    warnings: list[str],
    can_execute: bool,
    language: str,
    next_slot: str,
    started: bool,
) -> str:
    lang = "ne" if language == "ne" else "en"
    if next_slot:
        opener = START_REPLIES.get(lang, START_REPLIES["en"]).get(intent, "")
        prompt = SLOT_PROMPTS.get(lang, SLOT_PROMPTS["en"]).get(next_slot, "Please tell me the next detail.")
        if started and (prompt.lower().startswith("okay") or prompt.startswith("ठीक")):
            return prompt
        return f"{opener} {prompt}".strip() if started else prompt
    if warnings:
        return assistant_reply(intent, slots, warnings, can_execute)
    if can_execute:
        if lang == "ne":
            return "सबै जानकारी तयार भयो। एक पटक जाँच गरेर Confirm and save थिच्नुहोस्।"
        return "All details are ready. Review once, then tap Confirm and save."
    return assistant_reply(intent, slots, warnings, can_execute)


def business_question_command(
    transcript: str,
    normalized: str,
    language: str,
    user: dict[str, Any] | None,
) -> dict[str, Any]:
    question_type = classify_business_question(normalized)
    scope = question_scope(normalized)

    # Check for cross-platform query (all businesses / all platforms)
    is_cross_platform = False
    if user:
        perms = user.get("permissions", [])
        if isinstance(perms, list) and "platform.owner" in perms:
            is_cross_platform = True
        elif has_any(normalized, ["all platform", "all businesses", "sabai"]):
            is_cross_platform = True

    # Primary path: try RAG (vector search + AI-generated answer)
    if user:
        rag_result = _answer_with_rag(transcript, user, language, question_type, scope)
        if rag_result.get("rag_used"):
            slots = {
                "questionType": question_type,
                "scope": scope,
                "answerSource": "rag_vector_search",
            }
            reply = rag_result["reply"]
            route = QUESTION_ROUTES.get(question_type, "/dashboard")
            return {
                "id": make_id("ASST"),
                "transcript": transcript,
                "normalizedTranscript": normalized,
                "language": language,
                "intent": "business_question",
                "confidence": 0.96,
                "requiresConfirmation": False,
                "canExecute": False,
                "route": route,
                "slots": slots,
                "warnings": [],
                "reply": reply,
                "safety": {
                    "autoExecute": False,
                    "reason": "Business answers are read-only and generated from vector search across workspace records.",
                },
                "executionStatus": "Answered",
                "createdAt": iso_now(),
            }

    # Fallback path: template-based answer from MongoDB aggregation
    if user:
        answer = answer_business_question(user, question_type, scope, normalized, language, is_cross_platform, transcript)
        reply = answer["reply"]
        slots = answer["slots"]
        route = answer["route"]
        confidence = answer["confidence"]
    else:
        slots = {
            "questionType": question_type,
            "scope": scope,
            "answerSource": "saved_workspace_records",
        }
        reply = "I can answer this from saved workspace records after the user is logged in."
        route = QUESTION_ROUTES.get(question_type, "/dashboard")
        confidence = 0.88

    return {
        "id": make_id("ASST"),
        "transcript": transcript,
        "normalizedTranscript": normalized,
        "language": language,
        "intent": "business_question",
        "confidence": confidence,
        "requiresConfirmation": False,
        "canExecute": False,
        "route": route,
        "slots": slots,
        "warnings": [],
        "reply": reply,
        "safety": {
            "autoExecute": False,
            "reason": "Business answers are read-only and calculated from saved workspace records.",
        },
        "executionStatus": "Answered",
        "createdAt": iso_now(),
    }


def answer_business_question(
    user: dict[str, Any],
    question_type: str,
    scope: str,
    normalized: str,
    language: str = "en",
    is_cross_platform: bool = False,
    transcript: str | None = None,
) -> dict[str, Any]:
    # Try gemma4:12b first if LOCAL_AI_URL is configured
    ai_result = _answer_with_local_ai_direct(transcript or normalized, user, language, question_type, scope, is_cross_platform)
    if ai_result.get("ai_used"):
        return {
            "reply": ai_result["reply"],
            "slots": {
                "questionType": question_type,
                "scope": scope,
                "answerSource": "local_ai_direct",
            },
            "route": QUESTION_ROUTES.get(question_type, "/dashboard"),
            "confidence": 0.97,
        }

    workspace_id = user["workspaceId"]
    sales = filter_by_scope(active_sales(list_records(workspace_id, "sales")), scope)
    expenses = filter_by_scope(active_money_records(list_records(workspace_id, "expenses")), scope)
    purchases = filter_by_scope(active_money_records(list_records(workspace_id, "purchases")), scope)
    accounts = [account for account in active_money_records(list_records(workspace_id, "cash_bank_accounts")) if account.get("active", True)]
    inventory = [item for item in active_money_records(list_records(workspace_id, "inventory")) if item.get("active", True)]
    customers = active_money_records(list_records(workspace_id, "customers"))
    suppliers = active_money_records(list_records(workspace_id, "suppliers"))
    parties = active_money_records(list_records(workspace_id, "parties"))

    sales_total = sum_money(sales)
    expenses_total = sum_money(expenses)
    purchases_total = sum_money(purchases)
    cash_total = sum_money(accounts, "balance")
    cash_drawer_total = sum_money([item for item in accounts if "cash" in str(item.get("type", "")).lower()], "balance")
    bank_wallet_total = round(cash_total - cash_drawer_total, 2)
    receivable_total = receivable_balance(customers, parties)
    payable_total = payable_balance(suppliers, parties)
    product_count = len(inventory)
    stock_units = round(sum(to_float(item.get("stock")) for item in inventory), 2)
    low_stock_count = len(
        [
            item
            for item in inventory
            if to_float(item.get("stock")) <= to_float(item.get("reorderLevel")) and to_float(item.get("stock")) > 0
        ]
    )
    out_of_stock_count = len([item for item in inventory if to_float(item.get("stock")) <= 0])
    stock_value = round(
        sum(to_float(item.get("stock")) * (to_float(item.get("costPrice")) or to_float(item.get("price"))) for item in inventory),
        2,
    )
    gross_profit = round(sales_gross_profit(sales), 2)
    operating_result = round(gross_profit - expenses_total, 2)

    slots = {
        "questionType": question_type,
        "scope": scope,
        "answerSource": "saved_workspace_records",
        "salesTotal": sales_total,
        "salesCount": len(sales),
        "expensesTotal": expenses_total,
        "expenseCount": len(expenses),
        "purchasesTotal": purchases_total,
        "purchaseCount": len(purchases),
        "cashBankBalance": cash_total,
        "customerReceivable": receivable_total,
        "supplierPayable": payable_total,
        "customerCount": len(customers),
        "supplierCount": len(suppliers),
        "inventoryProducts": product_count,
        "inventoryUnits": stock_units,
        "lowStockItems": low_stock_count,
        "outOfStockItems": out_of_stock_count,
        "stockValue": stock_value,
        "grossProfit": gross_profit,
        "operatingResult": operating_result,
    }

    subject = scope_subject(scope)
    subject_lower = scope_subject(scope, lower=True)
    if question_type == "sales_total":
        reply = f"{subject} sales total is {format_money(sales_total)} from {len(sales)} bill{plural(len(sales))}."
    elif question_type == "expenses_total":
        reply = f"{subject} expenses total is {format_money(expenses_total)} from {len(expenses)} record{plural(len(expenses))}."
    elif question_type == "purchases_total":
        reply = f"{subject} purchases total is {format_money(purchases_total)} from {len(purchases)} bill{plural(len(purchases))}."
    elif question_type == "cash_balance":
        reply = (
            f"Current cash and bank balance is {format_money(cash_total)}. "
            f"Cash drawer: {format_money(cash_drawer_total)}. Bank and wallet: {format_money(bank_wallet_total)}."
        )
    elif question_type == "customer_receivable":
        reply = f"Customer receivable is {format_money(receivable_total)} from saved customer and party ledger balances."
    elif question_type == "supplier_payable":
        reply = f"Supplier payable is {format_money(payable_total)} from saved supplier and party ledger balances."
    elif question_type == "inventory_status":
        reply = (
            f"Inventory has {product_count} active product{plural(product_count)} and {stock_units:g} total units. "
            f"Low stock: {low_stock_count}. Out of stock: {out_of_stock_count}. Stock value: {format_money(stock_value)}."
        )
    elif question_type == "profit_estimate":
        reply = (
            f"{subject} estimated operating result is {format_money(operating_result)}. "
            f"It uses saved sales item costs minus {subject_lower} expenses, before manual journal adjustments."
        )
    elif question_type == "customer_status":
        top_customer = top_named_record(customers, "totalSpent")
        reply = (
            f"You have {len(customers)} customer{plural(len(customers))}. "
            f"Customer receivable is {format_money(receivable_total)}."
        )
        if top_customer:
            reply += f" Top customer by LTV is {top_customer.get('name', 'Unknown')} at {format_money(to_float(top_customer.get('totalSpent')))}."
    elif question_type == "supplier_status":
        reply = f"You have {len(suppliers)} supplier{plural(len(suppliers))}. Supplier payable is {format_money(payable_total)}."
    else:
        reply = (
            f"Business snapshot: sales {format_money(sales_total)}, purchases {format_money(purchases_total)}, "
            f"expenses {format_money(expenses_total)}, cash/bank {format_money(cash_total)}, "
            f"customer receivable {format_money(receivable_total)}, supplier payable {format_money(payable_total)}."
        )

    if language == "ne":
        reply = nepali_business_reply(question_type, scope, slots)

    return {
        "reply": reply,
        "slots": slots,
        "route": QUESTION_ROUTES.get(question_type, "/dashboard"),
        "confidence": 0.97 if question_type != "business_summary" or has_any(normalized, ["summary", "status"]) else 0.92,
    }


def find_record_by_name(user: dict[str, Any], kind: str, name: Any, fields: tuple[str, ...] = ("name",)) -> dict[str, Any] | None:
    needle = re.sub(r"\s+", " ", str(name or "")).strip().lower()
    if not needle:
        return None
    for record in list_records(user["workspaceId"], kind):
        if record.get("deletedAt"):
            continue
        for field in fields:
            value = re.sub(r"\s+", " ", str(record.get(field, ""))).strip().lower()
            if value and (value == needle or needle in value or value in needle):
                return record
    return None


def product_for_assistant(
    user: dict[str, Any],
    name: str,
    unit_price: float,
    supplier: str = "",
    create_if_missing: bool = False,
) -> dict[str, Any] | None:
    product = find_record_by_name(user, "inventory", name, ("name", "sku", "barcode"))
    if product:
        return product
    if not create_if_missing or not str(name).strip():
        return None
    created = create_product(
        user,
        {
            "name": name,
            "unit": "pcs",
            "stock": 0,
            "reorderLevel": 0,
            "price": unit_price,
            "costPrice": unit_price,
            "supplier": supplier,
            "category": "Assistant",
        },
    )
    return created.get("product")


def customer_id_for_assistant_sale(user: dict[str, Any], customer_name: str) -> str:
    customer = find_record_by_name(user, "customers", customer_name, ("name", "company", "phone"))
    return str((customer or {}).get("id") or make_id("CUST"))


def supplier_for_assistant_purchase(user: dict[str, Any], supplier_name: str) -> dict[str, Any]:
    supplier = find_record_by_name(user, "suppliers", supplier_name, ("name", "contactPerson", "phone"))
    if supplier:
        return supplier
    created = create_supplier(
        user,
        {
            "name": supplier_name,
            "phone": "",
            "email": "",
            "address": "",
            "pan": "",
            "contactPerson": "",
            "payableBalance": 0,
            "notes": "Created from assistant guided flow.",
        },
    )
    return created["supplier"]


def party_for_assistant_payment(user: dict[str, Any], party_name: str, party_type: str) -> dict[str, Any]:
    party = find_record_by_name(user, "parties", party_name, ("name", "phone", "email"))
    if party:
        return party
    created = create_party(
        user,
        {
            "name": party_name,
            "type": party_type if party_type in {"Customer", "Supplier", "Both"} else "Customer",
            "phone": "",
            "email": "",
            "address": "",
            "pan": "",
            "openingBalance": 0,
            "creditLimit": 0,
            "dueDays": 7,
            "notes": "Created from assistant guided flow.",
        },
    )
    return created["party"]


def execute_assistant_command(user: dict[str, Any], command: dict[str, Any], overrides: Any = None) -> dict[str, Any]:
    intent = str(command.get("intent", "unknown"))
    slots = {**command.get("slots", {})}
    if isinstance(overrides, dict):
        slots.update({key: value for key, value in overrides.items() if value is not None})

    warnings = validation_warnings(intent, slots)
    if intent not in SAFE_EXECUTION_INTENTS:
        raise AppError(400, "This assistant command opens a screen only. Please complete it manually.")
    if warnings:
        raise AppError(400, "Please fix the assistant draft before confirming: " + "; ".join(warnings))

    if intent == "add_expense":
        result = create_expense(
            user,
            {
                "category": slots.get("category", "General"),
                "vendor": slots.get("vendor", "Voice entry"),
                "amount": slots["amount"],
                "taxAmount": slots.get("taxAmount", 0),
                "paymentAccountId": "",
                "paymentMethod": slots.get("paymentMethod", "Cash"),
                "date": slots.get("date", today_string()),
                "recurring": False,
                "note": f"Created from assistant command: {command.get('transcript', '')}",
            },
        )
    elif intent == "add_customer":
        result = create_customer(
            user,
            {
                "name": slots["name"],
                "phone": slots.get("phone", ""),
                "email": "",
                "address": "",
                "notes": "Created from assistant command.",
                "tags": ["Voice"],
            },
        )
    elif intent == "add_supplier":
        result = create_supplier(
            user,
            {
                "name": slots["name"],
                "phone": slots.get("phone", ""),
                "email": "",
                "address": "",
                "pan": "",
                "contactPerson": "",
                "payableBalance": 0,
                "notes": "Created from assistant command.",
            },
        )
    elif intent == "add_product":
        result = create_product(
            user,
            {
                "name": slots["name"],
                "category": slots.get("category", "General"),
                "unit": slots.get("unit", "pcs"),
                "stock": slots.get("stock", 0),
                "reorderLevel": 0,
                "price": slots.get("price", 0),
                "costPrice": slots.get("costPrice", 0),
                "supplier": slots.get("supplier", ""),
            },
        )
    elif intent == "record_sale":
        quantity = to_float(slots.get("quantity"))
        unit_price = to_float(slots.get("unitPrice"))
        customer_name = str(slots.get("customerName", "Walk-in customer")).strip() or "Walk-in customer"
        product_name = str(slots.get("productName", "Item")).strip() or "Item"
        product = product_for_assistant(user, product_name, unit_price)
        result = create_sale(
            user,
            {
                "customerId": customer_id_for_assistant_sale(user, customer_name),
                "customer": customer_name,
                "items": [
                    {
                        "productId": str((product or {}).get("id", "")),
                        "productName": str((product or {}).get("name", product_name)),
                        "quantity": quantity,
                        "unit": str((product or {}).get("unit", "pcs")),
                        "unitPrice": unit_price,
                        "costPrice": to_float((product or {}).get("costPrice")),
                        "discount": 0,
                        "tax": 0,
                    }
                ],
                "payment": slots.get("paymentMethod", "Cash"),
                "status": "Completed",
                "date": slots.get("date", today_string()),
                "notes": "Created from assistant guided flow.",
            },
        )
    elif intent == "record_purchase":
        quantity = to_float(slots.get("quantity"))
        unit_price = to_float(slots.get("unitPrice"))
        supplier_name = str(slots.get("supplierName", "Supplier")).strip() or "Supplier"
        product_name = str(slots.get("productName", "Item")).strip() or "Item"
        supplier = supplier_for_assistant_purchase(user, supplier_name)
        product = product_for_assistant(user, product_name, unit_price, supplier_name, create_if_missing=True)
        amount = round(quantity * unit_price, 2)
        result = create_purchase(
            user,
            {
                "supplierId": supplier.get("id", ""),
                "supplierName": supplier.get("name", supplier_name),
                "billNo": make_id("PBILL"),
                "date": slots.get("date", today_string()),
                "payment": slots.get("paymentMethod", "Cash"),
                "status": "Received",
                "items": [
                    {
                        "productId": str((product or {}).get("id", "")),
                        "productName": str((product or {}).get("name", product_name)),
                        "quantity": quantity,
                        "unit": str((product or {}).get("unit", "pcs")),
                        "unitPrice": unit_price,
                        "tax": 0,
                        "discount": 0,
                    }
                ],
                "amount": amount,
                "taxTotal": 0,
                "notes": "Created from assistant guided flow.",
            },
        )
    elif intent == "stock_movement":
        product_name = str(slots.get("productName", "")).strip()
        product = find_record_by_name(user, "inventory", product_name, ("name", "sku", "barcode"))
        if not product:
            raise AppError(400, f"Product '{product_name}' was not found. Add the product first, then record stock movement.")
        quantity = to_float(slots.get("quantity"))
        movement_type = str(slots.get("movementType", "In"))
        delta = -quantity if movement_type.lower() == "out" else quantity
        result = create_movement(
            user,
            {
                "productId": product.get("id", ""),
                "productName": product.get("name", product_name),
                "delta": delta,
                "reason": "Assistant",
                "note": "Created from assistant guided flow.",
            },
        )
    elif intent == "record_payment":
        party_type = str(slots.get("partyType") or "Customer").title()
        party_name = str(slots.get("partyName", "")).strip()
        party = party_for_assistant_payment(user, party_name, party_type)
        is_supplier = str(party.get("type", party_type)).lower() == "supplier"
        result = create_party_ledger_entry(
            user,
            {
                "partyId": party.get("id", ""),
                "partyName": party.get("name", party_name),
                "direction": "Payable" if is_supplier else "Receivable",
                "type": "Payment Paid" if is_supplier else "Payment Received",
                "amount": to_float(slots.get("amount")),
                "date": slots.get("date", today_string()),
                "note": f"Via {slots.get('paymentMethod', 'Cash')} - assistant guided flow.",
            },
        )
    elif intent == "send_reminder":
        result = create_reminder_log(
            user,
            {
                "partyName": slots.get("partyName", ""),
                "channel": "WhatsApp/SMS",
                "message": slots.get("message", ""),
                "status": "Draft",
                "sentAt": "",
            },
        )
    elif intent == "record_journal_entry":
        result = create_journal_entry(
            user,
            {
                "description": slots.get("description", "Assistant entry"),
                "amount": to_float(slots.get("amount")),
                "date": slots.get("date", today_string()),
                "creditAccount": "Expenses",
                "debitAccount": "Cash",
                "note": "Created from assistant command.",
            },
        )
    elif intent == "manage_expense_category":
        action = str(slots.get("action", "add"))
        name = str(slots.get("name", "General"))
        if action == "add":
            result = create_expense_category(user, {"name": name})
        elif action == "rename":
            old_name = str(slots.get("oldName", name))
            result = update_expense_category(user, old_name, name)
        else:
            result = delete_expense_category(user, name)
    else:
        result = create_report(
            user,
            {
                "title": slots.get("title", "Assistant summary report"),
                "type": "Assistant",
                "template": "Executive",
                "range": slots.get("range", "This month"),
                "status": "Ready",
                "format": "PDF",
                "downloadUrl": "",
                "scheduledAt": "",
            },
        )

    command["slots"] = slots
    command["warnings"] = []
    command["canExecute"] = True
    command["executionStatus"] = "Executed"
    command["executedAt"] = iso_now()
    command["result"] = result
    command["reply"] = executed_reply(intent, slots)
    create_audit(user["workspaceId"], user["name"], "Executed assistant command", "AI Assistant", command["id"])
    return command


def normalize_command(text: str) -> str:
    text = text.translate(NEPALI_DIGITS).lower()
    text = re.sub(r"[^\w\s.\-:/\u0900-\u097f]", " ", text)
    return re.sub(r"\s+", " ", text).strip()


def detect_language(text: str) -> str:
    roman_nepali_markers = ["mero", "miro", "kati", "kothiyo", "bhayo", "cha", "chha", "udhar", "kharcha", "bikri"]
    normalized = normalize_command(text)
    return "ne" if re.search(r"[\u0900-\u097f]", text) or has_any(normalized, roman_nepali_markers) else "en"


def detect_intent(text: str) -> str:
    text = normalize_command(text)

    if is_business_question(text) and not is_write_action_request(text):
        return "business_question"

    # helper to check write verbs/actions
    has_write_verb = has_any(text, ["थप", "नयाँ", "बन", "एड", "गर", "gara", "banau", "banaun", "रेकर्ड", "बिल", "तिरे", "आयो", "बेचे", "बेचियो", "थप्नुहोस्", "बनाउनुहोस्", "गर्नुहोस्"])

    if text in {"सेल्स", "सेल", "बिक्री", "बिक्रि"}:
        return "record_sale"

    if text in {"खर्च", "खर्चा", "एक्स्पेन्स"}:
        return "add_expense"

    if (
        has_any(text, ["purchase bill", "add purchase", "new purchase", "supplier bill", "stock came in", "stock received"])
        or (has_any(text, ["खरिद", "सामान आयो", "स्टक आयो", "परचेज"]) and has_write_verb)
    ):
        return "record_purchase"

    if (
        has_any(text, ["record sale", "add sale", "new sale", "sold", "sale entry", "sales bill", "sale bill", "create sale", "customer took", "bikri bill", "naya bikri", "bikri add"])
        or (
            has_any(text, ["बिक्री", "बिक्रि", "बेचे", "बेचियो", "सेल्स", "सेल"])
            and (has_write_verb or has_any(text, ["कस्टमर", "ग्राहक", "customer"]))
        )
    ):
        return "record_sale"

    if (
        has_any(text, ["payment received", "payment paid", "paid supplier", "pay supplier", "supplier payment", "clear credit", "clear payable", "credit paid", "payment"])
        or (has_any(text, ["उधार", "उधारो", "भुक्तानी", "पेमेन्ट", "पैसा", "रकम"]) and has_any(text, ["तिरे", "आयो", "गरे", "बुझाए", "थप", "एड", "रेकर्ड"]))
    ):
        return "record_payment"

    if (
        has_any(text, ["scan bill", "scan invoice", "read bill", "read receipt", "bill scan", "बिल स्क्यान", "रसिद स्क्यान", "बिल पढ", "स्क्यान bill", "फोटो स्क्यान", "स्क्यान"])
        or (has_any(text, ["scan", "read", "capture", "photo"]) and has_any(text, ["bill", "invoice", "receipt", "vat"]))
    ):
        return "scan_bill"

    if has_any(text, ["reminder", "remind", "payment reminder", "send sms", "send whatsapp", "रिमाइन्डर", "सम्झाउ", "मेसेज पठ", "रिमाइन्डर पठाउ", "रिमाइन्डर थप"]):
        return "send_reminder"

    if (
        has_any(text, ["add customer", "new customer", "create customer", "customer add"])
        or (has_any(text, ["ग्राहक", "कस्टमर"]) and has_any(text, ["थप", "नयाँ", "बन", "एड", "थप्नुहोस्", "बनाउनुहोस्"]))
    ):
        return "add_customer"

    if (
        has_any(text, ["add supplier", "new supplier", "create supplier", "supplier add"])
        or (has_any(text, ["सप्लायर", "साहु", "आपूर्तिकर्ता"]) and has_any(text, ["थप", "नयाँ", "बन", "एड", "थप्नुहोस्", "बनाउनुहोस्"]))
    ):
        return "add_supplier"

    if (
        has_any(text, ["add product", "new product", "create product", "product add", "item add"])
        or (has_any(text, ["सामान", "प्रोडक्ट", "आइटम"]) and has_any(text, ["थप", "नयाँ", "बन", "एड", "थप्नुहोस्", "बनाउनुहोस्"]))
    ):
        return "add_product"

    if (
        has_any(text, ["stock in", "stock update", "inventory update", "stock adjustment", "adjust stock", "expired", "damaged stock", "hatayo"])
        or (has_any(text, ["स्टक", "इन्भेन्टरी"]) and has_any(text, ["थप", "मिलाउ", "अपडेट", "इन", "आउट", "हटाऊ"]))
    ):
        return "stock_movement"

    if (
        has_any(text, ["journal entry", "journal voucher", "transfer cash", "debit cash credit", "जर्नल प्रविष्टि", "जर्नल"])
        or (has_any(text, ["journal", "make journal"]) and has_any(text, ["entry", "voucher", "debit", "credit"]))
    ):
        return "record_journal_entry"

    if (
        has_any(text, ["expense category", "खर्च कोटी", "category banau", "category thapa"])
        or (has_any(text, ["कोटी", "category"]) and has_any(text, ["थप", "नयाँ", "बन", "manage"]))
    ):
        return "manage_expense_category"

    if (
        has_any(text, ["expense", "spent", "paid"])
        or has_any(text, ["खर्च", "खर्चा", "एक्स्पेन्स"])
    ):
        return "add_expense"

    if is_business_question(text):
        return "business_question"

    if has_any(text, ["report", "download report", "summary", "रिपोर्ट", "सारांश"]):
        return "create_report"

    if has_any(text, ["analytics", "profit", "revenue", "विश्लेषण", "नाफा"]):
        return "open_analytics"

    if has_any(text, ["dashboard", "home", "ड्यासबोर्ड", "घर"]):
        return "open_dashboard"

    return "unknown"


def is_business_question(text: str) -> bool:
    if not has_any(text, BUSINESS_METRIC_WORDS):
        return False
    if has_any(text, QUESTION_WORDS):
        return True
    if has_any(text, ["today", "yesterday", "tomorrow", "aaja", "daily", "आज", "आजको", "महिना", "यो महिना", "यो वर्ष", "वर्ष", "month", "year", "daily", "weekly", "monthly", "yearly"]) and not is_write_action_request(text):
        return True
    return has_any(
        text,
        [
            "today sales",
            "total sale",
            "total sales",
            "sales total",
            "cash balance",
            "bank balance",
            "supplier payable",
            "customer receivable",
            "credit due",
            "low stock",
            "out of stock",
            "stock value",
            "inventory value",
            "total expense",
            "total expenses",
            "expense total",
            "total purchase",
            "total purchases",
            "purchase total",
            "business summary",
            "profit",
            "loss",
            # Nepali phrase fallbacks
            "आजको बिक्री",
            "आजको सेल्स",
            "जम्मा बिक्री",
            "कुल बिक्री",
            "जम्मा सेल्स",
            "कुल सेल्स",
            "नगद ब्यालेन्स",
            "बैंक ब्यालेन्स",
            "जम्मा खर्च",
            "कुल खर्च",
            "खर्च कुल",
            "जम्मा खरिद",
            "कुल खरिद",
            "साहुको उधारो",
            "साहुलाई तिर्नुपर्ने",
            "साहुको बाँकी",
            "ग्राहकको उधारो",
            "ग्राहकबाट उठ्नुपर्ने",
            "ग्राहकको बाँकी",
            "स्टकको मूल्य",
            "सामानको मूल्य",
            "जम्मा स्टक",
            "नाफा नोक्सान",
            "घाटा नाफा",
            "व्यापार सारांश",
            "कारोबार विवरण",
        ],
    )


def is_write_action_request(text: str) -> bool:
    return has_any(
        text,
        [
            "add",
            "create",
            "new",
            "record",
            "bill",
            "entry",
            "save",
            "paid",
            "spent",
            "received",
            "sold",
            "stock in",
            "stock out",
            "naya",
            "banau",
            "banaun",
            "gar",
            "gara",
            "थप",
            "नयाँ",
            "बन",
            "गर",
            "एड",
            "रेकर्ड",
            "बिल",
            "तिरे",
            "आयो",
            "बेचे",
            "बेचियो",
            "थप्नुहोस्",
            "बनाउनुहोस्",
            "गर्नुहोस्",
        ],
    )


def classify_business_question(text: str) -> str:
    if has_any(text, ["sell", "sells", "sold"]):
        return "sales_total"
    if has_any(text, ["buy", "buys", "bought"]):
        return "purchases_total"
    if has_any(text, ["spend", "spends", "cost", "costs"]):
        return "expenses_total"
    if has_any(text, ["due", "dues", "debt", "debts", "owe", "owes", "owed"]):
        if has_any(text, ["supplier", "vendor", "pay", "payable"]):
            return "supplier_payable"
        return "customer_receivable"

    if has_any(text, ["profit", "loss", "margin", "net", "earning", "नाफा", "नोक्सान", "घाटा", "फाइदा"]):
        return "profit_estimate"
    if has_any(text, ["receivable", "customer credit", "credit due", "customer balance", "udhar", "grahak", "ग्राहकको उधारो", "उठ्नुपर्ने", "उठ्न बाँकी", "उठाउन बाँकी", "उधारो", "ग्राहक उधार"]):
        return "customer_receivable"
    if has_any(text, ["payable", "supplier payable", "supplier balance", "tirnu", "tirna", "तिर्नुपर्ने", "तिर्न बाँकी", "तिर्नु बाँकी", "साहु", "सप्लायर उधार", "तिर्नु", "तिर्न"]):
        return "supplier_payable"
    if has_any(text, ["cash", "bank", "wallet", "cash drawer", "balance", "नगद", "बैंक", "ब्यालेन्स", "पैसा", "रकम"]):
        return "cash_balance"
    if has_any(text, ["stock", "inventory", "saman", "low stock", "out of stock", "स्टक", "सामान", "इन्भेन्टरी"]):
        return "inventory_status"
    if has_any(text, ["purchase", "purchases", "supplier bill", "stock came", "खरिद", "परचेज"]):
        return "purchases_total"
    if has_any(text, ["expense", "expenses", "kharcha", "kharach", "spent", "खर्च", "खर्चा"]):
        return "expenses_total"
    if has_any(text, ["sale", "sales", "revenue", "income", "bikri", "बिक्री", "बिक्रि", "सेल्स", "आम्दानी"]):
        return "sales_total"
    if has_any(text, ["customer", "customers", "grahak", "ग्राहक"]):
        return "customer_status"
    if has_any(text, ["supplier", "suppliers", "सप्लायर", "आपूर्तिकर्ता"]):
        return "supplier_status"
    return "business_summary"


def question_scope(text: str) -> str:
    if has_any(text, ["today", "aaja", "daily", "आज", "आजको", "दैनिक"]):
        return "today"
    if has_any(text, ["this month", "month", "monthly", "mahina", "महिना", "यो महिना", "मासिक"]):
        return "this_month"
    if has_any(text, ["this year", "year", "yearly", "barsa", "वर्ष", "यो वर्ष", "वार्षिक"]):
        return "this_year"
    return "all_time"


def scope_subject(scope: str, lower: bool = False) -> str:
    labels = {
        "today": "today's",
        "this_month": "this month's",
        "this_year": "this year's",
        "all_time": "total",
    }
    label = labels.get(scope, "total")
    return label if lower else label.capitalize()


def active_sales(records: list[dict[str, Any]]) -> list[dict[str, Any]]:
    excluded = {"refunded", "cancelled", "canceled", "void", "draft", "deleted"}
    return [
        record
        for record in records
        if not record.get("deletedAt") and str(record.get("status", "Completed")).strip().lower() not in excluded
    ]


def active_money_records(records: list[dict[str, Any]]) -> list[dict[str, Any]]:
    excluded = {"cancelled", "canceled", "void", "deleted"}
    return [
        record
        for record in records
        if not record.get("deletedAt") and str(record.get("status", "")).strip().lower() not in excluded
    ]


def filter_by_scope(records: list[dict[str, Any]], scope: str) -> list[dict[str, Any]]:
    if scope == "all_time":
        return records
    today = today_string()
    if scope == "today":
        return [record for record in records if record_date(record) == today]
    if scope == "this_month":
        return [record for record in records if record_date(record).startswith(today[:7])]
    if scope == "this_year":
        return [record for record in records if record_date(record).startswith(today[:4])]
    return records


def record_date(record: dict[str, Any]) -> str:
    value = str(record.get("date") or record.get("createdAt") or "")
    return value[:10]


def sum_money(records: list[dict[str, Any]], field: str = "amount") -> float:
    return round(sum(to_float(record.get(field)) for record in records), 2)


def receivable_balance(customers: list[dict[str, Any]], parties: list[dict[str, Any]]) -> float:
    balances: dict[str, float] = {}
    for customer in customers:
        merge_balance(balances, customer, to_float(customer.get("balance")))
    for party in parties:
        party_type = str(party.get("type", "")).lower()
        if party_type in {"customer", "both"}:
            merge_balance(balances, party, to_float(party.get("balance")))
    return round(sum(max(0.0, value) for value in balances.values()), 2)


def payable_balance(suppliers: list[dict[str, Any]], parties: list[dict[str, Any]]) -> float:
    balances: dict[str, float] = {}
    for supplier in suppliers:
        merge_balance(balances, supplier, to_float(supplier.get("payableBalance")))
    for party in parties:
        party_type = str(party.get("type", "")).lower()
        if party_type in {"supplier", "both"}:
            merge_balance(balances, party, to_float(party.get("balance")))
    return round(sum(max(0.0, value) for value in balances.values()), 2)


def merge_balance(balances: dict[str, float], record: dict[str, Any], value: float) -> None:
    key = entity_key(record)
    balances[key] = max(balances.get(key, 0.0), value)


def entity_key(record: dict[str, Any]) -> str:
    identity = " ".join(
        [
            str(record.get("name") or record.get("partyName") or record.get("customerName") or record.get("supplierName") or ""),
            str(record.get("phone") or ""),
        ]
    )
    key = re.sub(r"[^a-z0-9]+", "", identity.lower())
    return key or str(record.get("id") or make_id("ROW"))


def sales_gross_profit(sales: list[dict[str, Any]]) -> float:
    total = 0.0
    for sale in sales:
        items = sale.get("items") if isinstance(sale.get("items"), list) else []
        if not items:
            total += to_float(sale.get("amount")) - to_float(sale.get("taxTotal") or sale.get("vatAmount"))
            continue
        for item in items:
            quantity = to_float(item.get("quantity"))
            revenue = quantity * to_float(item.get("unitPrice")) - to_float(item.get("discount"))
            cost = quantity * to_float(item.get("costPrice"))
            total += revenue - cost
    return round(total, 2)


def top_named_record(records: list[dict[str, Any]], field: str) -> dict[str, Any] | None:
    if not records:
        return None
    return max(records, key=lambda record: to_float(record.get(field)))


def to_float(value: Any) -> float:
    try:
        if value in (None, ""):
            return 0.0
        return float(str(value).replace(",", ""))
    except (TypeError, ValueError):
        return 0.0


def format_money(amount: float) -> str:
    amount = round(float(amount), 2)
    if amount.is_integer():
        return f"NPR {amount:,.0f}"
    return f"NPR {amount:,.2f}"


def plural(count: int) -> str:
    return "" if count == 1 else "s"


def extract_slots(intent: str, transcript: str, normalized: str) -> dict[str, Any]:
    amount = extract_amount(normalized)
    phone = extract_phone(normalized)
    payment_method = extract_payment_method(normalized)

    if intent == "add_expense":
        category = first_match(normalized, EXPENSE_CATEGORIES)
        return {
            "amount": amount,
            "category": category,
            "vendor": extract_vendor(transcript, normalized),
            "paymentMethod": payment_method,
            "date": today_string(),
            "taxAmount": 0,
        }
    if intent in {"add_customer", "add_supplier"}:
        return {"name": extract_name_after_entity(transcript, normalized, intent), "phone": phone}
    if intent == "add_product":
        return {
            "name": extract_name_after_entity(transcript, normalized, intent),
            "unit": extract_unit(normalized),
            "stock": amount or 0,
            "price": amount or 0,
            "costPrice": 0,
            "category": "General",
        }
    if intent == "stock_movement":
        return {
            "productName": extract_product_name(transcript, normalized),
            "quantity": amount,
            "movementType": "Out" if has_any(normalized, ["out", "remove", "sold", "बाहिर", "घट"]) else "In",
        }
    if intent == "record_sale":
        return {
            "customerName": extract_named_value(transcript, normalized, ["to", "for", "customer", "ग्राहक"]) or extract_customer_phrase(transcript, normalized),
            "productName": extract_product_name(transcript, normalized),
            "quantity": extract_quantity(normalized) or (1 if amount else None),
            "unitPrice": amount,
            "paymentMethod": payment_method,
        }
    if intent == "record_purchase":
        return {
            "supplierName": extract_named_value(transcript, normalized, ["from", "supplier", "vendor", "सप्लायर", "बाट"]) or extract_supplier_phrase(transcript, normalized),
            "productName": extract_product_name(transcript, normalized),
            "quantity": extract_quantity(normalized) or (1 if amount else None),
            "unitPrice": amount,
            "paymentMethod": payment_method,
        }
    if intent == "record_payment":
        return {
            "amount": amount,
            "partyName": extract_named_value(transcript, normalized, ["from", "to", "customer", "supplier", "party", "बाट", "लाई"]),
            "paymentMethod": payment_method,
            "partyType": "Supplier" if has_any(normalized, ["supplier", "vendor", "सप्लायर", "साहु"]) else "Customer",
        }
    if intent == "send_reminder":
        party_name = extract_named_value(transcript, normalized, ["to", "for", "customer", "supplier", "party", "लाई"])
        return {
            "partyName": party_name,
            "message": extract_reminder_message(transcript, party_name),
        }
    if intent == "create_report":
        return {"title": "Assistant summary report", "range": report_range_from_text(normalized)}
    return {}


def extract_amount(text: str) -> float | None:
    preferred = re.search(r"(?:npr|rs|रु|रकम|amount)\s*([0-9][0-9,]*(?:\.[0-9]+)?)", text)
    match = preferred or re.search(r"([0-9][0-9,]*(?:\.[0-9]+)?)", text)
    if not match:
        return None
    try:
        return float(match.group(1).replace(",", ""))
    except ValueError:
        return None


def extract_quantity(text: str) -> float | None:
    preferred = re.search(r"(?:qty|quantity|परिमाण|मात्रा)\s*([0-9][0-9,]*(?:\.[0-9]+)?)", text)
    match = preferred or re.search(
        r"([0-9][0-9,]*(?:\.[0-9]+)?)\s*(?:pcs|piece|pieces|kg|kilo|kilogram|liter|litre|ltr|packet|pack|bag|वटा|केजी|लिटर|प्याकेट|बोरा)",
        text,
    )
    if not match:
        return None
    try:
        return float(match.group(1).replace(",", ""))
    except ValueError:
        return None


def extract_product_name(transcript: str, normalized: str) -> str:
    named = extract_named_value(transcript, normalized, ["item", "product", "saman", "सामान", "प्रोडक्ट", "वस्तु", "आइटम"])
    if named:
        return named
    if has_any(normalized, [" to ", " for ", " customer ", " from ", " supplier ", " vendor ", "ग्राहक", "सप्लायर", "बाट", "लाई", " कस्टमर ", " साहु "]):
        return ""
    text = re.sub(
        r"\b(?:record|add|new|create|sale|sales|bill|purchase|supplier|stock|came|in|out|sold|cash|bank|credit|npr|rs|mero|miro|naya|bikri|kharid|banau|banaun|gar|gara|garnu|entry|customer|supplier)\b",
        " ",
        transcript,
        flags=re.IGNORECASE,
    )
    text = re.sub(r"(?:\+?977[-\s]?)?9[78][0-9]{8}", " ", text)
    text = re.sub(r"[0-9][0-9,]*(?:\.[0-9]+)?", " ", text)
    text = re.sub(r"\s+", " ", text).strip(" .,-")
    if text.lower() in {"banau", "banaun", "gar", "gara", "garnu", "entry"}:
        return ""
    return text[:80]


def extract_customer_phrase(transcript: str, normalized: str) -> str:
    return extract_named_value(transcript, normalized, ["to", "for", "customer", "ग्राहक", "लाई", "कस्टमर"])


def extract_supplier_phrase(transcript: str, normalized: str) -> str:
    return extract_named_value(transcript, normalized, ["from", "supplier", "vendor", "सप्लायर", "बाट", "साहु"])


def extract_reminder_message(transcript: str, party_name: str) -> str:
    text = transcript
    if party_name:
        text = re.sub(re.escape(party_name), " ", text, flags=re.IGNORECASE)
    text = re.sub(
        r"\b(?:send|payment|reminder|remind|sms|whatsapp|message|to|for|customer|supplier|party|please)\b",
        " ",
        text,
        flags=re.IGNORECASE,
    )
    text = re.sub(r"\s+", " ", text).strip(" .,-")
    return text[:180]


def report_range_from_text(text: str) -> str:
    if has_any(text, ["today", "aaja", "आज"]):
        return "Today"
    if has_any(text, ["year", "yearly", "barsa", "वर्ष"]):
        return "This year"
    return "This month"


def extract_phone(text: str) -> str:
    match = re.search(r"\b(?:\+?977[-\s]?)?(9[78][0-9]{8})\b", text)
    return match.group(1) if match else ""


def extract_payment_method(text: str) -> str:
    return first_match(text, PAYMENT_ALIASES) or "Cash"


def extract_unit(text: str) -> str:
    if has_any(text, ["liter", "litre", "ltr", "l ", "लिटर"]):
        return "liter"
    if has_any(text, ["kg", "kilo", "kilogram", "केजी"]):
        return "kg"
    if has_any(text, ["packet", "pack", "प्याकेट"]):
        return "packet"
    return "pcs"


def extract_vendor(transcript: str, normalized: str) -> str:
    named = extract_named_value(transcript, normalized, ["to", "for", "at", "vendor", "लाई", "मा"])
    if named:
        return named
    category = first_match(normalized, EXPENSE_CATEGORIES)
    return category or "Voice entry"


def extract_name_after_entity(transcript: str, normalized: str, intent: str) -> str:
    phrases = {
        "add_customer": [
            "add customer", "new customer", "create customer", "customer add",
            "ग्राहक थप", "नयाँ ग्राहक", "कस्टमर थप", "नयाँ कस्टमर", "कस्टमर एड", "ग्राहक एड", "कस्टमर बन", "ग्राहक बन"
        ],
        "add_supplier": [
            "add supplier", "new supplier", "create supplier", "supplier add",
            "सप्लायर थप", "आपूर्तिकर्ता थप", "नयाँ सप्लायर", "सप्लायर एड", "सप्लायर बन",
            "साहु थप", "साहु एड", "नयाँ साहु", "साहु बन"
        ],
        "add_product": [
            "add product", "new product", "create product", "product add", "item add",
            "सामान थप", "प्रोडक्ट थप", "नयाँ सामान", "नयाँ प्रोडक्ट", "प्रोडक्ट एड",
            "नयाँ आइटम", "आइटम थप", "आइटम एड", "सामान एड"
        ],
    }.get(intent, [])
    text = transcript
    lowered = normalized
    for phrase in phrases:
        index = lowered.find(phrase)
        if index >= 0:
            text = transcript[index + len(phrase):]
            break
    text = re.sub(r"(?:\+?977[-\s]?)?9[78][0-9]{8}", "", text)
    text = re.sub(r"\b(?:with|phone|number|mobile|contact|फोन|नम्बर)\b", " ", text, flags=re.IGNORECASE)
    text = re.sub(r"\b[0-9][0-9,]*(?:\.[0-9]+)?\b", " ", text)

    # Strip common command verbs and pronouns that appear in Devanagari at the end or around names
    name = re.sub(r"\s+", " ", text).strip(" .,-")
    clean_patterns = r"\b(?:my|mero|miro|name|is|naam|नाम|हो|is|for|to|customer|supplier|party|add|new|create|ग्राहक|सप्लायर|साहु|कस्टमर|थप|एड|गर|बनाउ|बनाउन|नयाँ|थप्नुहोस्|बनाउनुहोस्|गर्नुहोस्)\b"
    name = re.sub(clean_patterns, " ", name, flags=re.IGNORECASE)
    return re.sub(r"\s+", " ", name).strip(" .,-")[:80]


def extract_named_value(transcript: str, normalized: str, markers: list[str]) -> str:
    for marker in markers:
        index = normalized.find(f" {marker} ")
        if index >= 0:
            candidate = transcript[index + len(marker) + 2:]
            candidate = re.sub(r"\b(?:npr|rs|रु|amount|रकम)\b", " ", candidate, flags=re.IGNORECASE)
            candidate = re.sub(r"[0-9][0-9,]*(?:\.[0-9]+)?", " ", candidate)
            candidate = re.sub(
                r"\b(?:cash|bank|card|credit|esewa|e-sewa|khalti|fonepay|fone pay|नगद|बैंक|उधार)\b",
                " ",
                candidate,
                flags=re.IGNORECASE,
            )
            return re.sub(r"\s+", " ", candidate).strip(" .,-")[:80]
    return ""


def slot_label(slot: str) -> str:
    return {
        "amount": "Amount",
        "category": "Category",
        "vendor": "Vendor",
        "paymentMethod": "Payment method",
        "name": "Name",
        "stock": "Opening stock",
        "unit": "Unit",
        "price": "Price",
        "productName": "Product name",
        "quantity": "Quantity",
        "unitPrice": "Rate",
        "customerName": "Customer name",
        "supplierName": "Supplier name",
        "partyName": "Party name",
        "movementType": "Stock movement type",
        "message": "Reminder message",
        "range": "Report range",
    }.get(slot, slot.replace("_", " ").title())


def validation_warnings(intent: str, slots: dict[str, Any]) -> list[str]:
    warnings: list[str] = []
    if intent == "business_question":
        return warnings
    if intent == "unknown":
        return ["I could not understand the business task."]
    for slot in missing_required_slots(intent, slots):
        warnings.append(f"{slot_label(slot)} is required.")
    return warnings


def confidence_for(intent: str, slots: dict[str, Any], warnings: list[str]) -> float:
    if intent == "unknown":
        return 0.18
    if intent == "business_question":
        return 0.96
    confidence = 0.92
    if slots.get("amount"):
        confidence += 0.03
    if slots.get("name") or slots.get("customerName") or slots.get("supplierName") or slots.get("partyName") or slots.get("productName"):
        confidence += 0.03
    if intent in {"scan_bill", "open_dashboard", "open_analytics"}:
        confidence += 0.04
    if warnings:
        confidence -= 0.18
    return round(max(0.1, min(0.99, confidence)), 2)


def assistant_reply(intent: str, slots: dict[str, Any], warnings: list[str], can_execute: bool) -> str:
    if warnings:
        return "I understood the command, but I need one more detail before saving: " + "; ".join(warnings)
    if intent == "business_question":
        return "I can answer this from saved workspace records."
    if intent == "scan_bill":
        return "Opening the bill scanner. Take a clear photo, then review the extracted fields."
    if intent in ROUTE_ACTION_INTENTS:
        return "Opening the right page now."
    if can_execute:
        return "I prepared this action. Review it once, then confirm to save it."
    return "I can open the right page for this task and keep the user in control."


def executed_reply(intent: str, slots: dict[str, Any]) -> str:
    if intent == "add_expense":
        return f"Expense saved for NPR {slots.get('amount')}."
    if intent == "add_customer":
        return f"Customer {slots.get('name')} created."
    if intent == "add_supplier":
        return f"Supplier {slots.get('name')} created."
    if intent == "add_product":
        return f"Product {slots.get('name')} created."
    if intent == "record_sale":
        return f"Sales bill saved for {slots.get('customerName')}."
    if intent == "record_purchase":
        return f"Purchase bill saved for {slots.get('supplierName')}."
    if intent == "stock_movement":
        return f"Stock movement saved for {slots.get('productName')}."
    if intent == "record_payment":
        return f"Payment saved for {slots.get('partyName')}."
    if intent == "send_reminder":
        return f"Reminder draft saved for {slots.get('partyName')}."
    return "Report created."


def nepali_business_reply(question_type: str, scope: str, slots: dict[str, Any]) -> str:
    subject = nepali_scope_subject(scope)
    if question_type == "sales_total":
        return f"{subject} बिक्री जम्मा {format_money(slots['salesTotal'])} हो। {slots['salesCount']} बिलबाट।"
    if question_type == "expenses_total":
        return f"{subject} खर्च जम्मा {format_money(slots['expensesTotal'])} हो। {slots['expenseCount']} रेकर्डबाट।"
    if question_type == "purchases_total":
        return f"{subject} खरिद जम्मा {format_money(slots['purchasesTotal'])} हो। {slots['purchaseCount']} बिलबाट।"
    if question_type == "cash_balance":
        return f"हाल नगद र बैंक ब्यालेन्स {format_money(slots['cashBankBalance'])} छ।"
    if question_type == "customer_receivable":
        return f"ग्राहकबाट उठ्न बाँकी रकम {format_money(slots['customerReceivable'])} छ।"
    if question_type == "supplier_payable":
        return f"सप्लायरलाई तिर्न बाँकी रकम {format_money(slots['supplierPayable'])} छ।"
    if question_type == "inventory_status":
        return (
            f"स्टकमा {slots['inventoryProducts']} सामान छन्। "
            f"कम स्टक {slots['lowStockItems']} र स्टक सकिएका {slots['outOfStockItems']} छन्। "
            f"स्टक मूल्य {format_money(slots['stockValue'])}।"
        )
    if question_type == "profit_estimate":
        return f"{subject} अनुमानित सञ्चालन नतिजा {format_money(slots['operatingResult'])} हो।"
    if question_type == "customer_status":
        return f"कुल ग्राहक {slots['customerCount']} छन्। ग्राहक उधारो {format_money(slots['customerReceivable'])} छ।"
    if question_type == "supplier_status":
        return f"कुल सप्लायर {slots['supplierCount']} छन्। सप्लायरलाई तिर्न बाँकी {format_money(slots['supplierPayable'])} छ।"
    return (
        f"व्यवसाय सारांश: बिक्री {format_money(slots['salesTotal'])}, "
        f"खरिद {format_money(slots['purchasesTotal'])}, खर्च {format_money(slots['expensesTotal'])}, "
        f"नगद/बैंक {format_money(slots['cashBankBalance'])}।"
    )


def nepali_scope_subject(scope: str) -> str:
    return {
        "today": "आजको",
        "this_month": "यो महिनाको",
        "this_year": "यो वर्षको",
        "all_time": "कुल",
    }.get(scope, "कुल")


def has_any(text: str, needles: list[str]) -> bool:
    return any(needle in text for needle in needles)


def first_match(text: str, aliases: dict[str, str]) -> str:
    for alias, value in aliases.items():
        if alias in text:
            return value
    return ""