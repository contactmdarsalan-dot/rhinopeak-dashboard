import sys

DS = "C:/My Files/Projects/RhinoPeak Business Dashboard/rhinopeak-dashboard/frontend/src/lib/store/slices/dataSlice.ts"

def rf(p):
    with open(p, "r", encoding='utf-8', errors='replace') as f:
        return f.read()

def wf(p, c):
    with open(p, "w", encoding='utf-8') as f:
        f.write(c)

c = rf(DS)
print(f'File read OK, len={len(c)}')
changes = 0

old_cn = rf("old_creditnote.txt")
new_cn = rf("new_creditnote.ts.txt")
print(f'old_cn len={len(old_cn)}, new_cn len={len(new_cn)}')
print(f'old_cn in c: {old_cn in c}')

if old_cn in c:
    c = c.replace(old_cn, new_cn, 1)
    changes += 1
    print("Step 1: recordCreditNote replaced")
else:
    print("ERROR: old_creditnote.txt not found in dataSlice.ts")
    print("First 50 chars of old_cn:", repr(old_cn[:50]))
    # Search for partial match
    idx = c.find(old_cn[:50])
    print(f'Partial match at idx {idx}')
    
old_dn = rf("old_debitnote.txt")
new_dn = rf("new_debitnote.ts.txt")
print(f'old_dn len={len(old_dn)}, new_dn len={len(new_dn)}')
print(f'old_dn in c: {old_dn in c}')

if old_dn in c:
    c = c.replace(old_dn, new_dn, 1)
    changes += 1
    print("Step 2: recordDebitNote replaced")
else:
    print("ERROR: old_debitnote.txt not found in dataSlice.ts")

wf(DS, c)
print(f'Done. {changes} changes made.')
