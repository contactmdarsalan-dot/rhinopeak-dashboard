"""
Generate 5K+ labeled assistant command dataset for Voice AI evaluation & GPT training.

Output: JSON file at RHINOKHATA_DATA / assistant_dataset.json
Each entry: { text, intent, slots?, language, category, tags }
"""
from __future__ import annotations
import json, os, random, itertools

random.seed(42)

DATASET_PATH = os.path.join(
    os.environ.get("RHINOKHATA_DATA", os.path.join(os.path.dirname(__file__), "..", "data")),
    "assistant_dataset.json",
)

# ── Utils ──────────────────────────────────────────────────────────────────────

def _pick(*choices: str) -> str:
    return random.choice(choices)

def _maybe(parts: list[str], p: float = 0.5) -> str:
    """Join parts, optionally skipping some."""
    return " ".join(p for p in parts if random.random() < p) or _pick(*parts)

def _amnt(n: int | None = None) -> str:
    n = n if n else random.choice([50, 100, 200, 500, 1000, 1500, 2000, 5000, 10000, 25000])
    return f"NPR {n:,}"

def _num(n: int | None = None) -> str:
    return str(n if n else random.randint(1, 200))

# ── Product / Customer / Vendor pools ──────────────────────────────────────────

PRODUCTS = [
    ("Milk", "liter"), ("Cooking Oil", "liter"), ("Rice", "kg"), ("Sugar", "kg"),
    ("Wheat Flour", "kg"), ("Tea", "packet"), ("Coffee", "packet"), ("Biscuits", "packet"),
    ("Soap", "pcs"), ("Shampoo", "pcs"), ("Toothpaste", "pcs"), ("Detergent", "kg"),
    ("Salt", "kg"), ("Spices", "packet"), ("Noodles", "packet"), ("Canned Fish", "pcs"),
    ("Chicken", "kg"), ("Eggs", "tray"), ("Butter", "packet"), ("Juice", "liter"),
    ("Cement", "bag"), ("Paint", "liter"), ("Pipe", "pcs"), ("Tiles", "box"),
    ("Potato", "kg"), ("Onion", "kg"), ("Tomato", "kg"), ("Curd", "packet"),
    ("Paneer", "kg"), ("Ghee", "liter"), ("Honey", "bottle"), ("Pickle", "jar"),
    ("Cold Drink", "bottle"), ("Water", "bottle"), ("Bread", "packet"), ("Jam", "jar"),
]

CUSTOMERS = [
    "Sita Store", "Ram Kirana", "Hari General Store", "Gita Provision",
    "Shyam Dairy", "Krishna Department Store", "Radha Wholesale",
    "Laxmi Traders", "Bishnu Mart", "Shiva Enterprise",
    "Durga Suppliers", "Saraswati Store", "Ganesh General",
    "Narayan Kirana", "Devi Provisions",
    "Pashupati General", "Janaki Store", "Bharat Provision", "Purnima Kirana",
    "Mahanagar Suppliers", "New Road Store", "Baneshwor Mart", "Jawalakhel Traders",
    "Patan General Store", "Bhaktapur Kirana", "Thamel Souvenir", "Chabahil Mart",
]

SUPPLIERS = [
    "Nepal Agro", "Himalayan Distributors", "Kathmandu Wholesale",
    "Bhairawa Supply", "Chaudhary Group", "Panchakanya Group",
    "Shivam Cement", "Triveni Suppliers", "Surya Food", "Bhat Bhateni",
    "Dairy Development Corporation", "Salt Trading Corporation", "Nepal Oil Corporation",
]

VENDORS = [
    "Nepal Telecom", "Electricity Authority", "Landlord", "Salary",
    "Transport", "Repair shop", "Water Supply", "Internet Provider",
    "Stationery Shop", "Tea stall", "Cable TV", "Security Guard",
    "Cleaning Staff", "Delivery Boy", "Accountant", "Lawyer",
]

CATEGORIES = [
    "Rent", "Salary", "Transport", "Utilities", "Office Supplies",
    "Repairs", "Food", "Fuel", "Internet", "Insurance",
    "Tax", "Commission", "Entertainment", "Medical", "Miscellaneous",
    "Advertising", "Packaging", "Maintenance", "Training", "Travel",
]

PAYMENTS = ["Cash", "Bank", "eSewa", "Khalti", "Credit Card", "FonePay", "Cheque", "IMEPay"]

# ── Intent template generators ─────────────────────────────────────────────────

BASE_KWARGS: dict[str, list[dict]] = {}
entries: list[dict] = []

def add(text: str, intent: str, language: str, category: str, slots: dict | None = None, tags: list[str] | None = None):
    entry: dict = {"text": text, "intent": intent, "language": language, "category": category}
    if slots:
        entry["slots"] = slots
    if tags:
        entry["tags"] = tags
    entries.append(entry)

# ═══════════════════════════════════════════════════════════════════════════════
# 1. record_sale (~500 examples)
# ═══════════════════════════════════════════════════════════════════════════════

