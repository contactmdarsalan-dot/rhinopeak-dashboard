'use client';
import { FormEvent, useMemo, useState } from 'react';
import { Download, Eye, Plus, Search, Edit3, Trash2 } from 'lucide-react';
import { sp, br, fs } from '@/lib/layout';
import { Badge, Field, Modal, Panel, PanelHeader, StatTile, controlStyle } from '@/components/ui/Primitives';
import { Button } from '@/components/ui/button';
import { type Supplier, type Currency } from '@/lib/domain';
import { uiText } from '@/lib/i18n';
import { useAppStore } from '@/lib/store';
import { downloadCsv, formatCurrency } from '@/lib/utils';
import { useConfirmDialog } from '@/lib/useConfirmDialog';

const detailLinkStyle = {
  minHeight: 34,
  padding: '7px 10px',
  borderRadius: br.md,
  border: '1px solid var(--border)',
  background: 'var(--bg-card)',
  color: 'var(--text-secondary)',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: sp.sm + 2,
  fontSize: fs.md,
  fontWeight: 750,
  textDecoration: 'none',
} as const;

export function SuppliersPage() {
  const { suppliers, purchases, plan, addSupplier, updateSupplier, deleteSupplier, hasPermission, settings, setActivePage } = useAppStore();
  const tx = (value: string) => uiText(settings.language, value);
  const { confirm, dialog: confirmDialog } = useConfirmDialog();
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Supplier | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingSupplierId, setEditingSupplierId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [pan, setPan] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [payableBalance, setPayableBalance] = useState(0);
  const [notes, setNotes] = useState('');

  const activeSuppliers = useMemo(() => suppliers.filter((s) => s.id), [suppliers]);

  const filtered = useMemo(() => {
    const query = search.toLowerCase();
    return activeSuppliers
      .filter((s) => (
        s.name.toLowerCase().includes(query) ||
        s.phone.includes(query) ||
        s.email.toLowerCase().includes(query) ||
        s.pan.toLowerCase().includes(query)
      ))
      .sort((a, b) => b.payableBalance - a.payableBalance);
  }, [activeSuppliers, search]);

  const totalPayable = useMemo(() => suppliers.reduce((sum, s) => sum + s.payableBalance, 0), [suppliers]);
  const activeCount = useMemo(() => suppliers.length, [suppliers]);

  const canManage = hasPermission('inventory.manage');

  const resetForm = () => {
    setEditingSupplierId(null);
    setName('');
    setPhone('');
    setEmail('');
    setAddress('');
    setPan('');
    setContactPerson('');
    setPayableBalance(0);
    setNotes('');
  };

  const openSupplierModal = (supplier?: Supplier) => {
    if (supplier) {
      setEditingSupplierId(supplier.id);
      setName(supplier.name);
      setPhone(supplier.phone);
      setEmail(supplier.email);
      setAddress(supplier.address);
      setPan(supplier.pan);
      setContactPerson(supplier.contactPerson);
      setPayableBalance(supplier.payableBalance);
      setNotes(supplier.notes);
    } else {
      resetForm();
    }
    setShowModal(true);
  };

  const submitSupplier = async (event: FormEvent) => {
    event.preventDefault();
    if (editingSupplierId) {
      const confirmed = await confirm({ title: 'Update?', message: 'Do you want to save changes?', confirmLabel: 'Update' });
      if (!confirmed) return;
    } else {
      const confirmed = await confirm({ title: 'Create?', message: 'Do you want to create this record?', confirmLabel: 'Create' });
      if (!confirmed) return;
    }
    const payload = { name, phone, email, address, pan, contactPerson, payableBalance, notes };
    if (editingSupplierId) {
      updateSupplier(editingSupplierId, payload);
      setShowModal(false);
      resetForm();
      return;
    }
    const ok = addSupplier(payload);
    if (ok) {
      setShowModal(false);
      resetForm();
    }
  };

  const exportRows = filtered.map((s) => ({
    id: s.id, name: s.name, phone: s.phone, email: s.email,
    address: s.address, pan: s.pan, contactPerson: s.contactPerson,
    payableBalance: s.payableBalance, notes: s.notes,
  }));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: sp.xl + 2 }}>
      <div style={{ display: 'flex', gap: sp.md + 2, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', gap: sp.md + 2, flexWrap: 'wrap', alignItems: 'center', flex: '1 1 auto' }}>
          <label style={{ flex: '1 1 240px', display: 'flex', alignItems: 'center', gap: sp.md, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br.md, padding: '8px 12px' }}>
            <Search size={14} color="var(--text-muted)" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={tx('Search suppliers, phone, email...')} style={{ background: 'transparent', border: 'none', outline: 'none', color: 'var(--text-primary)', fontSize: fs.lg, width: '100%' }} />
          </label>
        </div>
        <div style={{ display: 'flex', gap: sp.md + 2, flexWrap: 'wrap', alignItems: 'center' }}>
          <Button variant="secondary" onClick={() => plan === 'pro' ? downloadCsv('rhinokhata-suppliers.csv', exportRows) : setActivePage('billing')}>
            <Download size={14} /> {tx('Export')}
          </Button>
          <Button disabled={!canManage} onClick={() => openSupplierModal()} title={canManage ? tx('Add supplier') : tx('Manage inventory permission required')}>
            <Plus size={14} /> {tx('Add Supplier')}
          </Button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: sp.lg }}>
        <StatTile label={tx('Total Suppliers')} value={suppliers.length} />
        <StatTile label={tx('Active Suppliers')} value={activeCount} tone="success" />
        <StatTile label={tx('Total Payable')} value={formatCurrency(totalPayable)} detail={tx('Across all suppliers')} tone={totalPayable > 0 ? 'warning' : 'success'} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: selected ? 'minmax(0,1fr) 340px' : '1fr', gap: sp.lg + 2 }}>
        <Panel>
          <PanelHeader title={tx('Supplier List')} subtitle={tx('Manage your vendors and their balances')} />
          <div style={{ overflowX: 'auto' }}>
            <table className="responsive-card-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)' }}>
                  {['Name', 'Phone', 'Address', 'PAN/VAT', 'Balance', 'Status', 'Actions'].map((header) => (
                    <th key={header} style={{ padding: '11px 14px', color: 'var(--text-muted)', fontSize: fs.sm, fontWeight: 650, textAlign: 'left', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>{tx(header)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((supplier, index) => (
                  <tr
                    key={supplier.id}
                    onClick={() => setSelected(selected?.id === supplier.id ? null : supplier)}
                    style={{
                      borderBottom: index < filtered.length - 1 ? '1px solid var(--border-subtle)' : 'none',
                      cursor: 'pointer',
                      background: selected?.id === supplier.id ? 'var(--accent-glow)' : 'transparent',
                    }}
                  >
                    <td data-label={tx('Name')} data-card-primary="true" style={{ padding: '11px 14px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: sp.md + 2 }}>
                        <div style={{ width: 32, height: 32, borderRadius: '50%', background: `hsl(${supplier.name.charCodeAt(0) * 7 + 120}, 50%, 42%)`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-contrast)', fontSize: fs.md, fontWeight: 800, flexShrink: 0 }}>
                          {supplier.name.charAt(0)}
                        </div>
                        <div>
                          <p style={{ color: 'var(--text-primary)', fontSize: fs.lg, fontWeight: 700 }}>{tx(supplier.name)}</p>
                          <p style={{ color: 'var(--text-muted)', fontSize: 11 }}>{supplier.contactPerson ? `${tx('Contact')}: ${supplier.contactPerson}` : supplier.id}</p>
                        </div>
                      </div>
                    </td>
                    <td data-label={tx('Phone')} style={{ padding: '11px 14px', color: 'var(--text-secondary)', fontSize: 12 }}>{supplier.phone || tx('No phone')}</td>
                    <td data-label={tx('Address')} style={{ padding: '11px 14px', color: 'var(--text-muted)', fontSize: 12 }}>{supplier.address || tx('No address')}</td>
                    <td data-label={tx('PAN/VAT')} style={{ padding: '11px 14px', color: 'var(--text-secondary)', fontSize: 12 }}>{supplier.pan || tx('N/A')}</td>
                    <td data-label={tx('Balance')} style={{ padding: '11px 14px', color: supplier.payableBalance > 0 ? 'var(--warning)' : 'var(--success)', fontWeight: 700, fontSize: 13 }}>{formatCurrency(supplier.payableBalance)}</td>
                    <td data-label={tx('Status')} style={{ padding: '11px 14px' }}>
                      <Badge tone={supplier.payableBalance > 0 ? 'warning' : 'success'}>{supplier.payableBalance > 0 ? tx('Due') : tx('Settled')}</Badge>
                    </td>
                    <td data-label={tx('Actions')} data-card-actions="true" style={{ padding: '11px 14px' }}>
                      <span onClick={(e) => e.stopPropagation()} style={{ display: 'inline-flex', gap: 8, flexWrap: 'wrap' }}>
                        <Button variant="secondary" disabled={!canManage} onClick={() => openSupplierModal(supplier)}>
                          <Edit3 size={14} /> {tx('Edit')}
                        </Button>
                        <Button variant="destructive" disabled={!canManage} onClick={async () => {
                          const confirmed = await confirm({ title: 'Delete?', message: 'This cannot be undone.', confirmLabel: 'Delete', danger: true });
                          if (!confirmed) return;
                          const ok = deleteSupplier(supplier.id);
                          if (ok && selected?.id === supplier.id) setSelected(null);
                        }}>
                          <Trash2 size={14} /> {tx('Delete')}
                        </Button>
                      </span>
                    </td>
                  </tr>
                ))}
                {!filtered.length && (
                  <tr>
                    <td colSpan={7} style={{ padding: sp.xl + 2, color: 'var(--text-muted)', fontSize: 13, textAlign: 'center' }}>{tx('No suppliers found.')}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Panel>

        {selected && (
          <Panel>
            <PanelHeader title={tx(selected.name)} subtitle={tx('Supplier detail')} />
            <div style={{ padding: sp.xl, display: 'flex', flexDirection: 'column', gap: sp.lg + 2 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: sp.md }}>
                <StatTile label={tx('Payable')} value={formatCurrency(selected.payableBalance)} tone={selected.payableBalance > 0 ? 'warning' : 'success'} />
                <StatTile label={tx('Contact')} value={selected.phone || tx('N/A')} tone="accent" />
              </div>
              <div>
                <p style={{ color: 'var(--text-muted)', fontSize: fs.xs, textTransform: 'uppercase', fontWeight: 700 }}>{tx('Email')}</p>
                <p style={{ color: 'var(--text-primary)', fontSize: 13 }}>{selected.email || tx('Not added')}</p>
              </div>
              <div>
                <p style={{ color: 'var(--text-muted)', fontSize: fs.xs, textTransform: 'uppercase', fontWeight: 700 }}>{tx('Address')}</p>
                <p style={{ color: 'var(--text-primary)', fontSize: 13 }}>{selected.address || tx('Not added')}</p>
              </div>
              <div>
                <p style={{ color: 'var(--text-muted)', fontSize: fs.xs, textTransform: 'uppercase', fontWeight: 700 }}>{tx('PAN / VAT')}</p>
                <p style={{ color: 'var(--text-primary)', fontSize: 13 }}>{selected.pan || tx('Not added')}</p>
              </div>
              <div>
                <p style={{ color: 'var(--text-muted)', fontSize: fs.xs, textTransform: 'uppercase', fontWeight: 700 }}>{tx('Contact Person')}</p>
                <p style={{ color: 'var(--text-primary)', fontSize: 13 }}>{selected.contactPerson || tx('Not added')}</p>
              </div>
              <div>
                <p style={{ color: 'var(--text-muted)', fontSize: fs.xs, textTransform: 'uppercase', fontWeight: 700 }}>{tx('Notes')}</p>
                <p style={{ color: 'var(--text-secondary)', fontSize: fs.lg }}>{selected.notes || tx('No notes')}</p>
              </div>
            </div>
          </Panel>
        )}
      </div>

      {showModal && (
        <Modal title={editingSupplierId ? tx('Edit Supplier') : tx('Add Supplier')} subtitle={tx('Vendor information and opening balance')} onClose={() => { setShowModal(false); resetForm(); }}>
          <form onSubmit={submitSupplier} style={{ display: 'grid', gap: 13 }}>
            <Field label={tx('Name')}>
              <input value={name} onChange={(e) => setName(e.target.value)} style={controlStyle} required />
            </Field>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: sp.lg }}>
              <Field label={tx('Phone')}>
                <input value={phone} onChange={(e) => setPhone(e.target.value)} style={controlStyle} />
              </Field>
              <Field label={tx('Email')}>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} style={controlStyle} />
              </Field>
            </div>
            <Field label={tx('Address')}>
              <input value={address} onChange={(e) => setAddress(e.target.value)} style={controlStyle} />
            </Field>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: sp.lg }}>
              <Field label={tx('PAN / VAT')}>
                <input value={pan} onChange={(e) => setPan(e.target.value)} style={controlStyle} />
              </Field>
              <Field label={tx('Contact Person')}>
                <input value={contactPerson} onChange={(e) => setContactPerson(e.target.value)} style={controlStyle} />
              </Field>
            </div>
            <Field label={tx('Opening Balance')} hint={tx('Amount payable to this supplier')}>
              <input type="number" min={0} inputMode="decimal" value={payableBalance} onChange={(e) => setPayableBalance(Number(e.target.value))} style={controlStyle} />
            </Field>
            <Field label={tx('Notes')}>
              <textarea value={notes} onChange={(e) => setNotes(e.target.value)} style={{ ...controlStyle, minHeight: 70, resize: 'vertical' }} />
            </Field>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: sp.md + 2 }}>
              <Button variant="secondary" onClick={() => { setShowModal(false); resetForm(); }}>{tx('Cancel')}</Button>
              <Button type="submit">{editingSupplierId ? tx('Update Supplier') : tx('Save Supplier')}</Button>
            </div>
          </form>
        </Modal>
      )}
      {confirmDialog}
    </div>
  );
}
