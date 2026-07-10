import sys

DS = "C:/My Files/Projects/RhinoPeak Business Dashboard/rhinopeak-dashboard/frontend/src/lib/store/slices/dataSlice.ts"

def rf(p):
    with open(p, "r") as f:
        return f.read()

def wf(p, c):
    with open(p, "w") as f:
        f.write(c)

c = rf(DS)
changes = 0

old_cn = rf("old_creditnote.txt")
new_cn = rf("new_creditnote.ts.txt")
if old_cn in c:
    c = c.replace(old_cn, new_cn, 1)
    changes += 1
    print("Step 1: recordCreditNote replaced")
else:
    print("ERROR: old_creditnote.txt not found in dataSlice.ts")
    
old_dn = rf("old_debitnote.txt")
new_dn = rf("new_debitnote.ts.txt")
if old_dn in c:
    c = c.replace(old_dn, new_dn, 1)
    changes += 1
    print("Step 2: recordDebitNote replaced")
else:
    print("ERROR: old_debitnote.txt not found in dataSlice.ts")

wf(DS, c)
print(f"Done. {changes} changes made.")