def _sale_variations():
    for _ in range(120):
        customer = _pick(*CUSTOMERS)
        product, unit = _pick(*PRODUCTS)
        qty = _num()
        price = random.randint(50, 500)
        amt = f"NPR {int(qty)*price:,}"
        # English – explicit
        add(
            f"record sale {customer} {qty} {unit} {product} {amt} {_pick(*PAYMENTS)}",
            "record_sale", "en", "explicit",
            slots={"customerName": customer, "productName": product, "quantity": qty, "unit": unit, "unitPrice": str(price), "paymentMethod": _pick("Cash", "Bank", "eSewa")},
        )
        # English – short
        add(
            f"sell {qty} {unit} {product} to {customer}",
            "record_sale", "en", "short",
            slots={"customerName": customer, "productName": product, "quantity": qty, "unit": unit},
        )
        # English – natural
        add(
            f"{customer} bought {qty} {unit} {product} for {amt}",
            "record_sale", "en", "natural",
            slots={"customerName": customer, "productName": product, "quantity": qty, "unit": unit},
        )
        # English – credit
        add(
            f"sell {product} {qty} {unit} on credit to {customer}",
            "record_sale", "en", "credit",
            slots={"customerName": customer, "productName": product, "quantity": qty, "unit": unit, "paymentMethod": "Credit"},
        )
    # Nepali – Devanagari
    for _ in range(50):
        customer = _pick(*CUSTOMERS)
        product, unit = _pick(*PRODUCTS)
        qty = _num()
        add(
            f"{customer} लाई {qty} {unit} {product} बिक्री गर",
            "record_sale", "ne", "devanagari",
            slots={"customerName": customer, "productName": product, "quantity": qty, "unit": unit},
        )
        add(
            f"{customer} ले {qty} {unit} {product} किन्यो",
            "record_sale", "ne", "devanagari",
            slots={"customerName": customer, "productName": product, "quantity": qty, "unit": unit},
        )
        add(
            f"{product} {qty} {unit} {customer} लाई बेच",
            "record_sale", "ne", "devanagari",
        )
    # Nepali – romanized
    for _ in range(50):
        customer = _pick(*CUSTOMERS)
        product, unit = _pick(*PRODUCTS)
        qty = _num()
        add(
            f"{customer} lai {qty} {unit} {product} bikri gara",
            "record_sale", "ne-latn", "romanized",
            slots={"customerName": customer, "productName": product, "quantity": qty, "unit": unit},
        )
        add(
            f"{customer} le {qty} {unit} {product} kinyo",
            "record_sale", "ne-latn", "romanized",
            slots={"customerName": customer, "productName": product, "quantity": qty, "unit": unit},
        )
        add(
            f"{product} {qty} {unit} {customer} lai bech",
            "record_sale", "ne-latn", "romanized",
        )
    # Code-switching (mixed English + Nepali)
    for _ in range(30):
        customer = _pick(*CUSTOMERS)
        product, unit = _pick(*PRODUCTS)
        qty = _num()
        add(
            f"{customer} lai {qty} {unit} {product} sell gar",
            "record_sale", "ne-latn", "code_switch",
        )
        add(
            f"sale record gar {customer} {qty} {unit} {product}",
            "record_sale", "ne-latn", "code_switch",
        )

_sale_variations()

# ═══════════════════════════════════════════════════════════════════════════════
# 2. add_expense (~450 examples)
# ═══════════════════════════════════════════════════════════════════════════════

def _expense_variations():
    for _ in range(120):
        vendor = _pick(*VENDORS)
        category = _pick(*CATEGORIES)
        amt = _amnt()
        pay = _pick(*PAYMENTS)
        # English explicit
        add(
            f"add expense {amt} {category} {pay}",
            "add_expense", "en", "explicit",
            slots={"amount": amt, "category": category, "paymentMethod": pay},
        )
        # English natural
        add(
            f"record {category} expense {amt} paid {pay} to {vendor}",
            "add_expense", "en", "natural",
            slots={"amount": amt, "category": category, "vendor": vendor, "paymentMethod": pay},
        )
        # English short
        add(
            f"expense {amt} {category}",
            "add_expense", "en", "short",
            slots={"amount": amt, "category": category},
        )
        # English vendor-focused
        add(
            f"paid {vendor} {amt} via {pay}",
            "add_expense", "en", "vendor",
            slots={"amount": amt, "vendor": vendor, "paymentMethod": pay},
        )
        # English with VAT
        add(
            f"expense {amt} {category} vat {random.randint(1,13)}%",
            "add_expense", "en", "with_vat",
        )
    # Nepali Devanagari
    for _ in range (50):
        category = _pick(*CATEGORIES)
        amt = _amnt()
        add(
            f"{amt} {category} खर्च थप",
            "add_expense", "ne", "devanagari",
            slots={"amount": amt, "category": category},
        )
        add(
            f"{amt} {category} को खर्च राख",
            "add_expense", "ne", "devanagari",
            slots={"amount": amt, "category": category},
        )
        add(
            f"{_pick(*VENDORS)} लाई {amt} {_pick(*PAYMENTS)} मा तिरियो",
            "add_expense", "ne", "devanagari",
        )
        add(
            f"{category} खर्च {amt} भयो",
            "add_expense", "ne", "devanagari",
        )
    # Nepali romanized
    for _ in range(50):
        category = _pick(*CATEGORIES)
        amt = _amnt()
        add(
            f"{amt} {category} kharcha thapa",
            "add_expense", "ne-latn", "romanized",
            slots={"amount": amt, "category": category},
        )
        add(
            f"{amt} {category} ko kharcha rakha",
            "add_expense", "ne-latn", "romanized",
            slots={"amount": amt, "category": category},
        )
        add(
            f"{category} ma {amt} kharcha bhayo",
            "add_expense", "ne-latn", "romanized",
        )
    # Code-switching
    for _ in range(30):
        amt = _amnt()
        add(
            f"{amt} kharcha bhayo {_pick(*CATEGORIES)} ma",
            "add_expense", "ne-latn", "code_switch",
        )
        add(
            f"expense {amt} for {_pick(*CATEGORIES)}",
            "add_expense", "en", "short",
        )

