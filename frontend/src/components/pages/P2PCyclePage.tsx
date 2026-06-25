'use client';
import { useState } from 'react';
import { Plus, ArrowRight, CheckCircle, Search } from 'lucide-react';
import { Button, Badge } from '@/components/ui/Primitives';
import { useAppStore } from '@/lib/store';
import { formatCurrency } from '@/lib/utils';
import type { PurchaseRequisitionRecord, PurchaseOrderRecord, PurchaseOrderItem } from '@/lib/domain';

type Tab = 'requisitions' | 'purchase-orders' | 'receiving';

export function P2PCyclePage() {
  const {
    purchaseRequisitions, purchaseOrders,
    addPurchaseRequisition, updatePurchaseRequisition, deletePurchaseRequisition,
    convertPRToPO,
    addPurchaseOrder, updatePurchaseOrder, deletePurchaseOrder,
    receivePurchaseOrder,
  } = useAppStore();
  const [tab, setTab] = useState<Tab>('requisitions');
  const [search, setSearch] = useState('');
  const [showPRForm, setShowPRForm] = useState(false);
  const [showPOForm, setShowPOForm] = useState(false);
  const [prForm, setPRForm] = useState({ requestedBy: '', department: '', date: '', requiredDate: '', notes: '' });
  const [poForm, setPOForm] = useState({ supplierName: '', supplierContact: '', orderDate: '', expectedDate: '', notes: '' });
  const [receiveQty, setReceiveQty] = useState<Record<string, number>>({});

  const filteredPRs = purchaseRequisitions.filter(pr =>
    !search || pr.prNo.toLowerCase().includes(search) || pr.department.toLowerCase().includes(search)
  );
  const filteredPOs = purchaseOrders.filter(po =>
    !search || po.poNo.toLowerCase().includes(search) || po.supplierName.toLowerCase().includes(search)
  );

  function handleAddPR() {
    if (!prForm.requestedBy || !prForm.date) return;
    addPurchaseRequisition({
      prNo: 'PR-' + Date.now().toString().slice(-6), ...prForm,
      items: [], totalEstimated: 0, status: 'Draft',
    });
    setPRForm({ requestedBy: '', department: '', date: '', requiredDate: '', notes: '' });
    setShowPRForm(false);
  }

  function handleAddPO() {
    if (!poForm.supplierName || !poForm.orderDate) return;
    addPurchaseOrder({
      poNo: 'PO-' + Date.now().toString().slice(-6), ...poForm,
      items: [], subtotal: 0, discountTotal: 0, taxTotal: 0, total: 0, status: 'Draft',
    });
    setPOForm({ supplierName: '', supplierContact: '', orderDate: '', expectedDate: '', notes: '' });
    setShowPOForm(false);
  }

  function handleReceive(poId: string) {
    const po = purchaseOrders.find(p => p.id === poId);
    if (!po) return;
    const items = po.items.map(i => ({
      productId: i.productId,
      receivedQty: receiveQty[i.productId] || 0,
    }));
    receivePurchaseOrder(poId, items);
    setReceiveQty({});
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Procure-to-Pay Cycle</h2>
        <div style={{ display: 'flex', gap: 8 }}>
          {tab === 'requisitions' && <Button variant="primary" onClick={() => setShowPRForm(true)}><Plus size={14} /> New PR</Button>}
          {tab === 'purchase-orders' && <Button variant="primary" onClick={() => setShowPOForm(true)}><Plus size={14} /> New PO</Button>}
        </div>
      </div>

      <label style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 10, padding: '7px 11px' }}>
        <Search size={13} color="var(--text-muted)" />
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search..."
          style={{ background: 'transparent', border: 'none', outline: 'none', color: 'var(--text-primary)', fontSize: 12, width: '100%' }} />
      </label>

      <div style={{ display: 'flex', gap: 4, background: 'var(--bg-card)', borderRadius: 10, padding: 3, border: '1px solid var(--border)' }}>
        <Button variant={tab === 'requisitions' ? 'primary' : 'ghost'} size="sm" onClick={() => setTab('requisitions')}>Requisitions ({purchaseRequisitions.length})</Button>
        <Button variant={tab === 'purchase-orders' ? 'primary' : 'ghost'} size="sm" onClick={() => setTab('purchase-orders')}>Purchase Orders ({purchaseOrders.length})</Button>
        <Button variant={tab === 'receiving' ? 'primary' : 'ghost'} size="sm" onClick={() => setTab('receiving')}>Receive PO</Button>
      </div>

      {showPRForm && (
        <div style={{ background: 'var(--bg-card)', borderRadius: 12, border: '1px solid var(--border)', padding: 20 }}>
          <h4 style={{ margin: '0 0 16px' }}>New Purchase Requisition</h4>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
            <label><span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Requested By *</span>
              <input value={prForm.requestedBy} onChange={e => setPRForm(f => ({ ...f, requestedBy: e.target.value }))}
                style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13 }} /></label>
            <label><span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Department</span>
              <input value={prForm.department} onChange={e => setPRForm(f => ({ ...f, department: e.target.value }))}
                style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13 }} /></label>
            <label><span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Date *</span>
              <input type="date" value={prForm.date} onChange={e => setPRForm(f => ({ ...f, date: e.target.value }))}
                style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13 }} /></label>
            <label><span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Required Date</span>
              <input type="date" value={prForm.requiredDate} onChange={e => setPRForm(f => ({ ...f, requiredDate: e.target.value }))}
                style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13 }} /></label>
          </div>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 16 }}>
            <Button variant="ghost" onClick={() => setShowPRForm(false)}>Cancel</Button>
            <Button variant="primary" onClick={handleAddPR}><Plus size={14} /> Create PR</Button>
          </div>
        </div>
      )}

      {showPOForm && (
        <div style={{ background: 'var(--bg-card)', borderRadius: 12, border: '1px solid var(--border)', padding: 20 }}>
          <h4 style={{ margin: '0 0 16px' }}>New Purchase Order</h4>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
            <label><span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Supplier *</span>
              <input value={poForm.supplierName} onChange={e => setPOForm(f => ({ ...f, supplierName: e.target.value }))}
                style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13 }} /></label>
            <label><span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Contact</span>
              <input value={poForm.supplierContact} onChange={e => setPOForm(f => ({ ...f, supplierContact: e.target.value }))}
                style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13 }} /></label>
            <label><span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Order Date *</span>
              <input type="date" value={poForm.orderDate} onChange={e => setPOForm(f => ({ ...f, orderDate: e.target.value }))}
                style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13 }} /></label>
            <label><span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Expected Date</span>
              <input type="date" value={poForm.expectedDate} onChange={e => setPOForm(f => ({ ...f, expectedDate: e.target.value }))}
                style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13 }} /></label>
          </div>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 16 }}>
            <Button variant="ghost" onClick={() => setShowPOForm(false)}>Cancel</Button>
            <Button variant="primary" onClick={handleAddPO}><Plus size={14} /> Create PO</Button>
          </div>
        </div>
      )}

      {tab === 'requisitions' && (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left' }}>
                <th style={{ padding: '10px 12px' }}>PR No</th>
                <th style={{ padding: '10px 12px' }}>Requested By</th>
                <th style={{ padding: '10px 12px' }}>Department</th>
                <th style={{ padding: '10px 12px' }}>Date</th>
                <th style={{ padding: '10px 12px' }}>Required</th>
                <th style={{ padding: '10px 12px' }}>Est. Total</th>
                <th style={{ padding: '10px 12px' }}>Status</th>
                <th style={{ padding: '10px 12px' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredPRs.length === 0 ? (
                <tr><td colSpan={8} style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>No purchase requisitions</td></tr>
              ) : filteredPRs.map(pr => (
                <tr key={pr.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                  <td style={{ padding: '10px 12px', fontWeight: 600 }}>{pr.prNo}</td>
                  <td style={{ padding: '10px 12px' }}>{pr.requestedBy}</td>
                  <td style={{ padding: '10px 12px' }}>{pr.department}</td>
                  <td style={{ padding: '10px 12px' }}>{pr.date}</td>
                  <td style={{ padding: '10px 12px' }}>{pr.requiredDate}</td>
                  <td style={{ padding: '10px 12px' }}>{formatCurrency(pr.totalEstimated)}</td>
                  <td style={{ padding: '10px 12px' }}><Badge tone={pr.status === 'Approved' ? 'success' : pr.status === 'Converted' ? 'info' : pr.status === 'Rejected' ? 'danger' : 'neutral'}>{pr.status}</Badge></td>
                  <td style={{ padding: '10px 12px', display: 'flex', gap: 4 }}>
                    {pr.status === 'Approved' && (
                      <Button size="sm" variant="primary" onClick={() => convertPRToPO(pr.id)}><ArrowRight size={12} /> Convert to PO</Button>
                    )}
                    <Button size="sm" variant="ghost" onClick={() => deletePurchaseRequisition(pr.id)} style={{ color: 'var(--danger)' }}>Delete</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'purchase-orders' && (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left' }}>
                <th style={{ padding: '10px 12px' }}>PO No</th>
                <th style={{ padding: '10px 12px' }}>Supplier</th>
                <th style={{ padding: '10px 12px' }}>Date</th>
                <th style={{ padding: '10px 12px' }}>Expected</th>
                <th style={{ padding: '10px 12px' }}>Items</th>
                <th style={{ padding: '10px 12px' }}>Total</th>
                <th style={{ padding: '10px 12px' }}>Status</th>
                <th style={{ padding: '10px 12px' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredPOs.length === 0 ? (
                <tr><td colSpan={8} style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>No purchase orders</td></tr>
              ) : filteredPOs.map(po => (
                <tr key={po.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                  <td style={{ padding: '10px 12px', fontWeight: 600 }}>{po.poNo}</td>
                  <td style={{ padding: '10px 12px' }}>{po.supplierName}</td>
                  <td style={{ padding: '10px 12px' }}>{po.orderDate}</td>
                  <td style={{ padding: '10px 12px' }}>{po.expectedDate}</td>
                  <td style={{ padding: '10px 12px' }}>{po.items.length}</td>
                  <td style={{ padding: '10px 12px' }}>{formatCurrency(po.total)}</td>
                  <td style={{ padding: '10px 12px' }}><Badge tone={po.status === 'Received' ? 'success' : po.status === 'Sent' ? 'info' : 'neutral'}>{po.status}</Badge></td>
                  <td style={{ padding: '10px 12px', display: 'flex', gap: 4 }}>
                    <Button size="sm" variant="ghost" onClick={() => deletePurchaseOrder(po.id)} style={{ color: 'var(--danger)' }}>Delete</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'receiving' && (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left' }}>
                <th style={{ padding: '10px 12px' }}>PO No</th>
                <th style={{ padding: '10px 12px' }}>Supplier</th>
                <th style={{ padding: '10px 12px' }}>Product</th>
                <th style={{ padding: '10px 12px' }}>Ordered</th>
                <th style={{ padding: '10px 12px' }}>Received</th>
                <th style={{ padding: '10px 12px' }}>Receiving Qty</th>
                <th style={{ padding: '10px 12px' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {purchaseOrders.filter(p => p.status !== 'Received' && p.status !== 'Cancelled').length === 0 ? (
                <tr><td colSpan={7} style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>No POs pending receipt</td></tr>
              ) : purchaseOrders.filter(p => p.status !== 'Received' && p.status !== 'Cancelled').map(po => (
                po.items.map((item, i) => (
                  <tr key={po.id + '-' + i} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    {i === 0 && <td rowSpan={po.items.length} style={{ padding: '10px 12px', fontWeight: 600, verticalAlign: 'top' }}>{po.poNo}</td>}
                    {i === 0 && <td rowSpan={po.items.length} style={{ padding: '10px 12px', verticalAlign: 'top' }}>{po.supplierName}</td>}
                    <td style={{ padding: '10px 12px' }}>{item.productName}</td>
                    <td style={{ padding: '10px 12px' }}>{item.quantity}</td>
                    <td style={{ padding: '10px 12px' }}>{item.receivedQty || 0}</td>
                    <td style={{ padding: '10px 12px' }}>
                      <input type="number" min={0} max={item.quantity - (item.receivedQty || 0)}
                        value={receiveQty[item.productId] || ''}
                        onChange={e => setReceiveQty(r => ({ ...r, [item.productId]: Number(e.target.value) }))}
                        style={{ width: 70, padding: '6px 8px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 6, color: 'var(--text-primary)', fontSize: 12 }} />
                    </td>
                    {i === 0 && (
                      <td rowSpan={po.items.length} style={{ padding: '10px 12px', verticalAlign: 'top' }}>
                        <Button size="sm" variant="primary" onClick={() => handleReceive(po.id)}>
                          <CheckCircle size={12} /> Receive
                        </Button>
                      </td>
                    )}
                  </tr>
                ))
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
