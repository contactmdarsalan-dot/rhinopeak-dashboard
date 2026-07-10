"""
Bank Reconciliation Service - Tally Prime Grade
Reconcile bank statements with journal entries, identify discrepancies
"""
from __future__ import annotations
import base64
import io
import re
import uuid
from datetime import datetime, timezone
from typing import Any
from apps.rhinokhata.domain.errors import AppError
from apps.rhinokhata.data.mongo import collection, strip_mongo_id
from apps.rhinokhata.services.accounting_service import _now, _recalc

def _make_id(prefix="REC"):
    return f"{prefix}-{uuid.uuid4().hex[:12]}"

# ── OCR FALLBACK: RENDER PDF PAGES TO IMAGES ───────────────────────
def _ocr_pdf_pages(pdf_bytes: bytes) -> str:
    """
    Convert each PDF page to an image and run KaroBrain OCR.
    Uses PyMuPDF (fitz) to render pages — no external poppler dependency.
    Returns combined OCR text from all pages.
    """
    try:
        import fitz  # PyMuPDF
    except ImportError:
        print("[BankRecon] PyMuPDF (fitz) not available. Install with: pip install PyMuPDF")
        return ""

    try:
        from apps.rhinokhata.services.karobrain_engine import karobrain_extract
        doc = fitz.open(stream=pdf_bytes, filetype="pdf")
        combined_text_parts: list[str] = []
        total_pages = len(doc)

        print(f"[BankRecon] OCR processing {total_pages} PDF page(s)...")

        for page_idx in range(total_pages):
            page = doc.load_page(page_idx)
            # Render page as pixmap at 300 DPI for good OCR quality
            zoom = 300.0 / 72.0  # 72 is default PDF DPI
            mat = fitz.Matrix(zoom, zoom)
            pix = page.get_pixmap(matrix=mat)
            img_bytes = pix.tobytes("png")

            # Convert raw image bytes to base64 data URL for karobrain_extract
            b64 = base64.b64encode(img_bytes).decode("ascii")
            data_url = f"data:image/png;base64,{b64}"

            # Run KaroBrain OCR pipeline (Tesseract local + Gemini fallback)
            try:
                page_text = karobrain_extract(data_url)
            except Exception as e:
                print(f"[BankRecon] KaroBrain OCR error on page {page_idx + 1}: {e}")
                page_text = ""

            if page_text and page_text.strip():
                combined_text_parts.append(page_text.strip())
                print(f"[BankRecon] Page {page_idx + 1}: {len(page_text)} chars extracted.")
            else:
                print(f"[BankRecon] Page {page_idx + 1}: no text extracted.")

        doc.close()
        combined = "\n".join(combined_text_parts)
        print(f"[BankRecon] OCR total: {len(combined)} chars from {total_pages} pages.")
        return combined

    except Exception as e:
        print(f"[BankRecon] PDF page rendering/OCR error: {e}")
        return ""