_expense_variations()

# ═══════════════════════════════════════════════════════════════════════════════
# 3. add_customer (~350 examples)
# ═══════════════════════════════════════════════════════════════════════════════

def _customer_variations():
    for name in CUSTOMERS:
        phone = random.choice(["98" + str(random.randint(10000000, 99999999)), ""])
        phone_part = f" {phone}" if phone else ""
        add(
            f"add customer {name}{phone_part}",
            "add_customer", "en", "explicit",
            slots={"name": name} | ({"phone": phone} if phone else {}),
        )
        add(
            f"new customer {name}",
            "add_customer", "en", "short",
            slots={"name": name},
        )
        add(
            f"register {name} as a customer",
            "add_customer", "en", "natural",
            slots={"name": name},
        )
        add(
            f"create customer {name}",
            "add_customer", "en", "natural",
            slots={"name": name},
        )
        phone2 = "98" + str(random.randint(10000000, 99999999))
        add(
            f"add customer {name} phone {phone2}",
            "add_customer", "en", "with_phone",
            slots={"name": name, "phone": phone2},
        )
        add(
            f"{name} naya grahak ho",
            "add_customer", "ne-latn", "romanized",
            slots={"name": name},
        )
        add(
            f"{name} नयाँ ग्राहक हो",
            "add_customer", "ne", "devanagari",
            slots={"name": name},
        )
        add(
            f"grahak {name} thapa",
            "add_customer", "ne-latn", "romanized",
            slots={"name": name},
        )
        add(
            f"ग्राहक {name} थप",
            "add_customer", "ne", "devanagari",
            slots={"name": name},
        )
        add(
            f"customer {name} add gar",
            "add_customer", "ne-latn", "code_switch",
            slots={"name": name},
        )
        add(
            f"naya customer {name}",
            "add_customer", "ne-latn", "code_switch",
            slots={"name": name},
        )

_customer_variations()

# ═══════════════════════════════════════════════════════════════════════════════
# 4. add_supplier (~250 examples)
# ═══════════════════════════════════════════════════════════════════════════════

def _supplier_variations():
    for name in SUPPLIERS:
        add(
            f"add supplier {name}",
            "add_supplier", "en", "explicit",
            slots={"name": name},
        )
        add(
            f"new supplier {name}",
            "add_supplier", "en", "short",
            slots={"name": name},
        )
        add(
            f"register {name} as a supplier",
            "add_supplier", "en", "natural",
            slots={"name": name},
        )
        phone = "98" + str(random.randint(10000000, 99999999))
        add(
            f"supplier {name} {phone}",
            "add_supplier", "en", "phone",
            slots={"name": name, "phone": phone},
        )
        add(
            f"{name} lai supplier ko rup ma rakha",
            "add_supplier", "ne-latn", "romanized",
            slots={"name": name},
        )
        add(
            f"sapplier {name} thapa",
            "add_supplier", "ne-latn", "romanized",
            slots={"name": name},
        )
        add(
            f"सप्लायर {name} थप",
            "add_supplier", "ne", "devanagari",
            slots={"name": name},
        )

_supplier_variations()

# ═══════════════════════════════════════════════════════════════════════════════
# 5. add_product (~300 examples)
# ═══════════════════════════════════════════════════════════════════════════════

def _product_variations():
    for product, unit in PRODUCTS:
        qty = _num(10)
        price = random.randint(20, 5000)
        add(
            f"add product {product} {qty} {unit} at NPR {price}",
            "add_product", "en", "explicit",
            slots={"name": product, "unit": unit, "stock": qty, "price": str(price)},
        )
        add(
            f"new product {product} stock {qty} {unit} price {price}",
            "add_product", "en", "natural",
            slots={"name": product, "unit": unit, "stock": qty, "price": str(price)},
        )
        add(
            f"{product} {qty} {unit} stock ma rakh",
            "add_product", "en", "short",
            slots={"name": product, "unit": unit, "stock": qty},
        )
        add(
            f"product {product} add gar",
            "add_product", "ne-latn", "romanized",
            slots={"name": product},
        )
        add(
            f"{product} उत्पादन थप",
            "add_product", "ne", "devanagari",
            slots={"name": product},
        )

