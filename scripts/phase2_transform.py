import sys

DATA_SLICE = r"C:\My Files\Projects\RhinoPeak Business Dashboard\rhinopeak-dashboard\frontend\src\lib\store\slices\dataSlice.ts"

with open(DATA_SLICE, 'r', encoding='utf-8') as f:
    content = f.read()

changes = 0

# 1. Add journal helper functions after reverseJournalEntry
idx = content.find('export function reverseJournalEntry(')
if idx > 0 and 'journalFromCreditExpense' not in content:
    helpers = open(r"C:\My Files\Projects\RhinoPeak Business Dashboard\scripts\helpers_b64.txt", 'r').read().strip()
    helpers_code = base64.b64decode(helpers).decode('utf-8')
    content = content[:idx] + helpers_code + content[idx:]
    changes += 1
    print('Step 1: Helpers added')

# Write back
with open(DATA_SLICE, 'w', encoding='utf-8') as f:
    f.write(content)

print(f'Total changes: {changes}')
