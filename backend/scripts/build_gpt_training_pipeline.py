"""
Build GPT / LLM fine-tuning dataset from the 5K+ labeled assistant commands.

Outputs:
  data/gpt_training_openai.jsonl   — OpenAI chat format
  data/gpt_training_ollama.jsonl   — Ollama-compatible JSONL
  data/gpt_training_stats.json     — Dataset statistics

Usage:
    python scripts/build_gpt_training_pipeline.py
"""
from __future__ import annotations
import json, os, random

DATASET_PATH = os.path.join(os.path.dirname(__file__), "..", "data", "assistant_dataset.json")
OUTPUT_OPENAI = os.path.join(os.path.dirname(__file__), "..", "data", "gpt_training_openai.jsonl")
OUTPUT_OLLAMA = os.path.join(os.path.dirname(__file__), "..", "data", "gpt_training_ollama.jsonl")
OUTPUT_STATS = os.path.join(os.path.dirname(__file__), "..", "data", "gpt_training_stats.json")

SYSTEM_PROMPT = """You are RhinoKhata AI — a business assistant for small shops, kirana stores, and merchants in Nepal.
Your job is to parse the user's natural language command and return a structured intent and slots in JSON.

Supported intents:

- record_sale: Record a customer purchasing items. Slots: customerName, productName, quantity, unit, unitPrice, paymentMethod
- add_expense: Record a business expense. Slots: amount, category, vendor, paymentMethod
- add_customer: Add a new customer. Slots: name, phone
- add_supplier: Add a new supplier. Slots: name, phone
- add_product: Add a new product to inventory. Slots: name, stock, unit, price
- stock_movement: Record stock in or out. Slots: productName, quantity, movementType (In/Out)
- record_purchase: Record a purchase from a supplier. Slots: supplierName, productName, quantity, unit, unitPrice, paymentMethod
- record_payment: Record a payment to/from a party. Slots: partyName, amount, paymentMethod, partyType
- send_reminder: Send a payment reminder. Slots: partyName, message
- create_report: Generate a business report. Slots: range (today/week/month/year/custom)
- scan_bill: Open the bill scanner to take a photo. Slots: source (camera/gallery)
- record_journal_entry: Record an accounting journal entry. Slots: description, amount
- manage_expense_category: Add or rename an expense category. Slots: name, action (add/rename/delete)
- navigate_to: Navigate to a specific page in the app. Slots: page
- business_question: Answer a business question (read-only, no execution). Slots: type
- unknown: Cannot understand the command.

Always respond with valid JSON only, no other text. Format:
{"intent": "...", "slots": {...}}
"""

INTENT_DESCRIPTIONS: dict[str, str] = {
    "record_sale": "The user wants to sell items to a customer. Extract the customer name, product, quantity, unit, price, and payment method.",
    "add_expense": "The user wants to record an expense. Extract the amount, category, vendor, and payment method.",
    "add_customer": "The user wants to add a new customer. Extract the name and phone number.",
    "add_supplier": "The user wants to add a new supplier. Extract the name and phone number.",
    "add_product": "The user wants to add a new product to inventory. Extract the name, stock quantity, unit, and price.",
    "stock_movement": "The user wants to record a stock movement in or out. Extract the product name, quantity, and movement type.",
    "record_purchase": "The user wants to record a purchase from a supplier. Extract the supplier name, product, quantity, unit, price, and payment method.",
    "record_payment": "The user wants to record a payment transaction. Extract the party name, amount, payment method, and party type.",
    "send_reminder": "The user wants to send a payment reminder to a customer or supplier. Extract the party name and message.",
    "create_report": "The user wants to generate a business report. Extract the time period.",
    "scan_bill": "The user wants to scan a bill or receipt. Set source to camera or gallery.",
    "navigate_to": "The user wants to navigate to a specific page. Extract the page name.",
    "business_question": "The user is asking a business question. Answer with available data.",
    "unknown": "The user's command cannot be understood. Set unknown intent.",
    "record_journal_entry": "The user wants to record an accounting journal entry. Extract description and amount.",
    "manage_expense_category": "The user wants to manage expense categories. Extract the category name and action.",
}