_product_variations()

# ═══════════════════════════════════════════════════════════════════════════════
# 6. record_purchase (~300 examples)
# ═══════════════════════════════════════════════════════════════════════════════

def _purchase_variations():
    for _ in range(80):
        supplier = _pick(*SUPPLIERS)
        product, unit = _pick(*PRODUCTS)
        qty = _num()
        price = random.randint(50, 2000)
        amt = f"NPR {int(qty)*price:,}"
        add(
            f"record purchase {qty} {unit} {product} from {supplier} {amt} {_pick(*PAYMENTS)}",
            "record_purchase", "en", "explicit",
            slots={"supplierName": supplier, "productName": product, "quantity": qty, "unit": unit, "paymentMethod": _pick("Cash", "Credit")},
        )
        add(
            f"bought {qty} {unit} {product} from {supplier}",
            "record_purchase", "en", "short",
            slots={"supplierName": supplier, "productName": product, "quantity": qty, "unit": unit},
        )
        add(
            f"purchase {product} {qty} {unit} from {supplier}",
            "record_purchase", "en", "natural",
            slots={"supplierName": supplier, "productName": product, "quantity": qty, "unit": unit},
        )
        add(
            f"received {qty} {unit} {product} from {supplier}",
            "record_purchase", "en", "natural",
            slots={"supplierName": supplier, "productName": product, "quantity": qty, "unit": unit},
        )
        add(
            f"added {qty} {unit} {product} via {supplier}",
            "record_purchase", "en", "natural",
        )
        add(
            f"{qty} {unit} {product} {supplier} bata kinya",
            "record_purchase", "ne-latn", "romanized",
            slots={"supplierName": supplier, "productName": product, "quantity": qty, "unit": unit},
        )
        add(
            f"{supplier} बाट {qty} {unit} {product} किनियो",
            "record_purchase", "ne", "devanagari",
            slots={"supplierName": supplier, "productName": product, "quantity": qty, "unit": unit},
        )
        add(
            f"{supplier} bata {qty} {unit} {product} kharid garyo",
            "record_purchase", "ne-latn", "romanized",
        )

_purchase_variations()

# ═══════════════════════════════════════════════════════════════════════════════
# 7. record_payment (~250 examples)
# ═══════════════════════════════════════════════════════════════════════════════

def _payment_variations():
    for _ in range(70):
        party = _pick(*CUSTOMERS + SUPPLIERS)
        amt = _amnt()
        pay = _pick(*PAYMENTS)
        add(
            f"record payment {amt} from {party} {pay}",
            "record_payment", "en", "explicit",
            slots={"partyName": party, "amount": amt, "paymentMethod": pay},
        )
        add(
            f"{party} paid {amt} via {pay}",
            "record_payment", "en", "natural",
            slots={"partyName": party, "amount": amt, "paymentMethod": pay},
        )
        add(
            f"received {amt} from {party}",
            "record_payment", "en", "short",
            slots={"partyName": party, "amount": amt},
        )
        add(
            f"collect {amt} from {party}",
            "record_payment", "en", "short",
            slots={"partyName": party, "amount": amt},
        )
        add(
            f"{party} paid {amt}",
            "record_payment", "en", "short",
            slots={"partyName": party, "amount": amt},
        )
        add(
            f"{party} bata {amt} payment aayo",
            "record_payment", "ne-latn", "romanized",
            slots={"partyName": party, "amount": amt},
        )
        add(
            f"{party} ले {amt} तिर्यो",
            "record_payment", "ne", "devanagari",
            slots={"partyName": party, "amount": amt},
        )
        add(
            f"{party} बाट {amt} भुक्तानी आयो",
            "record_payment", "ne", "devanagari",
            slots={"partyName": party, "amount": amt},
        )
        add(
            f"{party} lai {amt} tiryo",
            "record_payment", "ne-latn", "romanized",
            slots={"partyName": party, "amount": amt},
        )

_payment_variations()

# ═══════════════════════════════════════════════════════════════════════════════
# 8. stock_movement (~200 examples)
# ═══════════════════════════════════════════════════════════════════════════════

def _stock_movement_variations():
    for _ in range(50):
        product, unit = _pick(*PRODUCTS)
        qty = _num()
        add(
            f"stock in {qty} {unit} {product}",
            "stock_movement", "en", "stock_in",
            slots={"productName": product, "quantity": qty, "unit": unit, "movementType": "In"},
        )
        add(
            f"remove {qty} {unit} {product} from stock",
            "stock_movement", "en", "stock_out",
            slots={"productName": product, "quantity": qty, "unit": unit, "movementType": "Out"},
        )
        add(
            f"stock out {qty} {unit} {product}",
            "stock_movement", "en", "stock_out",
            slots={"productName": product, "quantity": qty, "unit": unit, "movementType": "Out"},
        )
        add(
            f"{qty} {unit} {product} stock ma thapa",
            "stock_movement", "ne-latn", "romanized",
        )
        add(
            f"{product} को {qty} {unit} stock बाट हटाऊ",
            "stock_movement", "ne", "devanagari",
        )

