import sys
DS = r"C:/My Files/Projects/RhinoPeak Business Dashboard/rhinopeak-dashboard/frontend/src/lib/store/slices/dataSlice.ts"

def rf(p):
    with open(p, "r", encoding="utf-8", errors="replace") as f:
        return f.read()

def wf(p, c):
    with open(p, "w", encoding="utf-8") as f:
        f.write(c)

c = rf(DS)

# Find generateSampleData
gsd = "generateSampleData: () => {"
gsd_idx = c.find(gsd)
if gsd_idx < 0:
    print("ERROR: generateSampleData not found")
    sys.exit(1)

# Read the 11 actions from file and insert
actions = rf("all_11_actions.txt")
c = c[:gsd_idx] + actions + c[gsd_idx:]
wf(DS, c)
print("Done. Inserted", len(actions), "chars before generateSampleData")
