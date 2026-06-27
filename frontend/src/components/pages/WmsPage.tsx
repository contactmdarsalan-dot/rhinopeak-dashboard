'use client';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Plus, Search, Edit3, Trash2, ChevronLeft, ChevronRight, Warehouse, Layers, Columns3, Box } from 'lucide-react';
import { Button, Field, Modal, Panel, controlStyle } from '@/components/ui/Primitives';
import { Button as UIButton } from '@/components/ui/button';
import { uiText } from '@/lib/i18n';
import { useAppStore } from '@/lib/store';
import { sp, br, fs, th } from '@/lib/layout';
import type { Warehouse as WarehouseType, Zone, Aisle, Bin, WarehouseHierarchy } from '@/lib/domain';
import { listWarehousesInBackend, createWarehouseInBackend, updateWarehouseInBackend, deleteWarehouseInBackend, getWarehouseHierarchyInBackend, listZonesInBackend, createZoneInBackend, updateZoneInBackend, deleteZoneInBackend, listBinsInBackend, createBinInBackend, updateBinInBackend, deleteBinInBackend } from '@/lib/api';

type Tab = 'warehouses' | 'zones' | 'bins';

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

  // eslint-disable-next-line react-hooks/set-state-in-effect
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

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const tabs: { key: Tab; label: string; icon: any }[] = [
    { key: 'warehouses', label: 'Warehouses', icon: Warehouse },
    { key: 'zones', label: 'Zones', icon: Layers },
    { key: 'bins', label: 'Bins', icon: Box },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: sp['2xl'] }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: sp.xl }}>
        <h1 style={{ color: 'var(--text-primary)', fontSize: fs['4xl'], fontWeight: 700, margin: 0 }}>
          <Warehouse size={28} style={{ verticalAlign: 'middle', marginRight: sp.md }} /> Warehouse Management
        </h1>
        <Button onClick={openCreate} disabled={!canManage}><Plus size={14} /> New {tab.slice(0, -1)}</Button>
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

      <div style={{ display: 'flex', gap: sp.md, alignItems: 'center', maxWidth: 400 }}>
        <Search size={16} style={{ color: 'var(--text-muted)' }} />
        <input placeholder={`Search ${tab}...`} value={search} onChange={e => setSearch(e.target.value)}
          style={{ ...controlStyle, flex: 1, padding: `${sp.sm}px ${sp.md}px`, fontSize: fs.sm }} />
      </div>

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
    </div>
  );
}