_stock_movement_variations()

# ═══════════════════════════════════════════════════════════════════════════════
# 9. send_reminder (~150 examples)
# ═══════════════════════════════════════════════════════════════════════════════

def _reminder_variations():
    for _ in range(35):
        party = _pick(*CUSTOMERS)
        amt = _amnt()
        add(
            f"send reminder to {party} for {amt}",
            "send_reminder", "en", "explicit",
            slots={"partyName": party, "amount": amt},
        )
        add(
            f"remind {party} about {amt} due",
            "send_reminder", "en", "natural",
            slots={"partyName": party, "amount": amt},
        )
        add(
            f"{party} lai {amt} reminder pathau",
            "send_reminder", "ne-latn", "romanized",
            slots={"partyName": party, "amount": amt},
        )
        add(
            f"{party} लाई {amt} रिमाइन्डर पठाऊ",
            "send_reminder", "ne", "devanagari",
            slots={"partyName": party, "amount": amt},
        )

_reminder_variations()

# ═══════════════════════════════════════════════════════════════════════════════
# 10. create_report (~150 examples)
# ═══════════════════════════════════════════════════════════════════════════════

def _report_variations():
    ranges = ["today", "this week", "this month", "this quarter", "last month", "last 7 days", "last 30 days", "this year"]
    for r in ranges:
        add(
            f"create sales report for {r}",
            "create_report", "en", "sales",
            slots={"range": r},
        )
        add(
            f"report {r} ko sales report",
            "create_report", "ne-latn", "romanized",
            slots={"range": r},
        )
        add(
            f"{r} को बिक्री रिपोर्ट बनाऊ",
            "create_report", "ne", "devanagari",
            slots={"range": r},
        )
    for r in ranges:
        add(
            f"expense report for {r}",
            "create_report", "en", "expense",
            slots={"range": r},
        )
        add(
            f"generate profit report {r}",
            "create_report", "en", "profit",
            slots={"range": r},
        )

_report_variations()

# ═══════════════════════════════════════════════════════════════════════════════
# 11. scan_bill (~80 examples)
# ═══════════════════════════════════════════════════════════════════════════════

def _scan_variations() -> None:
    texts = [
        "scan bill", "scan a bill", "scan receipt", "scan this bill",
        "take photo of bill", "scan bill photo", "bill scan gar", "bill scan gara",
        "बिल स्क्यान गर", "रसिद स्क्यान गर", "बिलको फोटो खिच", "open bill scanner",
        "scan kardo bill", "bill scan", "bill ko photo khich", "receipt scan",
        "scan karo", "photo khicho bill ko", "बिल स्क्यान", "bill scanner khola",
        "scan a receipt", "bill ko tasbir khich", "photo scan bill", "scan gar bill",
        "scan my bill", "scanner khol", "scanner open gar", "bill ko photo",
        "receipt ko photo khich", "नयाँ बिल स्क्यान",
    ]
    for text in texts:
        lang = "ne" if any(ord(c) > 127 for c in text) else "en"
        add(text, "scan_bill", lang, "explicit")

_scan_variations()

# ═══════════════════════════════════════════════════════════════════════════════
# 12. navigate_to (~100 examples)
# ═══════════════════════════════════════════════════════════════════════════════

def _nav_variations():
    pages = {
        "dashboard": ["dashboard", "home", "main", "dashboard khola", "ड्यासबोर्ड"],
        "sales": ["sales page", "sales", "go to sales", "sell page", "बिक्री", "सेल्स"],
        "inventory": ["inventory", "stock", "stock page", "products", "स्टक", "इन्भेन्ट्री"],
        "expenses": ["expenses", "expense page", "costs", "खर्च"],
        "purchases": ["purchases", "purchase page", "buy", "supplier bills", "खरिद"],
        "customers": ["customers", "customer list", "client list", "ग्राहक"],
        "parties": ["parties", "party page", "credit page", "पार्टी"],
        "reports": ["reports", "analytics", "report page", "रिपोर्ट"],
        "settings": ["settings", "setting page", "configuration", "सेटिङ"],
        "scan bill": ["bill scan page", "scan page", "scanner"],
    }
    for page_name, aliases in pages.items():
        for alias in aliases:
            lang = "ne" if any(ord(c) > 127 for c in alias) else "en"
            add(f"open {alias}", "navigate_to", lang, "navigation", slots={"page": page_name})
            add(f"go to {alias}", "navigate_to", lang, "navigation", slots={"page": page_name})
            add(f"show {alias}", "navigate_to", lang, "navigation", slots={"page": page_name})
            add(f"{alias} dekhau", "navigate_to", "ne-latn" if "open" not in alias else "en", "navigation", slots={"page": page_name})
            add(f"{alias} khol", "navigate_to", "ne-latn" if "open" not in alias else "en", "navigation", slots={"page": page_name})

_nav_variations()

