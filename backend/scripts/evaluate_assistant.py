"""
Evaluate Voice AI intent detection accuracy against the 5K+ labeled dataset.

Usage:
    python scripts/evaluate_assistant.py

Outputs:
    - console summary table (accuracy, precision, recall per intent)
    - JSON report to data/assistant_eval_report.json
    - CSV confusion matrix to data/assistant_confusion.csv
"""
from __future__ import annotations
import json, os, sys
from collections import defaultdict

DATASET_PATH = os.path.join(os.path.dirname(__file__), "..", "data", "assistant_dataset.json")
REPORT_PATH = os.path.join(os.path.dirname(__file__), "..", "data", "assistant_eval_report.json")
CONFUSION_PATH = os.path.join(os.path.dirname(__file__), "..", "data", "assistant_confusion.csv")

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

# ── Load dataset ────────────────────────────────────────────────────────────────

def load_dataset(path: str) -> list[dict]:
    with open(path, "r", encoding="utf-8") as f:
        data = json.load(f)
    return data["entries"]

# ── Simplified intent classifier (mirrors assistant_service.py logic) ──────────

# Intent keywords — expanded from the assistant_service.py detect_intent logic
INTENT_KEYWORDS: dict[str, list[str]] = {
    "record_sale": [
        "record sale", "sell", "bikri", "बिक्री", "sold", "bought", "kinyo",
        "किन्यो", "bech", "बेच", "bikri gara", "sale gare",
    ],
    "add_expense": [
        "add expense", "expense", "kharcha", "खर्च", "record expense",
        "paid", "tiriyo", "तिरियो", "bhuktani", "भुक्तानी", "tiryo",
    ],
    "add_customer": [
        "add customer", "new customer", "grahak", "ग्राहक", "register customer",
        "create customer", "naya grahak", "customer add",
    ],
    "add_supplier": [
        "add supplier", "new supplier", "supplier", "सप्लायर", "register supplier",
        "sapplier", "naya supplier",
    ],
    "add_product": [
        "add product", "new product", "product", "उत्पादन", "stock ma",
        "product add", "inventory add",
    ],
    "record_purchase": [
        "record purchase", "purchase", "bought from", "kharid", "खरिद",
        "kinya", "किनियो", "kiniyo", "received from", "supplier bill",
    ],
    "record_payment": [
        "record payment", "payment", "bhuktani aayo", "paid from",
        "collect", "received from", "payment aayo", "भुक्तानी",
        "tiryo", "तिर्यो",
    ],
    "stock_movement": [
        "stock in", "stock out", "remove from stock", "stock ma",
        "stock adjustment", "adjust stock", "expired", "hatayo",
        "stock bata hatau", "stock मा", "stock बाट",
    ],
    "send_reminder": [
        "send reminder", "remind", "reminder", "रिमाइन्डर", "reminder pathau",
        "reminder patha",
    ],
    "create_report": [
        "create report", "report", "रिपोर्ट", "report dekhau",
        "report banau", "generate report", "sales report", "expense report",
        "profit report",
    ],
    "scan_bill": [
        "scan bill", "scan receipt", "scan", "स्क्यान", "bill ko photo",
        "bill scan", "bill scanner", "photo scan", "scanner khol",
        "receipt ko photo", "bill ko tasbir",
    ],
    "navigate_to": [
        "open ", "go to ", "show ", "khol", "khola", "dekhau",
        "ड्यासबोर्ड", "सेल्स", "बिक्री", "स्टक", "इन्भेन्ट्री",
        "खर्च", "खरिद", "ग्राहक", "रिपोर्ट", "सेटिङ",
    ],
    "record_journal_entry": [
        "journal entry", "journal voucher", "transfer cash",
        "जर्नल प्रविष्टि", "make journal",
    ],
    "manage_expense_category": [
        "add expense category", "new category", "expense category",
        "खर्च कोटी", "category banau",
    ],
}

