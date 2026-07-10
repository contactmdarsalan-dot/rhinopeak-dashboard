with open('rhinopeak-dashboard/frontend/src/lib/store/slices/dataSlice.ts', 'r', encoding='utf-8') as f:
    content = f.read()

changes = []

# 1. Add costPerUnit to StockMovementInput
old1 = """  note: string;
  supplier?: string;
}"""
new1 = """  note: string;
  supplier?: string;
  costPerUnit?: number;
}"""

if old1 in content:
    content = content.replace(old1, new1, 1)
    changes.append('Added costPerUnit to StockMovementInput')
else:
    changes.append('FAILED: StockMovementInput not found')

# 2. Update recordStockMovement to pass costPerUnit
old2 = """      supplier: input.supplier,
    };

    set({"""
new2 = """      supplier: input.supplier,
      costPerUnit: input.costPerUnit,
    };

    set({"""

if old2 in content:
    content = content.replace(old2, new2, 1)
    changes.append('Updated recordStockMovement to pass costPerUnit')
else:
    changes.append('FAILED: recordStockMovement supplier line not found')

with open('rhinopeak-dashboard/frontend/src/lib/store/slices/dataSlice.ts', 'w', encoding='utf-8') as f:
    f.write(content)

for c in changes:
    print(c)
