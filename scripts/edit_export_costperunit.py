with open('rhinopeak-dashboard/frontend/src/components/pages/InventoryPage.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

old = '    costPrice: product.costPrice,\n    supplier: product.supplier,'
new = '    costPrice: product.costPrice,\n    costPerUnit: product.costPrice,\n    supplier: product.supplier,'

if old in content:
    content = content.replace(old, new, 1)
    print('Added costPerUnit to exportRows')
else:
    print('FAILED: Could not find target in exportRows')

with open('rhinopeak-dashboard/frontend/src/components/pages/InventoryPage.tsx', 'w', encoding='utf-8') as f:
    f.write(content)
