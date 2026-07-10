with open('rhinopeak-dashboard/frontend/src/components/pages/InventoryPage.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

# Find the existing downloadCsv call and the exportRows definition
# First, add exportHeaders constant right after exportRows

old_export = '''    maxStock: product.maxStock || 100,
  }));
'''

new_export = '''    maxStock: product.maxStock || 100,
  }));

  const exportHeaders: Record<string, string> = {
    id: 'ID',
    name: 'Name',
    sku: 'SKU',
    category: 'Category',
    unit: 'Unit',
    stock: 'Stock',
    reorderLevel: 'Reorder Level',
    price: 'Price',
    costPerUnit: 'Cost/Unit',
    supplier: 'Supplier',
    status: 'Status',
    productImage: 'Product Image',
    maxStock: 'Max Stock',
  };
'''

if old_export in content:
    content = content.replace(old_export, new_export, 1)
    print('Added exportHeaders constant')
else:
    print('FAILED: exportRows end not found')

# Now update the downloadCsv call to pass headers
old_download_call = "downloadCsv('rhinokhata-inventory.csv', exportRows)"
new_download_call = "downloadCsv('rhinokhata-inventory.csv', exportRows, exportHeaders)"

if old_download_call in content:
    content = content.replace(old_download_call, new_download_call, 1)
    print('Updated downloadCsv call to pass headers')
else:
    print('FAILED: downloadCsv call not found')

with open('rhinopeak-dashboard/frontend/src/components/pages/InventoryPage.tsx', 'w', encoding='utf-8') as f:
    f.write(content)