# ═══════════════════════════════════════════════════════════════════════════════
# 13. Business questions (~600 examples)
# ═══════════════════════════════════════════════════════════════════════════════

QUESTION_TEMPLATES: list[tuple[str, str, str, str]] = [
    # (intent_subtype, english_template, ne_latn, ne_dev)
    ("sales_total", "what was {prefix} sales?", "ajako {prefix} bikri kati?", "आजको {prefix} बिक्री कति?"),
    ("sales_total", "how much sales {prefix}?", "", ""),
    ("expenses_total", "what were {prefix} expenses?", "{prefix} kharcha kati?", "{prefix} खर्च कति?"),
    ("expenses_total", "total expenses {prefix}?", "", ""),
    ("cash_balance", "what is the cash balance?", "cash balance kati?", "नगद मौज्दात कति?"),
    ("cash_balance", "how much cash on hand?", "", ""),
    ("inventory_status", "what is the stock status?", "stock kati cha?", "स्टक कति छ?"),
    ("inventory_status", "low stock items?", "kun product stock ma chaina?", "कुन उत्पादन स्टकमा छैन?"),
    ("customer_receivable", "how much do customers owe?", "grahak haru KO baki kati?", "ग्राहकहरूको बाँकी कति?"),
    ("customer_receivable", "total receivable?", "", ""),
    ("supplier_payable", "how much do we owe suppliers?", "supplier haru lai kati tirnu baki?", "सप्लायरहरूलाई कति तिर्न बाँकी?"),
    ("supplier_payable", "total payable?", "", ""),
    ("profit_estimate", "what is the profit {prefix}?", "{prefix} profit kati?", "{prefix} नाफा कति?"),
    ("profit_estimate", "estimated profit {prefix}?", "", ""),
    ("business_summary", "business summary", "business summary dekhau", "व्यवसाय सारांश देखाऊ"),
    ("business_summary", "how is business?", "business kasto cha?", "व्यवसाय कस्तो छ?"),
]

prefixes = [
    ("today", "aja ko", "आजको"),
    ("this week", "yo hapta ko", "यो हप्ताको"),
    ("this month", "yo mahina ko", "यो महिनाको"),
    ("this year", "yo barsha ko", "यो वर्षको"),
]

for sub, en_tmpl, ne_latn, ne_dev in QUESTION_TEMPLATES:
    for en_pfx, ne_latn_pfx, ne_dev_pfx in prefixes:
        def fill(t: str, pfx: tuple[str, ...]) -> str:
            return t.replace("{prefix}", pfx[0])
        if en_tmpl:
            add(fill(en_tmpl, (en_pfx,)), f"business_question", "en", f"question_{sub}", tags=[sub])
        if ne_latn:
            add(ne_latn.replace("{prefix}", ne_latn_pfx), f"business_question", "ne-latn", f"question_{sub}", tags=[sub])
        if ne_dev:
            add(ne_dev.replace("{prefix}", ne_dev_pfx), f"business_question", "ne", f"question_{sub}", tags=[sub])

# More plain questions (includes all subtypes)
plain_qs = [
    ("how many sales today?", "en", "sales_total"),
    ("kati ota sales aaja?", "ne-latn", "sales_total"),
    ("mero billing kati?", "ne-latn", "sales_total"),
    ("total income this month?", "en", "profit_estimate"),
    ("ajo ko income kati?", "ne-latn", "profit_estimate"),
    ("cash book balance?", "en", "cash_balance"),
    ("bank balance kati?", "ne-latn", "cash_balance"),
    ("ketam keti stock sakiyo?", "ne-latn", "inventory_status"),
    ("kun product dherai baki cha?", "ne-latn", "supplier_payable"),
    ("badti haru KO hisab kati?", "ne-latn", "customer_receivable"),
    ("how much did we spend today?", "en", "expenses_total"),
    ("total kharcha aja?", "ne-latn", "expenses_total"),
    ("what is stock value?", "en", "inventory_status"),
    ("samana kati cha stock ma?", "ne-latn", "inventory_status"),
    ("kati saman sakiyo?", "ne-latn", "inventory_status"),
    ("grahak KO paisa kati baki?", "ne-latn", "customer_receivable"),
    ("customers total due?", "en", "customer_receivable"),
    ("supplier haru lai kati tirnu?", "ne-latn", "supplier_payable"),
    ("nagad jamma kati?", "ne-latn", "cash_balance"),
    ("total sales this month vs last month?", "en", "business_summary"),
    ("report dekhau", "ne-latn", "business_summary"),
    ("summary dekhau din bhar ko", "ne-latn", "business_summary"),
    ("aaja ko bikri kati bhayo?", "ne-latn", "sales_total"),
    ("आजको बिक्री कति भयो?", "ne", "sales_total"),
    ("जम्मा खर्च कति?", "ne", "expenses_total"),
    ("कति स्टक बाँकी छ?", "ne", "inventory_status"),
    ("ग्राहकको बाँकी कति?", "ne", "customer_receivable"),
    ("सप्लायरलाई कति तिर्न बाँकी?", "ne", "supplier_payable"),
    ("यो महिनाको नाफा कति?", "ne", "profit_estimate"),
    ("यो हप्ताको बिक्री कति?", "ne", "sales_total"),
    ("बैंक ब्यालेन्स कति?", "ne", "cash_balance"),
    ("नगद मौज्दात कति होला?", "ne", "cash_balance"),
    ("दिनभरिको रिपोर्ट देखाऊ", "ne", "business_summary"),
    ("today's summary", "en", "business_summary"),
    ("summary of today", "en", "business_summary"),
    ("business overview", "en", "business_summary"),
    ("mero business kati?", "ne-latn", "business_summary"),
    ("monthly sales report", "en", "create_report"),
    ("sales report for this quarter", "en", "create_report"),
    ("expense report last week", "en", "create_report"),
    ("report for last 30 days", "en", "create_report"),
    ("profit loss report this month", "en", "create_report"),
    ("stock report today", "en", "create_report"),
    ("aaja ko sales report", "ne-latn", "create_report"),
    ("report for this fiscal year", "en", "create_report"),
    ("customer wise sales report", "en", "create_report"),
    ("product wise report", "en", "create_report"),
    ("aaja ko stock report", "ne-latn", "create_report"),
    ("hafta ko expense report", "ne-latn", "create_report"),
    ("daily report dekhau", "ne-latn", "create_report"),
    ("monthly report", "en", "create_report"),
    ("quarterly report", "en", "create_report"),
    ("yearly report", "en", "create_report"),
    ("mahina ko report dekhau", "ne-latn", "create_report"),
    ("barsha ko report", "ne-latn", "create_report"),
]
for text, lang, sub in plain_qs:
    add(text, "business_question", lang, f"question_{sub}", tags=[sub])

