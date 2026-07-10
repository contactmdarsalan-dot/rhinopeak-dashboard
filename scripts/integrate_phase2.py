import sys

DATA_SLICE = r'C:\My Files\Projects\RhinoPeak Business Dashboard\rhinopeak-dashboard\frontend\src\lib\store\slices\dataSlice.ts'

with open(DATA_SLICE, 'r', encoding='utf-8') as f:
    content = f.read()

changes = 0

# ===== Step 1: Add new interface declarations =====
new_decls = r'''  recordCreditExpense: (vendor: string, category: string, amount: number, taxAmount: number, date: string, note: string) => boolean;
  recordFixedAssetPurchase: (assetName: string, amount: number, date: string, isCredit: boolean, note: string) => boolean;
  recordFullCreditNote: (saleId: string, amount: number, reason: string, returnItems: Array<{productId: string; qty: number; costPrice: number}>) => boolean;
  recordFullDebitNote: (purchaseId: string, amount: number, reason: string, returnItems: Array<{productId: string; qty: number; costPrice: number}>) => boolean;
  recordCapitalIntroduction: (amount: number, date: string, note: string) => boolean;
  recordOwnerDrawings: (amount: number, date: string, note: string) => boolean;
  postInterestAccrual: (amount: number, note: string, date: string) => boolean;
  postGeneralAccrual: (expenseName: string, amount: number, date: string) => boolean;
  recordLoanReceived: (amount: number, fromParty: string, date: string, note: string) => boolean;
  recordLoanPayment: (principalAmount: number, interestAmount: number, loanParty: string, date: string, note: string) => boolean;
  recordBadDebt: (customerName: string, amount: number, date: string, note: string) => boolean;
  recordPrepayment: (expenseName: string, amount: number, date: string, note: string) => boolean;
'''

old_iface = '
  generateSampleData: () => void;'
if old_iface in content and 'recordCreditExpense' not in content:
    content = content.replace(old_iface, new_decls + old_iface, 1)
    changes += 1
    print('Step 1: Interface declarations added')
else:
    print('Step 1: Interface already has declarations, skipping')

with open(DATA_SLICE, 'w', encoding='utf-8') as f:
    f.write(content)

print(f'Total changes made: {changes}')
print('File written successfully')
