'use client';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Plus, Search, Edit3, Trash2, ChevronLeft, ChevronRight, Warehouse, Layers, Columns3, Box, AlertTriangle, ArrowRight, FlaskConical, Calendar } from 'lucide-react';
import { Badge, Button, Field, Modal, Panel, controlStyle } from '@/components/ui/Primitives';
import { Button as UIButton } from '@/components/ui/button';
import { uiText } from '@/lib/i18n';
import { useAppStore } from '@/lib/store';
import { sp, br, fs, th } from '@/lib/layout';
import type { Warehouse as WarehouseType, Zone, Aisle, Bin, WarehouseHierarchy, FifoFefoAllocation, ExpiringBatchesResponse, ExpiringBatchInfo, BinTransfer } from '@/lib/domain';
import { listWarehousesInBackend, createWarehouseInBackend, updateWarehouseInBackend, deleteWarehouseInBackend, getWarehouseHierarchyInBackend, listZonesInBackend, createZoneInBackend, updateZoneInBackend, deleteZoneInBackend, listBinsInBackend, createBinInBackend, updateBinInBackend, deleteBinInBackend, allocateFifoFefoInBackend, checkExpiringBatchesInBackend, createBinTransferInBackend, listBinTransfersInBackend } from '@/lib/api';

type Tab = 'warehouses' | 'zones' | 'bins' | 'fefo';

const NEPALI_MONTHS = [
  { value: 1, label: 'Baisakh' }, { value: 2, label: 'Jestha' }, { value: 3, label: 'Ashad' },
  { value: 4, label: 'Shrawan' }, { value: 5, label: 'Bhadra' }, { value: 6, label: 'Ashwin' },
  { value: 7, label: 'Kartik' }, { value: 8, label: 'Mangsir' }, { value: 9, label: 'Poush' },
  { value: 10, label: 'Magh' }, { value: 11, label: 'Falgun' }, { value: 12, label: 'Chaitra' },
];

