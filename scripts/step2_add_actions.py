import sys

DS = "C:/My Files/Projects/RhinoPeak Business Dashboard/rhinopeak-dashboard/frontend/src/lib/store/slices/dataSlice.ts"

def rf(p):
    with open(p, "r", encoding='utf-8', errors='replace') as f:
        return f.read()

def wf(p, c):
    with open(p, "w", encoding='utf-8') as f:
        f.write(c)

c = rf(DS)

# Read the new actions files
new_actions_4 = rf("new_actions.ts.txt")
new_actions_7 = rf("new_actions_remaining.ts.txt")

# Find the insertion point before generateSampleData
gsd_marker = "generateSampleData: () => {"
gsd_idx = c.find(gsd_marker)
if gsd_idx < 0:
    print("ERROR: generateSampleData not found")
    sys.exit(1)

# Combine all new actions
all_new_actions = new_actions_4.strip() + "

" + new_actions_7.strip() + "

  "

# Insert before generateSampleData
c = c[:gsd_idx] + all_new_actions + c[gsd_idx:]

wf(DS, c)
print(f"Actions added before generateSampleData at index {gsd_idx}")
print(f"Inserted {len(all_new_actions)} chars of new actions")