# ── PDF BANK STATEMENT PARSING ────────────────────────────────────────
def parse_bank_statement_pdf(payload: dict[str, Any]) -> dict[str, Any]:
    """
    Extract structured bank statement entries from a multi-page PDF.
    
    Pipeline:
      1. Try pypdf text extraction (works for text-based PDFs, e.g. digital statements)
      2. If extracted text < 100 chars → assume scanned/image PDF
         → Convert pages to images via PyMuPDF (fitz)
         → Run KaroBrain OCR pipeline (Tesseract local + Gemini cloud fallback)
         → Combine OCR text from all pages
      3. Parse structured entries from the extracted text using flexible format detection
    """
    pdf_base64 = payload.get("pdfBase64", "")
    if not pdf_base64:
        raise AppError(400, "No PDF data provided.")

    # Decode base64 PDF
    try:
        pdf_bytes = base64.b64decode(pdf_base64)
    except Exception:
        raise AppError(400, "Invalid base64 PDF data.")

    # ── Step 1: Extract text via pypdf (fast path for digital PDFs) ──
    all_text = ""
    method = "pypdf"
    try:
        from pypdf import PdfReader
        reader = PdfReader(io.BytesIO(pdf_bytes))
        for page in reader.pages:
            text = page.extract_text() or ""
            if text.strip():
                all_text += text + "\n"
    except Exception as e:
        raise AppError(400, f"Failed to read PDF: {e}")

    # ── Step 2: If extracted text is too sparse, treat as scanned PDF ──
    # Scanned/image PDFs have little-to-no embedded text.
    # Threshold: if < 100 meaningful characters, run OCR.
    meaningful_chars = len(re.sub(r"\s", "", all_text))
    is_scanned = meaningful_chars < 100

    if is_scanned:
        method = "karobrain-ocr"
        print(f"[BankRecon] pypdf yielded only {meaningful_chars} chars — running KaroBrain OCR on PDF pages...")
        all_text = _ocr_pdf_pages(pdf_bytes)
        if not all_text.strip():
            raise AppError(400, (
                "Could not extract text from the PDF using OCR. "
                "The file may be a poor-quality scan. Try uploading a clearer copy or paste the entries as JSON/CSV."
            ))

    # Normalize line endings
    all_text = all_text.replace("\r\n", "\n").replace("\r", "\n")
    lines = [line.strip() for line in all_text.split("\n") if line.strip()]

    # Try to extract bank name from header
    bank_name = _extract_bank_name(lines)

    # Try to extract period, opening/closing balances
    period = _extract_period(lines)
    opening_balance = _extract_opening_balance(lines)
    closing_balance = _extract_closing_balance(lines)

    # Parse entries from tabular data
    entries = _parse_bank_statement_lines(lines)

    return {
        "bankName": bank_name,
        "period": period,
        "openingBalance": round(opening_balance, 2),
        "closingBalance": round(closing_balance, 2),
        "entries": entries[:100],
        "totalEntries": len(entries),
        "extractionMethod": method,
        "extractedText": all_text[:2000],  # preview for user debugging
    }


def _extract_bank_name(lines: list[str]) -> str:
    """Extract bank name from the first few lines of the statement.
    Supports 30+ Nepali bank names plus generic detection."""
    bank_keywords = [
        "everest bank", "nabil bank", "global ime", "global i.m.e.", "himalayan bank",
        "siddhartha bank", "prabhu bank", "sanima bank", "machhapuchhre",
        "kumari bank", "nepal investment", "nepal investment bank", "nepal bangladesh",
        "nepal bangladesh bank", "laxmi bank", "citizens bank", "century bank",
        "prime bank", "nmb bank", "agriculture development", "rastriya banijya",
        "nic asia", "nic asia bank", "bank of kathmandu", "nepal sbi",
        "sunrise bank", "muktinath bank", "janaata bank", "janata bank",
        "kamana sew a", "kamana sewa", "saptakoshi bank", "nepal finance",
        "civil bank", "nepal bank", "sanalife insurance",
    ]
    for line in lines[:20]:
        lower = line.lower().strip()
        for keyword in bank_keywords:
            if keyword in lower:
                return line.strip()[:60]
    # Fallback: look for "BANK" or "Bank" in header
    for line in lines[:10]:
        if re.search(r"\bbank\b", line, re.I):
            return line.strip()[:60]
    return ""