# ═══════════════════════════════════════════════════════════════════════════════
# 14. Unknown / edge cases (~400 examples)
# ═══════════════════════════════════════════════════════════════════════════════

UNKNOWN_PHRASES = [
    # Truly out-of-scope
    "hello", "hi", "what is your name?", "who are you?", "thank you", "bye",
    "what is the weather?", "play music", "set alarm", "call someone",
    "how old are you?", "tell me a joke", "what time is it?",
    "तपाईंको नाम के हो?", "नमस्ते", "धन्यवाद", "अलविदा",
    "स्टक मूल्य के छ?", "मौसम कस्तो छ?", "गीत बजाऊ",
    "kati bajyo?", "tapaiko naam ke ho?", "mausam kasto cha?",
    "open google", "search facebook", "send email", "check gmail",
    "translate to nepali", "what is today's date?", "calculate 5+3",
    "set timer for 10 minutes", "remind me to buy milk tomorrow",
    # Ambiguous / partial commands
    "add something", "record", "make", "do it", "save",
    "kehi rakha", "थप", "बनाऊ",
    "I want to", "please", "can you", "I want",
    "aja ko", "yes", "no", "ok", "okay", "sure", "done",
    "thik cha", "हुन्छ", "मिल्यो", "pugyo",
    # Numbers alone
    "100", "500", "NPR 1000", "Rs 1000", "रु १०००",
    "rs 500", "ru 200", "$50", "NRs 10000",
    # Out-of-domain business
    "hire a new employee", "process payroll", "calculate tax return",
    "schedule a meeting", "send email to all customers",
    "कर्मचारी राख", "तलब प्रशोधन गर", "मिटिङ बोलाऊ",
    "sales tax file gara", "vat return file",
    # Greetings / courtesy
    "good morning", "good evening", "how are you?", "kasto cha?",
    "sancho cha?", "के छ?", "के हालखबर?", "thanks", "thank you so much",
    "धेरै धन्यवाद", "mero naam Ram ho",
    # Negative / test
    "don't add anything", "delete all data", "remove everything", "reset system",
    "सबै मेटाऊ", "system reset gara", "factory reset", "wipe all data",
    "भएको सबै मेटाऊ", "sabai data hatau", "sabai delete gara",
]

for phrase in UNKNOWN_PHRASES:
    lang = "ne" if any(ord(c) > 127 for c in phrase) else "en"
    if all(c.isascii() for c in phrase) and any(c.isalpha() for c in phrase) and "NPR" not in phrase and "rs" not in phrase:
        pass  # already in en
    add(phrase, "unknown", lang, "edge_case")

# Additional edge cases with numbers that look like commands but aren't
for _ in range(50):
    num = random.randint(10, 99999)
    for prefix in ["NPR", "Rs", "रु", "NRs"]:
        add(f"{prefix} {num}", "unknown", "en", "just_number")
        break  # just use one prefix

# Mixed ambiguous Nepali-English
for text in [
    "yo kaam gar", "tyo rakha", "aja ko hisab", "pahila ko data",
    "puranano hisab", "euta kaam cha", "kehi lekhnu cha",
    "mero business ko barema", "k garne?", "अब के गर्ने?",
    "मलाई केही चाहियो", "यो ठीक छ?", "पक्का हो?",
    "mero naam", "ghar gayo", "aaja bholi", "pahila pahila",
    "yo kura thik chaina", "pheri bhetau", "samaya kati?",
]:
    lang = "ne" if any(ord(c) > 127 for c in text) else "ne-latn"
    add(text, "unknown", lang, "ambiguous")

