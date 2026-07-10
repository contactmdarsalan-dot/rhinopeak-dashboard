"""
KaroBrain™ AI Pipeline Evaluation Command
==========================================
Evaluates the full AI pipeline (OCR + parsing + enhancements) against
labeled test cases and reports per-field accuracy, confidence calibration,
and overall pipeline health.

Usage:
    python manage.py evaluate_ai_pipeline
    python manage.py evaluate_ai_pipeline --category=ocr
    python manage.py evaluate_ai_pipeline --category=parsing
    python manage.py evaluate_ai_pipeline --full
"""

from __future__ import annotations

import json
import os
import sys
from collections import defaultdict
from datetime import datetime
from pathlib import Path
from typing import Any

from django.core.management.base import BaseCommand


# ── Test Cases ──────────────────────────────────────────────────────────────

SAMPLE_BILLS: list[dict[str, Any]] = [
    {
        "id": "bill_001",
        "category": "parsing",
        "language": "en",
        "raw": """Kiran Kirana Store
New Baneshwor, Kathmandu
Tel: 01-4567890
PAN: 123456789

Bill No: INV-2026-001
Date: 2026-06-15

Item             Qty   Rate    Amount
Rice 5kg          1    750.00   750.00
Cooking Oil 2L    2    320.00   640.00
Sugar 1kg         3     95.00   285.00
Tea 100g          1    180.00   180.00

Subtotal:                 1,855.00
Discount:                   50.00
VAT (13%):                  234.65
------------------------------
Total:                    2,039.65

Payment: Cash
Thank you!""",
        "expected": {
            "vendorName": "Kiran Kirana Store",
            "billNumber": "INV-2026-001",
            "billDate": "2026-06-15",
            "paymentMethod": "Cash",
            "subtotal": 1855.00,
            "discountAmount": 50.00,
            "vatAmount": 234.65,
            "totalAmount": 2039.65,
            "currency": "NPR",
            "category": "Scanned Bills",
            "items": [
                {"name": "Rice 5kg", "quantity": 1, "unitPrice": 750.00, "lineTotal": 750.00},
                {"name": "Cooking Oil 2L", "quantity": 2, "unitPrice": 320.00, "lineTotal": 640.00},
                {"name": "Sugar 1kg", "quantity": 3, "unitPrice": 95.00, "lineTotal": 285.00},
                {"name": "Tea 100g", "quantity": 1, "unitPrice": 180.00, "lineTotal": 180.00},
            ],
        },
        "tolerance": {"subtotal": 5, "totalAmount": 5, "vatAmount": 5},
    },
    {
        "id": "bill_002",
        "category": "parsing",
        "language": "ne",
        "raw": """श्री हनुमान किराना पसल
चाबहिल, काठमाडौं
फोन: ०१-४८४८८४८

बिल नं: बिल-२०८२-००१
मिति: २०८२/३/१५

वस्तु          परिमाण दर     जम्मा
चामल ५केजी      १    ५००   ५००
दाल १केजी       २    २२०   ४४०
तेल २लिटर       १    ३५०   ३५०
नुन १केजी        १     ५०    ५०

जम्मा रकम:            १,३४०.००
छुट:                    ४०.००
भ्याट (१३%):           १६९.००
-------------------------
कुल जम्मा:            १,४६९.००

भुक्तानी: नगद
धन्यवाद!""",
        "expected": {
            "vendorName": "श्री हनुमान किराना पसल",
            "billNumber": "बिल-२०८२-००१",
            "billDate": "2025-06-28",
            "paymentMethod": "Cash",
            "subtotal": 1340.00,
            "discountAmount": 40.00,
            "vatAmount": 169.00,
            "totalAmount": 1469.00,
            "currency": "NPR",
            "items": [
                {"name": "चामल ५केजी", "quantity": 1, "unitPrice": 500, "lineTotal": 500},
                {"name": "दाल १केजी", "quantity": 2, "unitPrice": 220, "lineTotal": 440},
                {"name": "तेल २लिटर", "quantity": 1, "unitPrice": 350, "lineTotal": 350},
                {"name": "नुन १केजी", "quantity": 1, "unitPrice": 50, "lineTotal": 50},
            ],
        },
        "tolerance": {"subtotal": 5, "totalAmount": 5, "vatAmount": 5},
    },
    {
        "id": "bill_003",
        "category": "parsing",
        "language": "en",
        "raw": """GOLDEN JEWELLERS
New Road, Kathmandu
Phone: 01-4223456

Bill No: GJ-2082-045
Date: 2082/06/15

Description          Weight    Rate        Amount
Mangalsutra          3.460    65000.00    224,900.00
Gold Ring            2.150    65000.00    139,750.00
Silver Bracelet      8.500    1500.00     12,750.00

Gold Subtotal:                364,650.00
Making Charge:                12,500.00
VAT (13%):                     47,404.50
--------------------------------------
Grand Total:                  424,554.50

Advance Paid (पेस्की):       100,000.00
Balance Due:                  324,554.50""",
        "expected": {
            "vendorName": "GOLDEN JEWELLERS",
            "billNumber": "GJ-2082-045",
            "billDate": "2025-09-28",
            "paymentMethod": "Cash",
            "subtotal": 377150.00,
            "vatAmount": 47404.50,
            "totalAmount": 424554.50,
            "currency": "NPR",
            "items": [
                {"name": "Mangalsutra", "quantity": 3.460, "unit": "tola", "unitPrice": 65000, "lineTotal": 224900.00},
                {"name": "Gold Ring", "quantity": 2.150, "unit": "tola", "unitPrice": 65000, "lineTotal": 139750.00},
                {"name": "Silver Bracelet", "quantity": 8.500, "unit": "tola", "unitPrice": 1500, "lineTotal": 12750.00},
            ],
        },
        "tolerance": {"subtotal": 500, "totalAmount": 500, "vatAmount": 500},
    },
    {
        "id": "bill_004",
        "category": "parsing",
        "language": "en",
        "raw": """TECH MART POKHARA
Lakeside, Pokhara
Tel: 061-465789

Invoice: TM-2026-889
Date: 22-Jun-2026

Item              Qty   Price   Total
Wireless Mouse     2   1200    2400
USB Cable 3m       3    350    1050
Keyboard           1   2500    2500
Monitor Stand      1   1800    1800

Subtotal:                 7,750.00
Discount:                  500.00
VAT 13%:                    942.50
==============================
Total Due:                8,192.50

Payment: Khalti
""",
        "expected": {
            "vendorName": "TECH MART POKHARA",
            "billNumber": "TM-2026-889",
            "billDate": "2026-06-22",
            "paymentMethod": "Khalti",
            "subtotal": 7750.00,
            "discountAmount": 500.00,
            "vatAmount": 942.50,
            "totalAmount": 8192.50,
            "currency": "NPR",
            "items": [
                {"name": "Wireless Mouse", "quantity": 2, "unitPrice": 1200, "lineTotal": 2400},
                {"name": "USB Cable 3m", "quantity": 3, "unitPrice": 350, "lineTotal": 1050},
                {"name": "Keyboard", "quantity": 1, "unitPrice": 2500, "lineTotal": 2500},
                {"name": "Monitor Stand", "quantity": 1, "unitPrice": 1800, "lineTotal": 1800},
            ],
        },
        "tolerance": {"subtotal": 5, "totalAmount": 5, "vatAmount": 5},
    },
    {
        "id": "bill_005",
        "category": "parsing",
        "language": "mixed",
        "raw": """नेपाल इलेक्ट्रोनिक्स
Putalisadak, Kathmandu
VAT: 601234567

Bill No: NE-2026-1122
मिति: 2083/01/15

Item                Qty   Rate    Amount
LED Bulb 12W          5    350    1,750
Extension Cord 5m     2    650    1,300
Fan Regulator         3    450    1,350
Switch Board         10    120    1,200

जम्मा रकम:                   5,600.00
छुट:                           300.00
भ्याट (13%):                    689.00
---------------------------------
कुल जम्मा:                   5,989.00

Payment: Card
""",
        "expected": {
            "vendorName": "नेपाल इलेक्ट्रोनिक्स",
            "billNumber": "NE-2026-1122",
            "billDate": "2026-04-14",
            "paymentMethod": "Card",
            "subtotal": 5600.00,
            "discountAmount": 300.00,
            "vatAmount": 689.00,
            "totalAmount": 5989.00,
            "currency": "NPR",
            "items": [
                {"name": "LED Bulb 12W", "quantity": 5, "unitPrice": 350, "lineTotal": 1750},
                {"name": "Extension Cord 5m", "quantity": 2, "unitPrice": 650, "lineTotal": 1300},
                {"name": "Fan Regulator", "quantity": 3, "unitPrice": 450, "lineTotal": 1350},
                {"name": "Switch Board", "quantity": 10, "unitPrice": 120, "lineTotal": 1200},
            ],
        },
        "tolerance": {"subtotal": 5, "totalAmount": 5, "vatAmount": 5},
    },
]