def _extract_period(lines: list[str]) -> str:
    """Extract statement period — handles English months, BS dates, and various formats."""
    period_patterns = [
        # English: "For the month of Jan 2025", "Period: Jan 2025 to Mar 2025"
        r"(?:period|from|statement\s*(?:period|from|date)|for\s*(?:the\s*)?(?:month|period))\s*:?\s*([A-Za-z]+\s+\d{4})(?:\s*(?:-|to)\s*([A-Za-z]+\s+\d{4}))?",
        # BS date range: 2081/10/15 - 2081/11/14
        r"(\d{4}[-/]\d{1,2}[-/]\d{1,2})\s*(?:-|to)\s*(\d{4}[-/]\d{1,2}[-/]\d{1,2})",
        # AD date range: 01/01/2025 - 31/01/2025
        r"(\d{2}[-/]\d{2}[-/]\d{4})\s*(?:-|to)\s*(\d{2}[-/]\d{2}[-/]\d{4})",
        # Single month/year: "Jan 2025" or "January 2025"
        r"(?:for\s+)?([A-Z][a-z]{2,}\s+\d{4})",
    ]
    for line in lines[:25]:
        for pattern in period_patterns:
            match = re.search(pattern, line, re.I)
            if match:
                groups = [g for g in match.groups() if g]
                if len(groups) >= 2:
                    return f"{groups[0].strip()} - {groups[1].strip()}"
                return groups[0].strip()
    return ""


def _extract_opening_balance(lines: list[str]) -> float:
    """Extract opening balance from statement header or first entry."""
    # Try explicit "Opening Balance" label
    for line in lines[:35]:
        lower = line.lower()
        if "opening" in lower or "open" in lower or "op bal" in lower:
            values = _amount_values(line)
            if values:
                return values[-1]
    # Fallback: first line with a date + numeric value near the top
    date_pattern = re.compile(r"\d{1,4}[-/]\d{1,2}[-/]\d{1,4}")
    for line in lines[:15]:
        if date_pattern.search(line):
            values = _amount_values(line)
            if values:
                return values[-1]
    return 0.0


def _extract_closing_balance(lines: list[str]) -> float:
    """Extract closing balance from statement footer or last entry."""
    # Try explicit "Closing Balance" label
    for line in reversed(lines):
        lower = line.lower()
        if "closing" in lower or "close" in lower or "cl bal" in lower:
            values = _amount_values(line)
            if values:
                return values[-1]
    # Fallback: look for "Balance" in the last few lines
    for line in reversed(lines[-10:]):
        lower = line.lower()
        if "balance" in lower:
            values = _amount_values(line)
            if values:
                return values[-1]
    return 0.0


def _amount_values(line: str) -> list[float]:
    """Extract all numeric money values from a line.
    Handles: NPR 1,234.56 | Rs. 1234 | 1,234.56 | (1,234.56) for negatives.
    Filters out short digit sequences (years, phone numbers) that aren't amounts."""
    values = []
    # Handle parenthesized negative amounts: (1,234.56) → -1234.56
    # Filter out short numbers (years, page numbers) that aren't amounts
    for match in re.findall(r"\(\s*[0-9][0-9,\.]{2,}(?:\.\d{1,2})\s*\)", line):
        try:
            val = float(match.replace("(", "").replace(")", "").replace(",", "").replace(" ", "").strip())
            # Skip short digit sequences that look like years (2025) or page numbers
            if abs(val) < 10 or abs(val) > 1000000000:
                continue
            values.append(-val)
        except ValueError:
            pass
    # Handle normal positive amounts — require either a decimal or 5+ digit bare integer
    for match in re.findall(r"(?:NPR|Rs\.?|रू)?\s*([0-9][0-9,\.]*)", line):
        try:
            clean = match.replace(",", "")
            val = float(clean)
            # Skip improbable amounts & short digit sequences (years, dates, phone numbers)
            if val > 1000000000:
                continue
            if '.' not in clean and len(clean) <= 4:
                continue  # looks like a year, date, or phone chunk
            values.append(val)
        except ValueError:
            pass
    return values


