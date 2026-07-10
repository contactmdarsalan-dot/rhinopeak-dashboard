with open('rhinopeak-dashboard/frontend/src/components/pages/InventoryPage.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

old = '    costPrice: product.costPrice,\n    costPerUnit: product.costPrice,'
new = '    costPerUnit: product.costPrice,'

if old in content:
    content = content.replace(old, new, 1)
    print('Removed costPrice row, keeping costPerUnit')
else:
    print('FAILED: Could not find target pattern')
    # Try alternative: just the costPrice line without costPerUnit after it
    alt = '    costPrice: product.costPrice,\n    costPerUnit: product.costPrice'
    if alt in content:
        content = content.replace(alt, '    costPerUnit: product.costPrice', 1)
        print('Removed costPrice row (alt match)')
    else:
        print('Pattern not found')

with open('rhinopeak-dashboard/frontend/src/components/pages/InventoryPage.tsx', 'w', encoding='utf-8') as f:
    f.write(content)