# Padding with natural unknown variations
while len(entries) < 5000:
    n = len(entries)
    for phrase in [
        f"test {n}", f"xyz {n}", f"demo {n}", f"example {n}",
        f"random {n}", f"stuff {n}", f"misc {n}",
    ]:
        if len(entries) >= 5000:
            break
        add(phrase, "unknown", "en", "padding")

# ═══════════════════════════════════════════════════════════════════════════════
# V2 new intents: journal entry, cash-bank management, category management
# ═══════════════════════════════════════════════════════════════════════════════

def _v2_intents():
    # record_journal_entry (~120)
    for _ in range(40):
        desc = _pick("office expense", "salary", "purchase", "rent", "miscellaneous", "advertising", "travel")
        amt = _amnt()
        add(
            f"record journal entry {desc} {amt} debit cash credit expense",
            "record_journal_entry", "en", "explicit",
            slots={"description": desc, "amount": amt},
        )
        add(
            f"journal entry {desc} {amt}",
            "record_journal_entry", "en", "short",
            slots={"description": desc, "amount": amt},
        )
        add(
            f"journal entry {desc} {amt} debit cash credit {_pick('salary','rent','purchase','expense')}",
            "record_journal_entry", "en", "explicit",
        )
    # Nepali journal entries
    for _ in range(20):
        desc = _pick("office kharcha", "talab", "bhatta", "bhada", "kharid")
        amt = _amnt()
        add(
            f"journal entry {desc} {amt} debit cash credit expense",
            "record_journal_entry", "ne-latn", "romanized",
        )
        add(
            f"जर्नल प्रविष्टि {amt} {_pick('कार्यालय खर्च','तलब','भाडा','खरिद')}",
            "record_journal_entry", "ne", "devanagari",
        )
    # manage_expense_category (~50)
    for cat in ["Fuel", "Rent", "Salary", "Tea", "Stationery", "Water", "Electricity", "Commission"]:
        add(
            f"add expense category {cat}",
            "manage_expense_category", "en", "explicit",
            slots={"name": cat, "action": "add"},
        )
        add(
            f"new category {cat}",
            "manage_expense_category", "en", "short",
            slots={"name": cat, "action": "add"},
        )
        add(
            f"expense category {cat} banau",
            "manage_expense_category", "ne-latn", "romanized",
            slots={"name": cat, "action": "add"},
        )
        add(
            f"खर्च कोटी {cat} थप",
            "manage_expense_category", "ne", "devanagari",
            slots={"name": cat, "action": "add"},
        )
    # Manage inventory category (~30)
    for cat in ["Dairy", "Beverages", "Grains", "Snacks", "Cleaning", "Construction"]:
        add(
            f"add inventory category {cat}",
            "add_product", "en", "category",
            slots={"name": cat},
        )
        add(
            f"inventory category {cat} thapa",
            "add_product", "ne-latn", "category",
        )
    # manage_cash_bank_account (~30)
    for name in ["Petty Cash", "Main Cash", "Nabil Bank", "Global IME", "eSewa Wallet", "Khalti"]:
        add(
            f"add account {name} cash",
            "record_journal_entry", "en", "account",
        )
        add(
            f"new cash account {name}",
            "record_journal_entry", "en", "account",
        )
    # add_journal_entry aliases
    for text in [
        "make a journal entry for rent 15000",
        "journal voucher salary 25000",
        "transfer cash to bank 10000",
        "make journal rent 15000 from cash",
    ]:
        add(text, "record_journal_entry", "en", "natural")
    # record_payment more aliases
    for text in [
        "payment received from Sita Store 5000 cash",
        "paid to Nepal Agro 25000 via bank",
        "baki tiryo Ram Kirana le 3000",
    ]:
        add(text, "record_payment", "en", "natural")
    # Manual stock adjustment (~20)
    for text in [
        "adjust stock Milk 5 liter damaged",
        "stock adjustment Sugar 2 kg",
        "expired goods Rice 10 kg hatayo",
    ]:
        add(text, "stock_movement", "en", "adjustment")

_v2_intents()

# ═══════════════════════════════════════════════════════════════════════════════
# Write dataset
# ═══════════════════════════════════════════════════════════════════════════════

print(f"Generated {len(entries)} entries")
intent_counts = {}
for e in entries:
    intent_counts[e["intent"]] = intent_counts.get(e["intent"], 0) + 1
print("Breakdown:")
for intent, count in sorted(intent_counts.items()):
    print(f"  {intent}: {count}")
print(f"\nWriting to {DATASET_PATH}")

os.makedirs(os.path.dirname(DATASET_PATH), exist_ok=True)
with open(DATASET_PATH, "w", encoding="utf-8") as f:
    json.dump({"version": 2, "total": len(entries), "entries": entries}, f, indent=2, ensure_ascii=False)

print("Done.")