def detect_intent_rule(text: str) -> str:
    lower = text.lower().strip()
    scores: dict[str, int] = {}
    for intent, keywords in INTENT_KEYWORDS.items():
        score = 0
        for kw in keywords:
            if kw.lower() in lower:
                score += 1
        if score > 0:
            scores[intent] = score
    if not scores:
        return "unknown"
    # Prefer highest score; break ties by order of INTENT_KEYWORDS
    max_score = max(scores.values())
    candidates = [k for k, v in scores.items() if v == max_score]
    # Navigate_to is very broad — downweight if more specific intent matches too
    if "navigate_to" in candidates and len(candidates) > 1:
        candidates.remove("navigate_to")
    return candidates[0]

# ── Evaluation ──────────────────────────────────────────────────────────────────

def evaluate() -> dict:
    entries = load_dataset(DATASET_PATH)
    # Counts: {intent: {actual: {predicted: count}}}
    confusion: dict[str, dict[str, int]] = defaultdict(lambda: defaultdict(int))
    per_intent: dict[str, dict] = {}

    for entry in entries:
        actual = entry["intent"]
        text = entry["text"]
        predicted = detect_intent_rule(text)
        confusion[actual][predicted] += 1

    INTENTS = sorted(set(e["intent"] for e in entries))
    total_correct = 0
    for intent in INTENTS:
        tp = confusion[intent].get(intent, 0)
        fp = sum(confusion[other].get(intent, 0) for other in INTENTS if other != intent)
        fn = sum(confusion[intent].get(other, 0) for other in INTENTS if other != intent)
        support = tp + fn
        precision = tp / (tp + fp) if (tp + fp) else 0.0
        recall = tp / (tp + fn) if (tp + fn) else 0.0
        f1 = 2 * precision * recall / (precision + recall) if (precision + recall) else 0.0
        per_intent[intent] = {
            "support": support,
            "correct": tp,
            "false_positives": fp,
            "false_negatives": fn,
            "precision": round(precision, 4),
            "recall": round(recall, 4),
            "f1": round(f1, 4),
        }
        total_correct += tp

    accuracy = total_correct / len(entries) if entries else 0.0

    report = {
        "total_entries": len(entries),
        "accuracy": round(accuracy, 4),
        "per_intent": per_intent,
        "confusion": {k: dict(v) for k, v in confusion.items()},
    }

    # Console output
    print(f"\n{'='*70}")
    print(f"  Assistant Intent Detection Evaluation")
    print(f"  Dataset: {len(entries)} labeled commands")
    print(f"  Accuracy: {accuracy:.2%}")
    print(f"{'='*70}")
    print(f"{'Intent':<28} {'Support':>8} {'Correct':>8} {'Prec':>8} {'Recall':>8} {'F1':>8}")
    print("-" * 70)
    for intent, stats in sorted(per_intent.items()):
        print(
            f"{intent:<28} {stats['support']:>8} {stats['correct']:>8} "
            f"{stats['precision']:>7.1%} {stats['recall']:>7.1%} {stats['f1']:>7.1%}"
        )
    print("-" * 70)
    print(f"{'TOTAL':<28} {len(entries):>8} {total_correct:>8} {'':>8} {'':>8} {accuracy:>7.1%}")
    print()

    # Confusion matrix
    os.makedirs(os.path.dirname(CONFUSION_PATH), exist_ok=True)
    with open(CONFUSION_PATH, "w", encoding="utf-8") as f:
        f.write("actual\\predicted")
        for pred in INTENTS:
            f.write(f",{pred}")
        f.write("\n")
        for actual in INTENTS:
            f.write(actual)
            for pred in INTENTS:
                f.write(f",{confusion[actual].get(pred, 0)}")
            f.write("\n")

    with open(REPORT_PATH, "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2, ensure_ascii=False)

    print(f"Report saved to {REPORT_PATH}")
    print(f"Confusion matrix saved to {CONFUSION_PATH}")
    return report

if __name__ == "__main__":
    evaluate()