def _normalize_date(raw_date: str) -> str:
    """Normalize various date formats to yyyy-mm-dd."""
    date = raw_date.replace("/", "-").replace(".", "-")
    parts = date.split("-")
    if len(parts) != 3:
        return raw_date
    try:
        if len(parts[0]) == 4:
            # yyyy-mm-dd or yyyy-dd-mm (assume yyyy-mm-dd for AD)
            return f"{int(parts[0]):04d}-{int(parts[1]):02d}-{int(parts[2]):02d}"
        elif len(parts[2]) == 4:
            # dd-mm-yyyy → yyyy-mm-dd (Nepali bank standard)
            return f"{int(parts[2]):04d}-{int(parts[1]):02d}-{int(parts[0]):02d}"
        else:
            # 2-digit year or ambiguous
            return f"{int(parts[0]):04d}-{int(parts[1]):02d}-{int(parts[2]):02d}"
    except ValueError:
        return raw_date


def _parse_bank_statement_lines(lines: list[str]) -> list[dict[str, Any]]:
    """
    Parse bank statement text lines into structured entries.
    Handles numerous Nepali bank statement formats:
    - Separate Debit/Credit columns
    - Single amount column with Dr/Cr type
    - Withdrawal/Deposit columns
    - Naration + Debit + Credit (some banks list description on the line before amounts)
    - Multi-row entries (description continued on next line)
    """
    entries: list[dict[str, Any]] = []
    
    date_pattern = re.compile(r"\d{1,4}[-/]\d{1,2}[-/]\d{1,4}")
    
    # Detect the statement layout by examining column headers
    # Common header patterns in Nepali bank statements
    header_keywords = {
        "date": ["date", "transaction date", "txn date", "posting date", "value date"],
        "particulars": ["particulars", "description", "narration", "details", "transaction details"],
        "debit": ["debit", "withdrawal", "with drawal", "dr"],
        "credit": ["credit", "deposit", "cr"],
        "balance": ["balance"],
        "chq": ["cheque", "chq", "cheque no", "ref"],
    }
    
    # Determine if this format uses separate debit/credit columns
    # by scanning column header lines
    has_separate_dc_columns = False
    column_scan_lines = [l.lower() for l in lines[:min(15, len(lines))]]
    for scan_line in column_scan_lines:
        has_debit_header = any(kw in scan_line for kw in header_keywords["debit"])
        has_credit_header = any(kw in scan_line for kw in header_keywords["credit"])
        if has_debit_header and has_credit_header:
            has_separate_dc_columns = True
            break
    
    # Skip header lines (bank name, address, column labels)
    skip_keywords = ["bank", "limited", "branch", "statement", "page", "account",
                     "opening", "closing", "date", "particulars", "description",
                     "debit", "credit", "withdrawal", "deposit", "balance",
                     "chq", "cheque", "ref", "narration", "dr", "cr",
                     "address", "phone", "email", "swift", "printed",
                     "continue", "contd", "page"]
    
    i = 0
    while i < len(lines):
        line = lines[i]
        lower = line.lower()
        
        # Check if this line looks like a column header
        words = lower.split()
        if len(words) >= 3:
            header_word_count = sum(1 for w in words if len(w) > 2)
            matching_keywords = sum(1 for w in words if len(w) > 2 and any(kw in w for kw in skip_keywords))
            if header_word_count >= 3 and matching_keywords >= header_word_count - 1:
                i += 1
                continue
        
        # Skip lines without dates (data rows should start with a date)
        has_date = bool(date_pattern.search(line[:25]))
        
        if not has_date:
            i += 1
            continue
        
        # Try to parse this as a data row
        entry = _parse_data_line(line, lines, i, date_pattern, has_separate_dc_columns)
        if entry:
            entries.append(entry)
        i += 1
    
    return entries


