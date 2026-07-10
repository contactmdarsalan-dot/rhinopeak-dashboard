with open('rhinopeak-dashboard/frontend/src/components/pages/InventoryPage.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

changes = []

# 1. Update submitMovement to pass costPerUnit
old1 = """      supplier: movementReason === 'Stock In' ? (movementSupplier || undefined) : undefined,
    });"""
new1 = """      supplier: movementReason === 'Stock In' ? (movementSupplier || undefined) : undefined,
      costPerUnit: movementReason === 'Stock In' ? (movementCostPerUnit || undefined) : undefined,
    });"""

if old1 in content:
    content = content.replace(old1, new1, 1)
    changes.append('Updated submitMovement to pass costPerUnit')
else:
    changes.append('FAILED: submitMovement costPerUnit wiring')

# 2. Add reset of movementCostPerUnit on successful submit
old2 = """      setMovementSupplier('');
    }"""
new2 = """      setMovementSupplier('');
      setMovementCostPerUnit(0);
    }"""

if old2 in content:
    content = content.replace(old2, new2, 1)
    changes.append('Added reset of movementCostPerUnit on submit')
else:
    changes.append('FAILED: submit movementCostPerUnit reset')

# 3. Update onClose to reset movementCostPerUnit
old3 = """onClose={() => { setShowMovementModal(false); setMovementSupplier(""); }}"""
new3 = """onClose={() => { setShowMovementModal(false); setMovementSupplier(""); setMovementCostPerUnit(0); }}"""

if old3 in content:
    content = content.replace(old3, new3, 1)
    changes.append('Updated onClose to reset movementCostPerUnit')
else:
    changes.append('FAILED: onClose movementCostPerUnit reset')

# 4. Update Cancel button to reset movementCostPerUnit
old4 = """                setShowMovementModal(false);
                setMovementSupplier('');
              }}>{tx('Cancel')}</Button>"""
new4 = """                setShowMovementModal(false);
                setMovementSupplier('');
                setMovementCostPerUnit(0);
              }}>{tx('Cancel')}</Button>"""

if old4 in content:
    content = content.replace(old4, new4, 1)
    changes.append('Updated Cancel button to reset movementCostPerUnit')
else:
    changes.append('FAILED: Cancel button movementCostPerUnit reset')

# 5. Add cost per unit field in the modal (after supplier field, before Cancel button)
# Find the supplier field section and add cost price after it
old5 = """            {/* Supplier field - only shown for Stock In */}
            {movementReason === 'Stock In' && (
              <Field label={tx('Supplier (optional)')} hint={tx('Track which supplier this stock came from')}>
                <select value={movementSupplier} onChange={(e) => setMovementSupplier(e.target.value)} style={controlStyle}>
                  <option value="">{tx('-- Select supplier --')}</option>
                  {suppliers.map((s) => <option key={s.id} value={s.name}>{s.name}</option>)}
                </select>
              </Field>
            )}"""
new5 = """            {/* Supplier & Cost Price fields - only shown for Stock In */}
            {movementReason === 'Stock In' && (
              <>
                <Field label={tx('Supplier (optional)')} hint={tx('Track which supplier this stock came from')}>
                  <select value={movementSupplier} onChange={(e) => setMovementSupplier(e.target.value)} style={controlStyle}>
                    <option value="">{tx('-- Select supplier --')}</option>
                    {suppliers.map((s) => <option key={s.id} value={s.name}>{s.name}</option>)}
                  </select>
                </Field>
                <Field label={tx('Cost per unit')} hint={tx('Optional. Affects stock valuation & avg cost')}>
                  <input type="number" min={0} step={0.01} inputMode="decimal" value={movementCostPerUnit} onChange={(e) => setMovementCostPerUnit(Math.max(0, Number(e.target.value)))} style={controlStyle} placeholder="0.00" />
                </Field>
              </>
            )}"""

if old5 in content:
    content = content.replace(old5, new5, 1)
    changes.append('Added cost per unit field to stock movement modal')
else:
    changes.append('FAILED: cost per unit modal field')

# 6. Update stockBatchesBySupplier to use costPerUnit from stock-in movements
old6 = """    // Merge stock-in movements into the supplier map
    for (const mov of stockInMovements) {
      const existing = supplierMap.get(mov.supplier!);
      // Manual stock-ins don't track cost at movement level
      if (existing) {
        existing.totalQty += mov.delta;
        existing.count += 1;
      } else {
        supplierMap.set(mov.supplier!, {
          totalQty: mov.delta,
          totalCost: 0,
          totalAmount: 0,
          count: 1,
          latestDate: mov.createdAt.slice(0, 10),
        });
      }
    }"""
new6 = """    // Merge stock-in movements into the supplier map
    for (const mov of stockInMovements) {
      const existing = supplierMap.get(mov.supplier!);
      const cost = mov.costPerUnit ?? 0;
      if (existing) {
        existing.totalQty += mov.delta;
        existing.totalCost += mov.delta * cost;
        existing.totalAmount += mov.delta * cost;
        existing.count += 1;
      } else {
        supplierMap.set(mov.supplier!, {
          totalQty: mov.delta,
          totalCost: mov.delta * cost,
          totalAmount: mov.delta * cost,
          count: 1,
          latestDate: mov.createdAt.slice(0, 10),
        });
      }
    }"""

if old6 in content:
    content = content.replace(old6, new6, 1)
    changes.append('Updated stockBatchesBySupplier to use costPerUnit')
else:
    changes.append('FAILED: stockBatchesBySupplier costPerUnit merge')

with open('rhinopeak-dashboard/frontend/src/components/pages/InventoryPage.tsx', 'w', encoding='utf-8') as f:
    f.write(content)

for c in changes:
    print(c)
