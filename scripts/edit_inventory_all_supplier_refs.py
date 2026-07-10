"""Update all supplier references in InventoryPage.tsx to include party-suppliers"""
with open('rhinopeak-dashboard/frontend/src/components/pages/InventoryPage.tsx', 'r', encoding='utf-8') as f:
    ip = f.read()

# Create a computed combined supplier list expression to use in multiple places
# This expression merges suppliers[] with parties filtered by type Supplier/Both
combined_suppliers_expr = '''(() => {
      const supNames = new Set(suppliers.map(s => s.name.toLowerCase()));
      const partySups = parties.filter(p => (p.type === 'Supplier' || p.type === 'Both') && !supNames.has(p.name.toLowerCase()));
      return suppliers.length || partySups.length ? [...suppliers, ...partySups.map(p => ({ id: p.id, name: p.name, phone: p.phone, email: p.email, address: p.address, pan: p.pan, contactPerson: '', payableBalance: 0, notes: p.notes, createdAt: p.createdAt }))] : [];
    })()'''

# 1. Update the product form supplier datalist
old_datalist = '''                  {suppliers.map((item) => <option key={item.id} value={item.name} />)}'''
new_datalist = f'''                  {{(suppliers.length || parties.some(p => p.type === 'Supplier' || p.type === 'Both')) ? suppliers.concat(parties.filter(p => (p.type === 'Supplier' || p.type === 'Both') && !new Set(suppliers.map(s => s.name.toLowerCase())).has(p.name.toLowerCase())).map(p => ({{ id: p.id, name: p.name }}))).map((item, i) => <option key={{item.id + '-' + i}} value={{item.name}} />) : null}}'''

# Actually that's too complex inline. Let me use a simpler approach.
# Just add the party names as options too.
old_datalist = '''{suppliers.map((item) => <option key={item.id} value={item.name} />)}'''
new_datalist = '''{(() => {
                      const supNames = new Set(suppliers.map(s => s.name.toLowerCase()));
                      const partySups = parties.filter(p => (p.type === 'Supplier' || p.type === 'Both') && !supNames.has(p.name.toLowerCase()));
                      const all = [...suppliers, ...partySups.map(p => ({ id: p.id, name: p.name }))];
                      return all.map((item, i) => <option key={item.id + '-' + i} value={item.name} />);
                    })()}'''

if old_datalist in ip:
    ip = ip.replace(old_datalist, new_datalist, 1)
    print('Updated supplier datalist in product form')
else:
    print('FAILED: supplier datalist not found')

# 2. Update the suppliers.map in the supplier modal table (rows 1704-1728)
old_table_map = '''{suppliers.map((item, index) => (
                      <tr key={item.id} style={{ borderBottom: index < suppliers.length - 1 ? '1px solid var(--border-subtle)' : 'none' }}>
                        <td data-label={tx('Supplier')} data-card-primary="true" style={{ padding: '11px 14px' }}>
                          <p style={{ color: 'var(--text-primary)', fontSize: 13, fontWeight: 750 }}>{item.name}</p>
                          <p style={{ color: 'var(--text-muted)', fontSize: 11 }}>{item.address || tx('No address')}</p>
                        </td>
                        <td data-label={tx('Contact')} style={{ padding: '11px 14px', color: 'var(--text-secondary)', fontSize: 12 }}>
                          <div>{item.contactPerson || tx('No contact person')}</div>
                          <div style={{ color: 'var(--text-muted)' }}>{item.phone || tx('No phone')}</div>
                        </td>
                        <td data-label={tx('PAN / VAT No.')} style={{ padding: '11px 14px', color: 'var(--text-secondary)', fontSize: 12 }}>{item.pan || tx('Not added')}</td>
                        <td data-label={tx('Payable')} style={{ padding: '11px 14px', color: item.payableBalance ? 'var(--warning)' : 'var(--success)', fontSize: 13, fontWeight: 750 }}>{formatCurrency(item.payableBalance)}</td>
                        <td data-label={tx('Actions')} data-card-actions="true" style={{ padding: '11px 14px', textAlign: 'right' }}>
                          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                            <Button variant="secondary" onClick={() => editSupplier(item.id)}><Edit3 size={14} /> {tx('Edit')}</Button>
                            <Button variant="danger" onClick={() => deleteSupplier(item.id)}><Trash2 size={14} /> {tx('Delete')}</Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {!suppliers.length && ('''

