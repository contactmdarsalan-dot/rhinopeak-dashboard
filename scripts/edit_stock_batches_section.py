with open('rhinopeak-dashboard/frontend/src/components/pages/InventoryPage.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

old = """              </div>

              {/* Purchase history grouped by supplier */}
              {productPurchaseGroups.length > 0 && ("""

new = """              </div>

              {/* Stock Batches section - purchases + stock-ins aggregated by supplier */}
              {stockBatchesBySupplier.length > 0 && (
                <div>
                  <p style={{ color: 'var(--text-muted)', fontSize: 10, textTransform: 'uppercase', fontWeight: 700, marginBottom: 8 }}>{tx('Stock Batches')}</p>
                  {stockBatchesBySupplier.map((batch) => (
                    <div key={batch.supplier} style={{ border: '1px solid var(--border-subtle)', borderRadius: 10, marginBottom: 8, overflow: 'hidden' }}>
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '10px 12px',
                        background: 'color-mix(in srgb, var(--accent) 6%, transparent)',
                        borderBottom: '1px solid var(--border-subtle)',
                      }}>
                        <Truck size={12} style={{ color: 'var(--accent)', flexShrink: 0 }} />
                        <span style={{ color: 'var(--text-primary)', fontSize: 12, fontWeight: 700 }}>{tx(batch.supplier)}</span>
                        <span style={{
                          marginLeft: 'auto',
                          fontSize: 10,
                          fontWeight: 700,
                          background: 'color-mix(in srgb, var(--accent) 12%, transparent)',
                          color: 'var(--accent)',
                          padding: '1px 6px',
                          borderRadius: 6,
                        }}>
                          {batch.count} {batch.count === 1 ? tx('batch') : tx('batches')}
                        </span>
                      </div>
                      <div style={{ padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ color: 'var(--text-secondary)', fontSize: 11 }}>{tx('Quantity')}</span>
                          <span style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: 13 }}>
                            {formatQuantity(batch.totalQty, selected.unit, settings.language)}
                          </span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ color: 'var(--text-secondary)', fontSize: 11 }}>{tx('Avg cost')}</span>
                          <span style={{ color: 'var(--text-primary)', fontWeight: 600, fontSize: 12 }}>
                            {formatCurrency(batch.avgUnitCost)}/{tx(selected.unit === 'pcs' ? 'unit' : selected.unit || 'unit')}
                          </span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ color: 'var(--text-secondary)', fontSize: 11 }}>{tx('Total cost')}</span>
                          <span style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: 12 }}>
                            {formatCurrency(batch.totalCost)}
                          </span>
                        </div>
                        {batch.percentage > 0 && (
                          <div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                              <span style={{ color: 'var(--text-muted)', fontSize: 10 }}>{tx('Share')}</span>
                              <span style={{ color: 'var(--text-muted)', fontSize: 10 }}>{batch.percentage.toFixed(1)}%</span>
                            </div>
                            <div style={{ width: '100%', height: 5, background: 'var(--border)', borderRadius: 999, overflow: 'hidden' }}>
                              <div style={{ width: `${batch.percentage}%`, height: '100%', background: 'var(--accent)', borderRadius: 999 }} />
                            </div>
                          </div>
                        )}
                        <div style={{ color: 'var(--text-muted)', fontSize: 10 }}>
                          {tx('Latest')}: {batch.latestDate}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Purchase history grouped by supplier */}
              {productPurchaseGroups.length > 0 && ("""

if old in content:
    content = content.replace(old, new, 1)
    print('Added Stock Batches section to details panel')
else:
    print('FAILED: Could not find insertion point for Stock Batches')

with open('rhinopeak-dashboard/frontend/src/components/pages/InventoryPage.tsx', 'w', encoding='utf-8') as f:
    f.write(content)
