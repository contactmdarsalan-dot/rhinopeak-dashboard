"""Update InventoryPage.tsx to merge parties as suppliers in the modal"""
with open('rhinopeak-dashboard/frontend/src/components/pages/InventoryPage.tsx', 'r', encoding='utf-8') as f:
    ip = f.read()

changes = []

# 1. Add 'parties' to the destructured store values
old_destructure = '''    inventory,
    suppliers,
    inventoryCategories,'''

new_destructure = '''    inventory,
    suppliers,
    parties,
    inventoryCategories,'''

if old_destructure in ip:
    ip = ip.replace(old_destructure, new_destructure, 1)
    changes.append('Added parties to store destructuring')
else:
    changes.append('FAILED: Could not find store destructuring')

# 2. Add a combined supplier list computed value after the supplier form state declarations
# Find the supplierModal supplier list subtitle and replace the count
old_count = '''subtitle={uiFormat(settings.language, '{count} suppliers', { count: suppliers.length })}'''
new_count = '''subtitle={uiFormat(settings.language, '{count} suppliers ({partyCount} from parties)', { 
    count: [...new Map([...suppliers, ...parties.filter(p => p.type === 'Supplier' || p.type === 'Both').map(p => ({ id: p.id, name: p.name, phone: p.phone, email: p.email, address: p.address, pan: p.pan, contactPerson: '', payableBalance: 0, notes: p.notes, createdAt: p.createdAt }))].map(s => [s.name.toLowerCase(), s])).values()].length,
    partyCount: parties.filter(p => p.type === 'Supplier' || p.type === 'Both').length 
})}'''

if old_count in ip:
    ip = ip.replace(old_count, new_count, 1)
    changes.append('Updated supplier count subtitle')
else:
    changes.append('FAILED: Could not find supplier count subtitle')

# 3. Create a merged supplier list that prioritizes standalone suppliers, 
#    then adds parties with type Supplier/Both that aren't already in suppliers
#    Find the suppliers.map in the supplier list table
old_suppliers_map = '''{suppliers.map((item, index) => (
                      <tr key={item.id} style={{ borderBottom: index < suppliers.length - 1 ? '1px solid var(--border-subtle)' : 'none' }}>
                        <td data-label={tx('Supplier')} data-card-primary="true" style={{ padding: '11px 14px }}>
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

new_suppliers_map = '''{(() => {
                      const supplierNames = new Set(suppliers.map(s => s.name.toLowerCase()));
                      const partySuppliers = parties
                        .filter(p => (p.type === 'Supplier' || p.type === 'Both') && !supplierNames.has(p.name.toLowerCase()))
                        .map(p => ({
                          id: p.id,
                          name: p.name,
                          phone: p.phone,
                          email: p.email,
                          address: p.address,
                          pan: p.pan,
                          contactPerson: '',
                          payableBalance: 0,
                          notes: p.notes,
                          createdAt: p.createdAt,
                          _fromParties: true as const,
                        }));
                      return [...suppliers, ...partySuppliers].map((item, index, arr) => (
                      <tr key={item.id} style={{ borderBottom: index < arr.length - 1 ? '1px solid var(--border-subtle)' : 'none' }}>
                        <td data-label={tx('Supplier')} data-card-primary="true" style={{ padding: '11px 14px' }}>
                          <p style={{ color: 'var(--text-primary)', fontSize: 13, fontWeight: 750 }}>
                            {item.name}
                            {'_fromParties' in item && <span style={{ marginLeft: 6, fontSize: 9, color: 'var(--text-muted)', background: 'color-mix(in srgb, var(--accent) 10%, transparent)', padding: '1px 4px', borderRadius: 4 }}>{tx('Party')}</span>}
                          </p>
                          <p style={{ color: 'var(--text-muted)', fontSize: 11 }}>{item.address || tx('No address')}</p>
                        </td>
                        <td data-label={tx('Contact')} style={{ padding: '11px 14px', color: 'var(--text-secondary)', fontSize: 12 }}>
                          <div>{'_fromParties' in item ? tx('From Parties') : (item.contactPerson || tx('No contact person'))}</div>
                          <div style={{ color: 'var(--text-muted)' }}>{item.phone || tx('No phone')}</div>
                        </td>
                        <td data-label={tx('PAN / VAT No.')} style={{ padding: '11px 14px', color: 'var(--text-secondary)', fontSize: 12 }}>{item.pan || tx('Not added')}</td>
                        <td data-label={tx('Payable')} style={{ padding: '11px 14px', color: item.payableBalance ? 'var(--warning)' : 'var(--success)', fontSize: 13, fontWeight: 750 }}>{formatCurrency(item.payableBalance)}</td>
                        <td data-label={tx('Actions')} data-card-actions="true" style={{ padding: '11px 14px', textAlign: 'right' }}>
                          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                            {'_fromParties' in item ? (
                              <span style={{ color: 'var(--text-muted)', fontSize: 11, fontStyle: 'italic' }}>{tx('Managed in Parties')}</span>
                            ) : (
                              <>
                                <Button variant="secondary" onClick={() => editSupplier(item.id)}><Edit3 size={14} /> {tx('Edit')}</Button>
                                <Button variant="danger" onClick={() => deleteSupplier(item.id)}><Trash2 size={14} /> {tx('Delete')}</Button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ));
                    })()}
                    {!suppliers.length && !parties.filter(p => p.type === 'Supplier' || p.type === 'Both').length && ('''

if old_suppliers_map in ip:
    ip = ip.replace(old_suppliers_map, new_suppliers_map, 1)
    changes.append('Updated supplier list to include party-suppliers')
else:
    changes.append('FAILED: Could not find suppliers.map in modal')

# 4. Update the exit clause for the no-suppliers message
old_no_suppliers = '''{!suppliers.length && (
                      <tr>
                        <td colSpan={5} style={{ padding: 18, color: 'var(--text-muted)', fontSize: 13 }}>{tx('No suppliers added yet.')}</td>
                      </tr>
                    )}'''

# Already handled in the replacement above

with open('rhinopeak-dashboard/frontend/src/components/pages/InventoryPage.tsx', 'w', encoding='utf-8') as f:
    f.write(ip)

for c in changes:
    print(c)