new_table_map = '''{(() => {
                      const supNames = new Set(suppliers.map(s => s.name.toLowerCase()));
                      const partySups = parties.filter(p => (p.type === 'Supplier' || p.type === 'Both') && !supNames.has(p.name.toLowerCase())).map(p => ({ id: p.id, name: p.name, phone: p.phone, email: p.email, address: p.address, pan: p.pan, contactPerson: '', payableBalance: 0, notes: p.notes, createdAt: p.createdAt }));
                      const allItems = [...suppliers, ...partySups];
                      return allItems.map((item, index) => (
                      <tr key={item.id} style={{ borderBottom: index < allItems.length - 1 ? '1px solid var(--border-subtle)' : 'none' }}>
                        <td data-label={tx('Supplier')} data-card-primary="true" style={{ padding: '11px 14px' }}>
                          <p style={{ color: 'var(--text-primary)', fontSize: 13, fontWeight: 750 }}>
                            {item.name}
                            {!('contactPerson' in item && item.contactPerson !== undefined) && <span style={{ marginLeft: 6, fontSize: 9, color: 'var(--text-muted)', background: 'color-mix(in srgb, var(--accent) 10%, transparent)', padding: '1px 4px', borderRadius: 4 }}>{tx('Party')}</span>}
                          </p>
                          <p style={{ color: 'var(--text-muted)', fontSize: 11 }}>{item.address || tx('No address')}</p>
                        </td>
                        <td data-label={tx('Contact')} style={{ padding: '11px 14px', color: 'var(--text-secondary)', fontSize: 12 }}>
                          <div>{item.contactPerson || tx('No contact person')}</div>
                          <div style={{ color: 'var(--text-muted)' }}>{item.phone || tx('No phone')}</div>
                        </td>
                        <td data-label={tx('PAN / VAT No.')} style={{ padding: '11px 14px', color: 'var(--text-secondary)', fontSize: 12 }}>{item.pan || tx('Not added')}</td>
                        <td data-label={tx('Payable')} style={{ padding: '11px 14px', color: item.payableBalance ? 'var(--warning)' : 'var(--success)', fontSize: 13, fontWeight: 750 }}>{formatCurrency(item.payableBalance)}</td>
                        <td data-label={tx('Actions')} data-card-actions="true" style={{ padding: '11px 14px', textAlign: 'right' }}>
                          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                            <Button variant="secondary" onClick={() => editSupplier(item.id)}><Edit3 size={14} /> {tx('Edit')}</Button>
                            <Button variant="danger" onClick={() => deleteSupplier(item.id)}><Trash2 size={14} /> {tx('Delete')}</Button>
                          </div>
                        </td>
                      </tr>
                    ));
                    })()}
                    {!suppliers.length && !parties.filter(p => p.type === 'Supplier' || p.type === 'Both').length && ('''

if old_table_map in ip:
    ip = ip.replace(old_table_map, new_table_map, 1)
    print('Updated supplier table in modal')
else:
    print('FAILED: supplier table map not found')

# 3. Update the movement form supplier dropdown
old_movement_suppliers = '''{suppliers.map((s) => <option key={s.id} value={s.name}>{s.name}</option>)}'''
new_movement_suppliers = '''{(() => {
                      const supNames = new Set(suppliers.map(s => s.name.toLowerCase()));
                      const partySups = parties.filter(p => (p.type === 'Supplier' || p.type === 'Both') && !supNames.has(p.name.toLowerCase())).map(p => ({ id: p.id, name: p.name }));
                      const all = [...suppliers, ...partySups];
                      return all.map((s) => <option key={s.id} value={s.name}>{s.name}</option>);
                    })()}'''

if old_movement_suppliers in ip:
    ip = ip.replace(old_movement_suppliers, new_movement_suppliers, 1)
    print('Updated movement form supplier dropdown')
else:
    print('FAILED: movement supplier dropdown not found')

# 4. Update the bill supplier picker dropdown (line ~1530)
old_bill_suppliers = '''{suppliers
                      .filter((s) => s.name !== supplier)
                      .map((s) => (
                        <option key={s.id} value={s.name}>{s.name}</option>
                      ))}'''
new_bill_suppliers = '''{(() => {
                      const supNames = new Set(suppliers.map(s => s.name.toLowerCase()));
                      const partySups = parties.filter(p => (p.type === 'Supplier' || p.type === 'Both') && !supNames.has(p.name.toLowerCase())).map(p => ({ id: p.id, name: p.name }));
                      const all = [...suppliers, ...partySups].filter((s) => s.name !== supplier);
                      return all.map((s) => (
                        <option key={s.id} value={s.name}>{s.name}</option>
                      ));
                    })()}'''

if old_bill_suppliers in ip:
    ip = ip.replace(old_bill_suppliers, new_bill_suppliers, 1)
    print('Updated bill supplier picker dropdown')
else:
    print('FAILED: bill supplier picker not found')

with open('rhinopeak-dashboard/frontend/src/components/pages/InventoryPage.tsx', 'w', encoding='utf-8') as f:
    f.write(ip)

print('\nAll changes applied.')
