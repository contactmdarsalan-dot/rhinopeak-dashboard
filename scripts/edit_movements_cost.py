with open('rhinopeak-dashboard/frontend/src/components/pages/InventoryPage.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

old = """                      <p style={{ color: 'var(--text-secondary)', fontSize: 12 }}>{tx(movement.note)}</p>
                    </div>
                  );
                }) : <p style={{ color: 'var(--text-muted)', fontSize: 12 }}>{tx('No movements recorded yet.')}</p>}
              </div>"""

new = """                      <p style={{ color: 'var(--text-secondary)', fontSize: 12 }}>{tx(movement.note)}</p>
                      {movement.costPerUnit ? (
                        <div style={{ display: 'flex', gap: 12, marginTop: 4, fontSize: 11 }}>
                          <span style={{ color: 'var(--text-muted)' }}>
                            {tx('Cost/unit')}: {formatCurrency(movement.costPerUnit)}
                          </span>
                          <span style={{ color: 'var(--text-muted)' }}>
                            {tx('Total')}: {formatCurrency(Math.abs(movement.delta) * movement.costPerUnit)}
                          </span>
                        </div>
                      ) : null}
                    </div>
                  );
                }) : <p style={{ color: 'var(--text-muted)', fontSize: 12 }}>{tx('No movements recorded yet.')}</p>}
              </div>"""

if old in content:
    content = content.replace(old, new, 1)
    print('Added cost per unit display in movement history')
else:
    print('FAILED: Could not find movement history section')

with open('rhinopeak-dashboard/frontend/src/components/pages/InventoryPage.tsx', 'w', encoding='utf-8') as f:
    f.write(content)