export function WmsPage() {
  const { settings, hasPermission } = useAppStore();
  const t = (k: string) => uiText(settings.language, k);
  const canManage = hasPermission('inventory.manage');
  const [tab, setTab] = useState<Tab>('warehouses');
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [editing, setEditing] = useState<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [form, setForm] = useState<any>({});
  const [warehouses, setWarehouses] = useState<WarehouseType[]>([]);
  const [zones, setZones] = useState<Zone[]>([]);
  const [bins, setBins] = useState<Bin[]>([]);
  const [hierarchy, setHierarchy] = useState<WarehouseHierarchy | null>(null);
  const [selectedWh, setSelectedWh] = useState('');
  const [selectedZone, setSelectedZone] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const loadData = async () => {
    setLoading(true);
    try {
      if (tab === 'warehouses') {
        const r = await listWarehousesInBackend(page, pageSize);
        setWarehouses(r.warehouses || []);
      } else if (tab === 'zones') {
        const r = await listZonesInBackend(selectedWh, page, pageSize);
        setZones(r.zones || []);
      } else {
        const r = await listBinsInBackend(selectedZone, undefined, page, pageSize);
        setBins(r.bins || []);
      }
    } catch {}
    finally { setLoading(false); }
  };

   
  useEffect(() => { loadData(); }, [tab, page, selectedWh, selectedZone]);

  const openCreate = () => { setEditing(null); setForm({}); setShowForm(true); };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const openEdit = (r: any) => { setEditing(r); setForm({ ...r }); setShowForm(true); };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    try {
      if (tab === 'warehouses') {
        if (editing) await updateWarehouseInBackend(editing.id, form);
        else await createWarehouseInBackend(form);
      } else if (tab === 'zones') {
        const payload = { ...form, warehouseId: form.warehouseId || selectedWh };
        if (editing) await updateZoneInBackend(editing.id, payload);
        else await createZoneInBackend(payload);
      } else {
        const payload = { ...form, aisleId: form.aisleId || selectedZone };
        if (editing) await updateBinInBackend(editing.id, payload);
        else await createBinInBackend(payload);
      }
      setShowForm(false); setEditing(null); loadData();
    } catch {}
  };

  const handleDelete = async (id: string) => {
    try {
      if (tab === 'warehouses') await deleteWarehouseInBackend(id);
      else if (tab === 'zones') await deleteZoneInBackend(id);
      else await deleteBinInBackend(id);
      loadData();
    } catch {}
  };

  const showHierarchy = async (whId: string) => {
    try {
      const r = await getWarehouseHierarchyInBackend(whId);
      setHierarchy(r);
    } catch {}
  };

  const [fefoProductId, setFefoProductId] = useState('');
  const [fefoQty, setFefoQty] = useState(1);
  const [fefoMethod, setFefoMethod] = useState<'FEFO' | 'FIFO'>('FEFO');
  const [fefoResult, setFefoResult] = useState<FifoFefoAllocation | null>(null);
  const [allocating, setAllocating] = useState(false);
  const [expiringBatches, setExpiringBatches] = useState<ExpiringBatchInfo[]>([]);
  const [loadingExpiring, setLoadingExpiring] = useState(false);
  const [showExpiring, setShowExpiring] = useState(false);
  const [productSearch, setProductSearch] = useState('');

  const [showBinTransfer, setShowBinTransfer] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [transferForm, setTransferForm] = useState<any>({});
  const [transfers, setTransfers] = useState<BinTransfer[]>([]);
  const [loadingTransfers, setLoadingTransfers] = useState(false);
  const [transferPage, setTransferPage] = useState(1);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const tabs: { key: Tab; label: string; icon: any }[] = [
    { key: 'warehouses', label: 'Warehouses', icon: Warehouse },
    { key: 'zones', label: 'Zones', icon: Layers },
    { key: 'bins', label: 'Bins', icon: Box },
    { key: 'fefo', label: 'FEFO Allocation', icon: FlaskConical },
  ];

  const handleFefoAllocate = async () => {
    if (!fefoProductId) return;
    setAllocating(true);
    try {
      const r = await allocateFifoFefoInBackend(fefoProductId, fefoQty, fefoMethod);
      setFefoResult(r);
    } catch {}
    finally { setAllocating(false); }
  };

  const handleLoadExpiring = async () => {
    setLoadingExpiring(true);
    setShowExpiring(true);
    try {
      const r = await checkExpiringBatchesInBackend(30);
      setExpiringBatches(r.expiringBatches || []);
    } catch {}
    finally { setLoadingExpiring(false); }
  };

  const handleTransferSave = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await createBinTransferInBackend(transferForm);
      setShowBinTransfer(false);
      setTransferForm({});
      loadTransfers();
    } catch {}
  };

  const loadTransfers = async () => {
    setLoadingTransfers(true);
    try {
      const r = await listBinTransfersInBackend(transferPage, 10);
      setTransfers(r.binTransfers || []);
    } catch {}
    finally { setLoadingTransfers(false); }
  };

  const filterByTab = <T,>(items: T[], key: keyof T): T[] => {
    if (!search) return items;
    return items.filter(item => String(item[key]).toLowerCase().includes(search.toLowerCase()));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: sp['2xl'] }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: sp.xl }}>
        <h1 style={{ color: 'var(--text-primary)', fontSize: fs['4xl'], fontWeight: 700, margin: 0 }}>
          <Warehouse size={28} style={{ verticalAlign: 'middle', marginRight: sp.md }} /> Warehouse Management
        </h1>
        <div style={{ display: 'flex', gap: sp.sm }}>
          {tab !== 'fefo' && <Button onClick={openCreate} disabled={!canManage}><Plus size={14} /> New {tab.slice(0, -1)}</Button>}
          {tab === 'bins' && <Button onClick={() => { loadTransfers(); setShowBinTransfer(true); }}><ArrowRight size={14} /> Bin Transfer</Button>}
          {tab === 'fefo' && <Button onClick={handleLoadExpiring}><Calendar size={14} /> Check Expiring Batches</Button>}
        </div>
      </div>

      <div style={{ display: 'flex', gap: sp.md, flexWrap: 'wrap' }}>
        {tabs.map(t => (
          <UIButton key={t.key} variant={tab === t.key ? 'default' : 'outline'} onClick={() => { setTab(t.key); setPage(1); }} size="sm">
            <t.icon size={14} /> {t.label}
          </UIButton>
        ))}
        {tab === 'zones' && (
          <select value={selectedWh} onChange={e => { setSelectedWh(e.target.value); setPage(1); }}
            style={{ ...controlStyle, padding: `${sp.sm}px ${sp.md}px`, fontSize: fs.sm, marginLeft: sp.md }}>
            <option value="">All Warehouses</option>
            {warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
          </select>
        )}
        {tab === 'bins' && (
          <select value={selectedZone} onChange={e => { setSelectedZone(e.target.value); setPage(1); }}
            style={{ ...controlStyle, padding: `${sp.sm}px ${sp.md}px`, fontSize: fs.sm, marginLeft: sp.md }}>
            <option value="">All Aisles</option>
            {zones.map(z => <option key={z.id} value={z.id}>{z.name}</option>)}
          </select>
        )}
      </div>

      {tab !== 'fefo' && (
        <div style={{ display: 'flex', gap: sp.md, alignItems: 'center', maxWidth: 400 }}>
          <Search size={16} style={{ color: 'var(--text-muted)' }} />
          <input placeholder={`Search ${tab}...`} value={search} onChange={e => setSearch(e.target.value)}
            style={{ ...controlStyle, flex: 1, padding: `${sp.sm}px ${sp.md}px`, fontSize: fs.sm }} />
        </div>
      )}

      {loading && <div style={{ textAlign: 'center', padding: sp['3xl'], color: 'var(--text-muted)' }}>Loading...</div>}
      {!loading && tab === 'warehouses' && warehouses.length === 0 && (
        <div style={{ textAlign: 'center', padding: sp['3xl'], color: 'var(--text-muted)' }}>
          No warehouses found. Click &ldquo;+ New&rdquo; to create one.
        </div>
      )}
      {tab === 'warehouses' && (
        <>
          <div style={{ display: 'flex', gap: sp.md, flexWrap: 'wrap' }}>
            {warehouses.map((w, i) => (
              <div key={w.id} onClick={() => showHierarchy(w.id)}
                style={{ padding: sp.xl, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br.lg, flex: '1 1 250px', cursor: 'pointer' }}>
                <div style={{ fontSize: fs.lg, fontWeight: 600, color: 'var(--text-primary)' }}>{w.name}</div>
                <div style={{ fontSize: fs.sm, color: 'var(--text-muted)', marginTop: sp.xs }}>{w.code} — {w.address}</div>
                <div style={{ display: 'flex', gap: sp.sm, marginTop: sp.md }}>
                  <UIButton size="sm" variant="outline" onClick={e => { e.stopPropagation(); openEdit(w); }}><Edit3 size={12} /></UIButton>
                  <UIButton size="sm" variant="outline" onClick={e => { e.stopPropagation(); handleDelete(w.id); }}><Trash2 size={12} /></UIButton>
                </div>
              </div>
            ))}
          </div>
          {hierarchy && <Modal onClose={() => setHierarchy(null)} title={`${hierarchy.warehouse?.name} — Hierarchy`}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: sp.md, maxHeight: '60vh', overflow: 'auto' }}>
                {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                {hierarchy.zones?.map((z: any) => (
                  <div key={z.id} style={{ padding: sp.md, background: 'var(--bg-muted)', borderRadius: br.md }}>
                    <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{z.name} ({z.zoneType})</div>
                    {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                    {z.aisles?.map((a: any) => (
                      <div key={a.id} style={{ paddingLeft: sp.xl, marginTop: sp.xs }}>
                        <div style={{ color: 'var(--text-secondary)', fontSize: fs.sm }}>{a.code} — {a.name}</div>
                        <div style={{ display: 'flex', gap: sp.xs, flexWrap: 'wrap', paddingLeft: sp.xl, marginTop: sp.xs }}>
                          {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                          {a.bins?.map((b: any) => (
                            <span key={b.id} style={{ padding: `${sp.xs}px ${sp.sm}px`, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br.sm, fontSize: fs.xs }}>
                              {b.code} ({b.binType}, cap: {b.capacity})
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </Modal>}
        </>
      )}

      {!loading && tab === 'zones' && zones.length === 0 && (
        <div style={{ textAlign: 'center', padding: sp['3xl'], color: 'var(--text-muted)' }}>
          No zones found. Select a warehouse and click &ldquo;+ New&rdquo; to create one.
        </div>
      )}
      {tab === 'zones' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: sp.md }}>
          {zones.map(z => (
            <div key={z.id} style={{ padding: sp.xl, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br.lg, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div><div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{z.name} ({z.code})</div>
              <div style={{ fontSize: fs.sm, color: 'var(--text-muted)' }}>{z.zoneType} — WH: {z.warehouseId}</div></div>
              <div style={{ display: 'flex', gap: sp.sm }}>
                <UIButton size="sm" variant="outline" onClick={() => openEdit(z)}><Edit3 size={12} /></UIButton>
                <UIButton size="sm" variant="outline" onClick={() => handleDelete(z.id)}><Trash2 size={12} /></UIButton>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'bins' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: sp.md }}>
          {bins.map(b => (
            <div key={b.id} style={{ padding: sp.xl, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br.lg, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div><div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{b.name} ({b.code})</div>
              <div style={{ fontSize: fs.sm, color: 'var(--text-muted)' }}>{b.binType} — Cap: {b.capacity}</div></div>
              <div style={{ display: 'flex', gap: sp.sm }}>
                <UIButton size="sm" variant="outline" onClick={() => openEdit(b)}><Edit3 size={12} /></UIButton>
                <UIButton size="sm" variant="outline" onClick={() => handleDelete(b.id)}><Trash2 size={12} /></UIButton>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'fefo' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: sp.xl }}>
          <Panel header="FEFO / FIFO Allocation">
            <div style={{ display: 'flex', gap: sp.md, flexWrap: 'wrap', alignItems: 'flex-end' }}>
              <Field label="Product ID / SKU">
                <input value={fefoProductId} onChange={e => setFefoProductId(e.target.value)}
                  placeholder="e.g. PROD-001" style={{ ...controlStyle, minWidth: 200 }} />
              </Field>
              <Field label="Quantity">
                <input type="number" value={fefoQty} onChange={e => setFefoQty(Math.max(1, +e.target.value))}
                  min={1} style={{ ...controlStyle, width: 100 }} />
              </Field>
              <Field label="Method">
                <select value={fefoMethod} onChange={e => setFefoMethod(e.target.value as 'FEFO' | 'FIFO')}
                  style={{ ...controlStyle }}>
                  <option value="FEFO">FEFO (expiry)</option>
                  <option value="FIFO">FIFO (receipt)</option>
                </select>
              </Field>
              <Button onClick={handleFefoAllocate} disabled={allocating || !fefoProductId}>
                {allocating ? 'Allocating...' : 'Allocate'}
              </Button>
            </div>
          </Panel>

          {fefoResult && (
            <Panel header="Allocation Result">
              {fefoResult.allocations?.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: sp.sm }}>
                  <div style={{ fontSize: fs.sm, color: 'var(--text-muted)' }}>
                    Allocated {fefoResult.allocations.reduce((a, b) => a + b.allocatedQty, 0)} units across {fefoResult.allocations.length} batches
                  </div>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: fs.sm }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left' }}>
                        <th style={{ padding: sp.sm, color: 'var(--text-muted)' }}>Batch</th>
                        <th style={{ padding: sp.sm, color: 'var(--text-muted)' }}>Bin</th>
                        <th style={{ padding: sp.sm, color: 'var(--text-muted)' }}>Quantity</th>
                        <th style={{ padding: sp.sm, color: 'var(--text-muted)' }}>Expiry</th>
                        <th style={{ padding: sp.sm, color: 'var(--text-muted)' }}>Received</th>
                      </tr>
                    </thead>
                    <tbody>
                      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                      {fefoResult.allocations.map((a: any, i: number) => (
                        <tr key={i} style={{ borderBottom: '1px solid var(--border)' }}>
                          <td style={{ padding: sp.sm }}>{a.batchNo || a.batchId}</td>
                          <td style={{ padding: sp.sm }}>{a.binCode || a.binId}</td>
                          <td style={{ padding: sp.sm }}>{a.allocatedQty}</td>
                          <td style={{ padding: sp.sm }}>{a.expiryDate || '-'}</td>
                          <td style={{ padding: sp.sm }}>{a.receivedDate || '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div style={{ color: 'var(--text-muted)' }}>No available stock for allocation.</div>
              )}
            </Panel>
          )}

          <div style={{ display: 'flex', gap: sp.md }}>
            <Panel header="Recent Bin Transfers" style={{ flex: 1 }}>
              <Button onClick={() => { loadTransfers(); setShowBinTransfer(true); }} size="sm" style={{ marginBottom: sp.md }}>
                <ArrowRight size={12} /> New Transfer
              </Button>
              {loadingTransfers ? <div style={{ color: 'var(--text-muted)', padding: sp.md }}>Loading...</div> : transfers.length === 0 ? (
                <div style={{ color: 'var(--text-muted)', padding: sp.md }}>No recent transfers.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: sp.sm }}>
                  {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                  {transfers.map((t: any) => (
                    <div key={t.id} style={{ padding: sp.sm, background: 'var(--bg-muted)', borderRadius: br.sm, fontSize: fs.sm }}>
                      <div><strong>{t.fromBinCode || t.fromBinId}</strong> → <strong>{t.toBinCode || t.toBinId}</strong></div>
                      <div style={{ color: 'var(--text-muted)' }}>Product: {t.productId} — Qty: {t.quantity} — {new Date(t.createdAt).toLocaleDateString()}</div>
                    </div>
                  ))}
                  <UIButton size="sm" variant="ghost" onClick={() => { setTransferPage(p => p + 1); loadTransfers(); }}>Load More</UIButton>
                </div>
              )}
            </Panel>

            {showExpiring && (
              <Panel header={`Expiring Batches (${expiringBatches.length})`} style={{ flex: 1 }}>
                <Button onClick={handleLoadExpiring} size="sm" style={{ marginBottom: sp.md }}>
                  <Calendar size={12} /> Refresh
                </Button>
                {loadingExpiring ? <div style={{ color: 'var(--text-muted)', padding: sp.md }}>Loading...</div> : expiringBatches.length === 0 ? (
                  <div style={{ color: 'var(--text-muted)', padding: sp.md }}>No batches expiring soon.</div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: sp.sm }}>
                    {expiringBatches.map((b, i) => (
                      <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: sp.sm, background: 'var(--bg-muted)', borderRadius: br.sm }}>
                        <div>
                          <div style={{ fontWeight: 600, fontSize: fs.sm }}>{b.batchNo || b.batchId}</div>
                          <div style={{ fontSize: fs.xs, color: 'var(--text-muted)' }}>Product: {b.productId} — Qty: {b.quantity} — Exp: {b.expiryDate ? new Date(b.expiryDate).toLocaleDateString() : 'N/A'}</div>
                        </div>
                        <Badge tone={b.daysUntilExpiry !== undefined && b.daysUntilExpiry <= 7 ? 'danger' : 'warning'}>
                          {b.daysUntilExpiry !== undefined ? `${b.daysUntilExpiry}d` : 'expired'}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </Panel>
            )}
          </div>
        </div>
      )}

      {showForm && <Modal onClose={() => setShowForm(false)} title={editing ? `Edit ${tab.slice(0, -1)}` : `New ${tab.slice(0, -1)}`}>
        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: sp.md, minWidth: 400 }}>
          {tab === 'warehouses' && (
            <><Field label="Name"><input value={form.name || ''} onChange={e => setForm({...form, name: e.target.value})} style={controlStyle} required /></Field>
            <Field label="Code"><input value={form.code || ''} onChange={e => setForm({...form, code: e.target.value})} style={controlStyle} /></Field>
            <Field label="Address"><input value={form.address || ''} onChange={e => setForm({...form, address: e.target.value})} style={controlStyle} /></Field>
            <Field label="In Charge"><input value={form.inCharge || ''} onChange={e => setForm({...form, inCharge: e.target.value})} style={controlStyle} /></Field></>
          )}
          {tab === 'zones' && (
            <><Field label="Name"><input value={form.name || ''} onChange={e => setForm({...form, name: e.target.value})} style={controlStyle} required /></Field>
            <Field label="Warehouse ID"><input value={form.warehouseId || selectedWh} onChange={e => setForm({...form, warehouseId: e.target.value})} style={controlStyle} /></Field>
            <Field label="Zone Type"><select value={form.zoneType || 'storage'} onChange={e => setForm({...form, zoneType: e.target.value})} style={controlStyle}>
              <option value="storage">Storage</option><option value="picking">Picking</option><option value="quarantine">Quarantine</option>
              <option value="returns">Returns</option><option value="bulk">Bulk</option>
            </select></Field></>
          )}
          {tab === 'bins' && (
            <><Field label="Name"><input value={form.name || ''} onChange={e => setForm({...form, name: e.target.value})} style={controlStyle} required /></Field>
            <Field label="Aisle ID"><input value={form.aisleId || selectedZone} onChange={e => setForm({...form, aisleId: e.target.value})} style={controlStyle} /></Field>
            <Field label="Bin Type"><select value={form.binType || 'storage'} onChange={e => setForm({...form, binType: e.target.value})} style={controlStyle}>
              <option value="storage">Storage</option><option value="picking">Picking</option><option value="quarantine">Quarantine</option>
              <option value="returns">Returns</option><option value="damage">Damage</option>
            </select></Field>
            <Field label="Capacity"><input type="number" value={form.capacity || 0} onChange={e => setForm({...form, capacity: +e.target.value})} style={controlStyle} /></Field></>
          )}
          <div style={{ display: 'flex', gap: sp.md, justifyContent: 'flex-end' }}>
            <Button type="button" onClick={() => setShowForm(false)}>Cancel</Button>
            <Button type="submit">{editing ? 'Update' : 'Create'}</Button>
          </div>
        </form>
      </Modal>}

      {showBinTransfer && <Modal onClose={() => setShowBinTransfer(false)} title="Bin Transfer">
        <form onSubmit={handleTransferSave} style={{ display: 'flex', flexDirection: 'column', gap: sp.md, minWidth: 400 }}>
          <Field label="Product ID">
            <input value={transferForm.productId || ''} onChange={e => setTransferForm({...transferForm, productId: e.target.value})} style={controlStyle} required />
          </Field>
          <Field label="From Bin ID">
            <input value={transferForm.fromBinId || ''} onChange={e => setTransferForm({...transferForm, fromBinId: e.target.value})} style={controlStyle} required />
          </Field>
          <Field label="To Bin ID">
            <input value={transferForm.toBinId || ''} onChange={e => setTransferForm({...transferForm, toBinId: e.target.value})} style={controlStyle} required />
          </Field>
          <Field label="Quantity">
            <input type="number" value={transferForm.quantity || 1} onChange={e => setTransferForm({...transferForm, quantity: +e.target.value})} style={controlStyle} min={1} required />
          </Field>
          <Field label="Notes">
            <input value={transferForm.notes || ''} onChange={e => setTransferForm({...transferForm, notes: e.target.value})} style={controlStyle} />
          </Field>
          <div style={{ display: 'flex', gap: sp.md, justifyContent: 'flex-end' }}>
            <Button type="button" onClick={() => setShowBinTransfer(false)}>Cancel</Button>
            <Button type="submit">Transfer</Button>
          </div>
        </form>
      </Modal>}
    </div>
  );
}