def build_conversation(entry: dict) -> dict:
    """Build an OpenAI-format training conversation."""
    intent = entry["intent"]
    text = entry["text"]
    slots = entry.get("slots", {})

    # Build the user message
    lang_hint = ""
    if entry.get("language") == "ne":
        lang_hint = " (Nepali)"
    elif entry.get("language") == "ne-latn":
        lang_hint = " (romanized Nepali)"

    user_msg = text
    if entry.get("category") in ("code_switch",):
        lang_hint = " (mixed English-Nepali)"

    # Build the assistant response
    instruction = INTENT_DESCRIPTIONS.get(intent, f"The user wants to {intent.replace('_', ' ')}.")

    # With slots
    response = json.dumps({"intent": intent, "slots": slots}, ensure_ascii=False)

    return {
        "messages": [
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": user_msg},
            {"role": "assistant", "content": response},
        ]
    }


def build_ollama_entry(entry: dict) -> dict:
    """Build Ollama-compatible format."""
    conv = build_conversation(entry)
    return {
        "system": conv["messages"][0]["content"],
        "user": conv["messages"][1]["content"],
        "assistant": conv["messages"][2]["content"],
    }


def main():
    with open(DATASET_PATH, "r", encoding="utf-8") as f:
        data = json.load(f)

    entries = data["entries"]
    random.shuffle(entries)

    openai_examples = []
    ollama_examples = []
    intent_counts: dict[str, int] = {}
    lang_counts: dict[str, int] = {}

    for entry in entries:
        openai_examples.append(build_conversation(entry))
        ollama_examples.append(build_ollama_entry(entry))

        intent = entry["intent"]
        intent_counts[intent] = intent_counts.get(intent, 0) + 1
        lang = entry.get("language", "en")
        lang_counts[lang] = lang_counts.get(lang, 0) + 1

    # Split into train/validation (90/10)
    split = int(len(openai_examples) * 0.9)

    def write_jsonl(path: str, examples: list[dict]) -> None:
        with open(path, "w", encoding="utf-8") as f:
            for ex in examples:
                f.write(json.dumps(ex, ensure_ascii=False) + "\n")

    write_jsonl(OUTPUT_OPENAI.replace(".jsonl", "_train.jsonl"), openai_examples[:split])
    write_jsonl(OUTPUT_OPENAI.replace(".jsonl", "_valid.jsonl"), openai_examples[split:])
    write_jsonl(OUTPUT_OLLAMA.replace(".jsonl", "_train.jsonl"), ollama_examples[:split])
    write_jsonl(OUTPUT_OLLAMA.replace(".jsonl", "_valid.jsonl"), ollama_examples[split:])

    stats = {
        "total_examples": len(entries),
        "train_examples": split,
        "validation_examples": len(entries) - split,
        "intent_distribution": intent_counts,
        "lang_distribution": lang_counts,
        "files": {
            "openai_train": OUTPUT_OPENAI.replace(".jsonl", "_train.jsonl"),
            "openai_valid": OUTPUT_OPENAI.replace(".jsonl", "_valid.jsonl"),
            "ollama_train": OUTPUT_OLLAMA.replace(".jsonl", "_train.jsonl"),
            "ollama_valid": OUTPUT_OLLAMA.replace(".jsonl", "_valid.jsonl"),
        },
    }

    with open(OUTPUT_STATS, "w", encoding="utf-8") as f:
        json.dump(stats, f, indent=2, ensure_ascii=False)

    print(f"GPT Training Pipeline Complete")
    print(f"  Total: {stats['total_examples']} examples")
    print(f"  Train: {stats['train_examples']}")
    print(f"  Valid: {stats['validation_examples']}")
    print(f"  Languages: {lang_counts}")
    print(f"  Intents: {len(intent_counts)}")
    print(f"\nFiles written:")
    for name, path in stats["files"].items():
        size_kb = os.path.getsize(path) / 1024 if os.path.exists(path) else 0
        print(f"  {name}: {path} ({size_kb:.0f} KB)")
    print(f"  stats: {OUTPUT_STATS}")


if __name__ == "__main__":
    main()
