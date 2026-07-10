with open('rhinopeak-dashboard/frontend/src/components/pages/InventoryPage.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

changes = []

# 1. Add movementCostPerUnit state
old1 = "const [movementSupplier, setMovementSupplier] = useState('');"
new1 = "const [movementSupplier, setMovementSupplier] = useState('');\n  const [movementCostPerUnit, setMovementCostPerUnit] = useState(0);"

if old1 in content:
    content = content.replace(old1, new1, 1)
    changes.append('Added movementCostPerUnit state')
else:
    changes.append('FAILED: movementSupplier state not found')

with open('rhinopeak-dashboard/frontend/src/components/pages/InventoryPage.tsx', 'w', encoding='utf-8') as f:
    f.write(content)

for c in changes:
    print(c)