def _parse_data_line(line: str, all_lines: list[str], idx: int, date_pattern: re.Pattern, has_separate_dc: bool = False) -> dict[str, Any] | None:
    """
    Parse a single line of bank statement into an entry.
    Returns None if the line doesn't contain entry data.
    """
    lower = line.lower()
    
    # Skip summary/footer lines
    if any(w in lower for w in ["total", "opening", "closing", "balance as per", 
                                  "transaction count", "grand total", "page",
                                  "continued", "contd", "statement ended",
                                  "end of statement", "--- page"]):
        return None
    
    # Extract date from the first portion of the line
    date_match = date_pattern.search(line[:25])
    if not date_match:
        return None
    raw_date = date_match.group()
    normalized_date = _normalize_date(raw_date)
    
    # Extract all numeric amounts from the line
    amounts = _amount_values(line)
    
    # Parse type and amount
    entry_type = "debit"  # default
    amount = 0.0
    
    if has_separate_dc and len(amounts) >= 2:
        # Separate debit/credit columns
        # Debit is typically first amount, credit is second, balance is third (if present)
        if len(amounts) >= 3:
            # Has balance column: debit | credit | balance OR credit | debit | balance
            if any(kw in lower for kw in ["dr", "debit", "withdrawal"]):
                amount = amounts[0]
                entry_type = "debit"
            elif any(kw in lower for kw in ["cr", "credit", "deposit"]):
                amount = amounts[0]
                entry_type = "credit"
            else:
                # Infer: which column has a non-zero value?
                if amounts[0] > 0 and amounts[1] == 0:
                    amount = amounts[0]; entry_type = "debit"
                elif amounts[1] > 0 and amounts[0] == 0:
                    amount = amounts[1]; entry_type = "credit"
                else:
                    amount = amounts[0] if amounts[0] > 0 else amounts[1]
                    entry_type = "debit" if amounts[0] > 0 else "credit"
        elif len(amounts) == 2:
            # Two columns: debit + credit (no balance)
            if amounts[0] > 0 and amounts[1] == 0:
                amount = amounts[0]; entry_type = "debit"
            elif amounts[1] > 0 and amounts[0] == 0:
                amount = amounts[1]; entry_type = "credit"
            else:
                amount = amounts[0] if amounts[0] > 0 else amounts[1]
                entry_type = "debit" if amounts[0] > 0 else "credit"
    else:
        # Single amount column with type indicator or amount + balance
        entry_type = "debit"
        if re.search(r"\bcr\b|\bcredit\b|deposit", lower):
            entry_type = "credit"
        elif re.search(r"\bdr\b|\bdebit\b|withdrawal", lower):
            entry_type = "debit"
        
        if amounts:
            if len(amounts) >= 3:
                # Common: some descriptions, transaction amount, then balance
                # Try to identify transaction amount vs balance
                # Transaction amounts are typically smaller than balance accumulation
                # Use second-to-last as transaction if format is: desc amt1 amt2 balance
                amount = amounts[-2]
            elif len(amounts) == 2:
                # amount + balance
                # If one is clearly a running balance (growing), it's the balance
                # For debit transactions, the balance decreases
                amount = amounts[0]
            else:
                amount = amounts[0]
    
    # Skip zero-amount lines (likely just balance lines or headers)
    if amount == 0:
        return None
    
    # Try to find reference number (cheque number, transaction ID, etc.)
    ref = ""
    ref_patterns = [
        r"(?:REF|Ref|ref|CHQ|Chq|chq|Cheque|cheque)[.:]?\s*([A-Za-z0-9/-]+)",
        r"(?:Txn|TXN|txn)[.:]?\s*(?:ID|id|No|no|#)?\s*([A-Za-z0-9/-]+)",
        r"(?:Transfer|transfer|TRF)[.:]?\s*([A-Za-z0-9/-]+)",
    ]
    for pattern in ref_patterns:
        ref_match = re.search(pattern, line)
        if ref_match:
            ref = ref_match.group(1)[:20]
            break
    
    # Extract description (everything between date and the amounts, minus noise)
    date_end = date_match.end()
    desc_text = line[date_end:].strip()
    # Remove known numeric noise and keywords from description
    description = re.sub(r"(?:NPR|Rs\.?)?\s*[0-9][0-9,]*(?:\.\d+)?", "", desc_text).strip()
    description = re.sub(r"\b(?:Dr|Cr|DR|CR)\b", "", description).strip()
    description = re.sub(r"\s{2,}", " ", description).strip()[:100]
    
    if not description:
        description = "Bank transaction"
    
    return {
        "date": normalized_date,
        "description": description,
        "amount": round(abs(amount), 2),
        "type": entry_type,
        "reference": ref,
    }

