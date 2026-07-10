import sys

DATA_SLICE = "C:\My Files\Projects\RhinoPeak Business Dashboard\rhinopeak-dashboard\frontend\src\lib\store\slices\dataSlice.ts"

with open(DATA_SLICE, 'r', encoding='utf-8') as f:
    content = f.read()

changes = 0

# ===== Step 1: Add new interface declarations before generateSampleData =====
new_decls = (
    "  recordCreditExpense: (vendor: string, category: string, amount: number, taxAmount: number, date: string, note: string) => boolean;\n"
    "  recordFixedAssetPurchase: (assetName: string, amount: number, date: string, isCredit: boolean, note: string) => boolean;\n"
    "  recordFullCreditNote: (saleId: string, amount: number, reason: string, returnItems: Array<{productId: string; qty: number; costPrice: number}>) => boolean;\n"
    "  recordFullDebitNote: (purchaseId: string, amount: number, reason: string, returnItems: Array<{productId: string; qty: number; costPrice: number}>) => boolean;\n"
    "  recordCapitalIntroduction: (amount: number, date: string, note: string) => boolean;\n"
    "  recordOwnerDrawings: (amount: number, date: string, note: string) => boolean;\n"
    "  postInterestAccrual: (amount: number, note: string, date: string) => boolean;\n"
    "  postGeneralAccrual: (expenseName: string, amount: number, date: string) => boolean;\n"
    "  recordLoanReceived: (amount: number, fromParty: string, date: string, note: string) => boolean;\n"
    "  recordLoanPayment: (principalAmount: number, interestAmount: number, loanParty: string, date: string, note: string) => boolean;\n"
    "  recordBadDebt: (customerName: string, amount: number, date: string, note: string) => boolean;\n"
    "  recordPrepayment: (expenseName: string, amount: number, date: string, note: string) => boolean;\n"
)

old_iface = "\n  generateSampleData: () => void;"
if old_iface in content and "recordCreditExpense" not in content:
    content = content.replace(old_iface, new_decls + old_iface, 1)
    changes += 1
    print("Step 1: Interface declarations added")
else:
    already = "recordCreditExpense" in content
    print(f"Step 1: Interface already has (found={already}), skipping")

with open(DATA_SLICE, 'w', encoding='utf-8') as f:
    f.write(content)

print(f"Total changes: {changes}")