class Command(BaseCommand):
    help = "Evaluate KaroBrain AI pipeline accuracy against labeled test cases"

    def add_arguments(self, parser):
        parser.add_argument("--category", type=str, default="all",
                            choices=["all", "ocr", "parsing", "enhancement"],
                            help="Which pipeline stage to evaluate")
        parser.add_argument("--full", action="store_true",
                            help="Run full evaluation with all stages")
        parser.add_argument("--verbose", action="store_true",
                            help="Show detailed per-field results")

    def handle(self, *args, **options):
        category = options.get("category", "all")
        verbose = options.get("verbose", False)
        full = options.get("full", False)

        if full:
            category = "all"

        results = {
            "evaluatedAt": datetime.now().isoformat(),
            "pipeline": "KaroBrain AI Pipeline v2.0",
            "summary": {},
            "tests": [],
        }

        total_tests = 0
        total_passed = 0
        per_category = defaultdict(lambda: {"passed": 0, "total": 0, "field_accuracies": defaultdict(list)})

        for bill in SAMPLE_BILLS:
            if category != "all" and bill["category"] != category:
                continue

            self.stdout.write(f"\n{'='*60}")
            self.stdout.write(f"Test {bill['id']} ({bill['language']})")
            self.stdout.write(f"{'='*60}")

            test_result = self._run_single_test(bill, verbose)
            results["tests"].append(test_result)

            cat = bill["category"]
            per_category[cat]["total"] += 1
            if test_result["passed"]:
                total_passed += 1
                per_category[cat]["passed"] += 1

            for field, acc in test_result.get("fieldAccuracies", {}).items():
                per_category[cat]["field_accuracies"][field].append(acc)

            total_tests += 1

        # Summary
        self.stdout.write(f"\n{'='*60}")
        self.stdout.write(f"RESULTS SUMMARY")
        self.stdout.write(f"{'='*60}")
        self.stdout.write(f"Total Tests:    {total_tests}")
        self.stdout.write(f"Passed:         {total_passed}")
        self.stdout.write(f"Failed:         {total_tests - total_passed}")
        if total_tests > 0:
            self.stdout.write(f"Pass Rate:      {total_passed/total_tests*100:.1f}%")
        self.stdout.write("")

        avg_confidences = []
        for test in results["tests"]:
            conf = test.get("confidence", 0)
            if conf > 0:
                avg_confidences.append(conf)
        if avg_confidences:
            self.stdout.write(f"Avg Confidence: {sum(avg_confidences)/len(avg_confidences)*100:.1f}%")

        self.stdout.write("")
        for cat, data in sorted(per_category.items()):
            rate = data["passed"] / data["total"] * 100 if data["total"] > 0 else 0
            self.stdout.write(f"  {cat.upper()}: {data['passed']}/{data['total']} passed ({rate:.1f}%)")
            if verbose and data["field_accuracies"]:
                for field, accs in sorted(data["field_accuracies"].items()):
                    avg_field = sum(accs) / len(accs) * 100
                    self.stdout.write(f"    {field}: {avg_field:.1f}% avg accuracy")

        if verbose:
            self.stdout.write(f"\nFull results JSON saved for analysis.")
            results_path = Path("ai_evaluation_results.json")
            with open(results_path, "w") as f:
                json.dump(results, f, indent=2, default=str)
            self.stdout.write(f"Results written to {results_path}")

        results["summary"] = {
            "total": total_tests,
            "passed": total_passed,
            "failed": total_tests - total_passed,
            "passRate": round(total_passed / total_tests * 100, 1) if total_tests > 0 else 0,
            "avgConfidence": round(sum(avg_confidences) / len(avg_confidences) * 100, 1) if avg_confidences else 0,
        }

        return results

    def _run_single_test(self, bill: dict, verbose: bool) -> dict:
        from apps.rhinokhata.services.gpt_model import structure_ocr_text

        raw_text = bill["raw"]
        expected = bill["expected"]
        tolerance = bill.get("tolerance", {})

        result = structure_ocr_text(raw_text)

        passed = True
        field_accuracies = {}
        field_details = {}
        tested_fields = []

        for field, expected_val in expected.items():
            if field == "items":
                continue
            if field in ("currency", "category"):
                continue
            actual_val = result.get(field)
            if isinstance(expected_val, (int, float)):
                tol = tolerance.get(field, 0)
                diff = abs(float(actual_val or 0) - float(expected_val))
                is_match = diff <= tol
                accuracy = max(0, 1.0 - (diff / max(abs(expected_val), 1)))
            else:
                actual_str = str(actual_val or "").strip().lower()
                expected_str = str(expected_val).strip().lower()
                is_match = actual_str == expected_str
                accuracy = 1.0 if is_match else 0.0
                if not is_match:
                    pass  # might want fuzzy matching here

            field_accuracies[field] = accuracy
            tested_fields.append(field)

            if not is_match:
                passed = False
                if verbose:
                    self.stdout.write(f"  ✗ {field}: expected='{expected_val}', got='{actual_val}' (acc={accuracy:.2f})")
            elif verbose:
                self.stdout.write(f"  ✓ {field}: '{expected_val}' (acc={accuracy:.2f})")

        # Item matching
        expected_items = expected.get("items", [])
        actual_items = result.get("items", [])
        item_accuracy = self._evaluate_items(expected_items, actual_items, verbose)
        field_accuracies["items"] = item_accuracy
        tested_fields.append("items")
        if item_accuracy < 0.50:
            passed = False

        # Math validation
        math_valid = result.get("mathValid", False)

        # Confidence
        confidence = result.get("confidence", 0.0)

        if verbose:
            self.stdout.write(f"  {'✓' if passed else '✗'} Overall: passed={passed}, confidence={confidence:.2f}, mathValid={math_valid}")

        return {
            "testId": bill["id"],
            "language": bill["language"],
            "passed": passed,
            "confidence": confidence,
            "mathValid": math_valid,
            "fieldAccuracies": field_accuracies,
            "fieldsTested": tested_fields,
            "result": result,
        }

    def _evaluate_items(self, expected: list, actual: list, verbose: bool) -> float:
        if not expected and not actual:
            return 1.0
        if not expected or not actual:
            if verbose:
                self.stdout.write(f"  ✗ items: expected {len(expected)}, got {len(actual)}")
            return 0.0

        accuracies = []
        for exp_item in expected:
            exp_name = str(exp_item.get("name", "")).strip().lower()
            best_acc = 0.0
            for act_item in actual:
                act_name = str(act_item.get("name", "")).strip().lower()
                name_acc = 1.0 if exp_name == act_name else (0.8 if exp_name in act_name or act_name in exp_name else 0.0)
                qty_acc = 1.0 if abs(float(exp_item.get("quantity", 1)) - float(act_item.get("quantity", 1))) < 0.1 else 0.0
                total_acc = 1.0 if abs(float(exp_item.get("lineTotal", 0)) - float(act_item.get("lineTotal", 0))) < 5 else 0.0
                combined = name_acc * 0.5 + qty_acc * 0.25 + total_acc * 0.25
                if combined > best_acc:
                    best_acc = combined
            accuracies.append(best_acc)
            if verbose and best_acc < 0.50:
                self.stdout.write(f"  ✗ item '{exp_item.get('name')}': best match acc={best_acc:.2f}")

        return sum(accuracies) / len(accuracies) if accuracies else 0.0