# ── IMPORT BANK STATEMENT ────────────────────────────────────────────
def import_bank_statement(ws, payload):
    """Import a bank statement for reconciliation."""
    entries = payload.get("entries", [])
    if not entries:
        raise AppError(400, "At least one bank statement entry required.")
    statement_id = _make_id("STM")
    doc = {
        "workspaceId": ws,
        "statementId": statement_id,
        "bankAccountId": payload.get("bankAccountId", ""),
        "bankAccountName": payload.get("bankAccountName", ""),
        "statementPeriod": payload.get("statementPeriod", ""),
        "openingBalance": float(payload.get("openingBalance", 0)),
        "closingBalance": float(payload.get("closingBalance", 0)),
        "entries": entries,
        "status": "Imported",
        "matchedCount": 0,
        "unmatchedCount": len(entries),
        "difference": 0.0,
        "importedAt": _now(),
        "createdAt": _now(), "updatedAt": _now(),
    }
    collection("bank_statements").insert_one(doc)
    return strip_mongo_id(doc)

def list_bank_statements(ws, page=1, page_size=50):
    q = {"workspaceId": ws}
    total = collection("bank_statements").count_documents(q)
    offset = (page - 1) * page_size
    rows = list(collection("bank_statements").find(q).sort("importedAt", -1).skip(offset).limit(page_size))
    return {
        "statements": [strip_mongo_id(s) for s in rows],
        "pagination": {
            "page": page,
            "pageSize": page_size,
            "total": total,
            "totalPages": max(1, (total + page_size - 1) // page_size) if total else 0,
            "hasNext": offset + page_size < total,
            "hasPrevious": page > 1,
        },
    }

def get_bank_statement(ws, statement_id):
    s = collection("bank_statements").find_one({"workspaceId": ws, "statementId": statement_id})
    if not s:
        raise AppError(404, "Bank statement not found.")
    return strip_mongo_id(s)

def delete_bank_statement(ws, statement_id):
    collection("bank_statements").delete_one({"workspaceId": ws, "statementId": statement_id})
    return {"ok": True}

# ── RECONCILE ────────────────────────────────────────────────────────
def reconcile_statement(ws, statement_id):
    """Auto-reconcile bank statement with journal entries."""
    statement = get_bank_statement(ws, statement_id)
    # Get journal entries for cash/bank accounts
    accounts = list(collection("accounts").find({"workspaceId": ws, "active": True}))
    bank_accts = [a for a in accounts if a.get("groupSlug") == "current_assets" and
                  any(kw in a.get("name", "").lower() for kw in ["bank", "cash"])]
    bank_acct_ids = [a["accountId"] for a in bank_accts]
    entries = list(collection("journal_entries").find({
        "workspaceId": ws,
        "lines.accountId": {"$in": bank_acct_ids}
    }).sort("date", 1))
    
    statement_entries = list(statement.get("entries", []))
    matched = []
    unmatched_bank = []
    unmatched_book = []
    
    for se in statement_entries:
        se_amt = float(se.get("amount", 0))
        se_date = str(se.get("date", ""))[:10]
        se_type = se.get("type", "").lower()
        found = False
        for je in entries:
            for line in je.get("lines", []):
                if line.get("accountId") not in bank_acct_ids:
                    continue
                je_amt = float(line.get("debit", 0)) + float(line.get("credit", 0))
                je_date = str(je.get("date", ""))[:10]
                if abs(je_amt - se_amt) < 0.01 and abs((datetime.fromisoformat(je_date) - datetime.fromisoformat(se_date)).days) <= 3:
                    matched.append({"statementEntry": strip_mongo_id(se), "journalEntry": strip_mongo_id(je), "journalId": je.get("journalId", "")})
                    found = True
                    break
        if not found:
            unmatched_bank.append(se)
    
    book_used_ids = {m["journalId"] for m in matched}
    for je in entries:
        if je.get("journalId", "") not in book_used_ids:
            unmatched_book.append({
                "journalId": je.get("journalId", ""),
                "date": je.get("date", ""),
                "memo": je.get("memo", ""),
                "totalDebit": je.get("totalDebit", 0),
                "totalCredit": je.get("totalCredit", 0),
            })
    
    # Calculate difference
    book_balance = sum(float(a.get("currentBalance", 0)) for a in bank_accts)
    stmt_balance = float(statement.get("closingBalance", 0))
    difference = book_balance - stmt_balance
    
    result = {
        "statementId": statement_id,
        "statementPeriod": statement.get("statementPeriod", ""),
        "bankAccountName": statement.get("bankAccountName", ""),
        "bookBalance": round(book_balance, 2),
        "statementBalance": round(stmt_balance, 2),
        "difference": round(difference, 2),
        "matchedCount": len(matched),
        "unmatchedBankCount": len(unmatched_bank),
        "unmatchedBookCount": len(unmatched_book),
        "matched": matched[:50],
        "unmatchedBankEntries": unmatched_bank[:50],
        "unmatchedBookEntries": unmatched_book[:50],
        "isReconciled": abs(difference) < 0.01 and len(unmatched_bank) == 0 and len(unmatched_book) == 0,
        "reconciledAt": _now(),
    }
    # Update statement status
    collection("bank_statements").update_one(
        {"statementId": statement_id},
        {"$set": {
            "status": "Reconciled" if result["isReconciled"] else "Partially Reconciled",
            "matchedCount": len(matched),
            "unmatchedCount": len(unmatched_bank) + len(unmatched_book),
            "difference": round(difference, 2),
            "lastReconciledAt": _now(),
        }}
    )
    return result

# ── MANUAL MATCH ─────────────────────────────────────────────────────
def manual_match(ws, statement_id, statement_entry_idx, journal_id):
    """Manually match a bank statement entry to a journal entry."""
    statement = get_bank_statement(ws, statement_id)
    entries = list(statement.get("entries", []))
    if statement_entry_idx < 0 or statement_entry_idx >= len(entries):
        raise AppError(400, "Invalid statement entry index.")
    je = collection("journal_entries").find_one({"workspaceId": ws, "journalId": journal_id})
    if not je:
        raise AppError(404, "Journal entry not found.")
    # Store manual match
    manual_matches = statement.get("manualMatches", [])
    manual_matches.append({"statementIdx": statement_entry_idx, "journalId": journal_id, "matchedAt": _now()})
    collection("bank_statements").update_one(
        {"statementId": statement_id},
        {"$set": {"manualMatches": manual_matches, "updatedAt": _now()}}
    )
    return {"ok": True, "message": "Entry matched successfully."}

# ── RECONCILIATION SUMMARY ──────────────────────────────────────────
def reconciliation_summary(ws):
    """Get summary of all reconciliations."""
    result = list_bank_statements(ws, page_size=1000)
    statements = result["statements"]
    total_reconciled = sum(1 for s in statements if s.get("status") == "Reconciled")
    total_partial = sum(1 for s in statements if s.get("status") == "Partially Reconciled")
    total_pending = sum(1 for s in statements if s.get("status") == "Imported")
    return {
        "totalStatements": len(statements),
        "reconciled": total_reconciled,
        "partiallyReconciled": total_partial,
        "pending": total_pending,
        "recentStatements": statements[:5],
    }
