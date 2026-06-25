'use client';
import { useState } from 'react';
import { Plus, ArrowRight, Search } from 'lucide-react';
import { Button, Badge } from '@/components/ui/Primitives';
import { useAppStore } from '@/lib/store';
import { formatCurrency } from '@/lib/utils';

type Tab = 'quotes' | 'sales-orders' | 'delivery-notes';

export function O2CCyclePage() {
  const {
    quotes, salesOrders, deliveryNotes,
    addQuote, updateQuote, deleteQuote, convertQuoteToSO,
    addSalesOrder, updateSalesOrder, deleteSalesOrder, convertSOToInvoice,
    addDeliveryNote, updateDeliveryNote, deleteDeliveryNote,
  } = useAppStore();
  const [tab, setTab] = useState<Tab>('quotes');
  const [search, setSearch] = useState('');
  const [showQuoteForm, setShowQuoteForm] = useState(false);
  const [showSOForm, setShowSOForm] = useState(false);
  const [showDNForm, setShowDNForm] = useState(false);
  const [qForm, setQForm] = useState({ customerName: '', customerContact: '', date: '', validUntil: '', notes: '' });
  const [soForm, setSOForm] = useState({ customerName: '', customerContact: '', orderDate: '', deliveryDate: '', notes: '' });
  const [dnForm, setDNForm] = useState({ customerName: '', dispatchDate: '', deliveryDate: '', notes: '' });

  function handleAddQuote() {
    if (!qForm.customerName) return;
    addQuote({
      quoteNo: 'QT-' + Date.now().toString().slice(-6), ...qForm,
      items: [], subtotal: 0, discountTotal: 0, taxTotal: 0, total: 0, status: 'Draft',
    });
    setQForm({ customerName: '', customerContact: '', date: '', validUntil: '', notes: '' });
    setShowQuoteForm(false);
  }

  function handleAddSO() {
    if (!soForm.customerName) return;
    addSalesOrder({
      orderNo: 'SO-' + Date.now().toString().slice(-6), ...soForm,
      items: [], subtotal: 0, discountTotal: 0, taxTotal: 0, total: 0, status: 'Draft',
    });
    setSOForm({ customerName: '', customerContact: '', orderDate: '', deliveryDate: '', notes: '' });
    setShowSOForm(false);
  }

  function handleAddDN() {
    if (!dnForm.customerName) return;
    addDeliveryNote({
      dnNo: 'DN-' + Date.now().toString().slice(-6), ...dnForm,
      orderRef: '', orderType: 'GDN',
      items: [], totalItems: 0, status: 'Draft',
    });
    setDNForm({ customerName: '', dispatchDate: '', deliveryDate: '', notes: '' });
    setShowDNForm(false);
  }

  const filteredQuotes = quotes.filter(q => !search || q.quoteNo.includes(search) || q.customerName.toLowerCase().includes(search?.toLowerCase() || ''));
  const filteredSOs = salesOrders.filter(s => !search || s.orderNo.includes(search) || s.customerName.toLowerCase().includes(search?.toLowerCase() || ''));
  const filteredDNs = deliveryNotes.filter(d => !search || d.dnNo.includes(search) || d.customerName.toLowerCase().includes(search?.toLowerCase() || ''));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Order-to-Cash Cycle</h2>
        <div style={{ display: 'flex', gap: 8 }}>
          {tab === 'quotes' && <Button variant="primary" onClick={() => setShowQuoteForm(true)}><Plus size={14} /> New Quote</Button>}
          {tab === 'sales-orders' && <Button variant="primary" onClick={() => setShowSOForm(true)}><Plus size={14} /> New SO</Button>}
          {tab === 'delivery-notes' && <Button variant="primary" onClick={() => setShowDNForm(true)}><Plus size={14} /> New DN</Button>}
        </div>
      </div>

      <label style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 10, padding: '7px 11px' }}>
        <Search size={13} color="var(--text-muted)" />
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search..."
          style={{ background: 'transparent', border: 'none', outline: 'none', color: 'var(--text-primary)', fontSize: 12, width: '100%' }} />
      </label>

      <div style={{ display: 'flex', gap: 4, background: 'var(--bg-card)', borderRadius: 10, padding: 3, border: '1px solid var(--border)' }}>
        <Button variant={tab === 'quotes' ? 'primary' : 'ghost'} size="sm" onClick={() => setTab('quotes')}>Quotes ({quotes.length})</Button>
        <Button variant={tab === 'sales-orders' ? 'primary' : 'ghost'} size="sm" onClick={() => setTab('sales-orders')}>Sales Orders ({salesOrders.length})</Button>
        <Button variant={tab === 'delivery-notes' ? 'primary' : 'ghost'} size="sm" onClick={() => setTab('delivery-notes')}>Delivery Notes ({deliveryNotes.length})</Button>
      </div>

      {showQuoteForm && (
        <div style={{ background: 'var(--bg-card)', borderRadius: 12, border: '1px solid var(--border)', padding: 20 }}>
          <h4 style={{ margin: '0 0 16px' }}>New Quote</h4>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
            <label><span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Customer *</span>
              <input value={qForm.customerName} onChange={e => setQForm(f => ({ ...f, customerName: e.target.value }))}
                style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13 }} /></label>
            <label><span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Contact</span>
              <input value={qForm.customerContact} onChange={e => setQForm(f => ({ ...f, customerContact: e.target.value }))}
                style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13 }} /></label>
            <label><span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Date</span>
              <input type="date" value={qForm.date} onChange={e => setQForm(f => ({ ...f, date: e.target.value }))}
                style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13 }} /></label>
            <label><span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Valid Until</span>
              <input type="date" value={qForm.validUntil} onChange={e => setQForm(f => ({ ...f, validUntil: e.target.value }))}
                style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13 }} /></label>
          </div>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 16 }}>
            <Button variant="ghost" onClick={() => setShowQuoteForm(false)}>Cancel</Button>
            <Button variant="primary" onClick={handleAddQuote}><Plus size={14} /> Create Quote</Button>
          </div>
        </div>
      )}

      {showSOForm && (
        <div style={{ background: 'var(--bg-card)', borderRadius: 12, border: '1px solid var(--border)', padding: 20 }}>
          <h4 style={{ margin: '0 0 16px' }}>New Sales Order</h4>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
            <label><span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Customer *</span>
              <input value={soForm.customerName} onChange={e => setSOForm(f => ({ ...f, customerName: e.target.value }))}
                style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13 }} /></label>
            <label><span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Contact</span>
              <input value={soForm.customerContact} onChange={e => setSOForm(f => ({ ...f, customerContact: e.target.value }))}
                style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13 }} /></label>
            <label><span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Order Date</span>
              <input type="date" value={soForm.orderDate} onChange={e => setSOForm(f => ({ ...f, orderDate: e.target.value }))}
                style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13 }} /></label>
            <label><span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Delivery Date</span>
              <input type="date" value={soForm.deliveryDate} onChange={e => setSOForm(f => ({ ...f, deliveryDate: e.target.value }))}
                style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13 }} /></label>
          </div>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 16 }}>
            <Button variant="ghost" onClick={() => setShowSOForm(false)}>Cancel</Button>
            <Button variant="primary" onClick={handleAddSO}><Plus size={14} /> Create SO</Button>
          </div>
        </div>
      )}

      {showDNForm && (
        <div style={{ background: 'var(--bg-card)', borderRadius: 12, border: '1px solid var(--border)', padding: 20 }}>
          <h4 style={{ margin: '0 0 16px' }}>New Delivery Note</h4>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
            <label><span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Customer *</span>
              <input value={dnForm.customerName} onChange={e => setDNForm(f => ({ ...f, customerName: e.target.value }))}
                style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13 }} /></label>
            <label><span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Dispatch Date</span>
              <input type="date" value={dnForm.dispatchDate} onChange={e => setDNForm(f => ({ ...f, dispatchDate: e.target.value }))}
                style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13 }} /></label>
            <label><span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Delivery Date</span>
              <input type="date" value={dnForm.deliveryDate} onChange={e => setDNForm(f => ({ ...f, deliveryDate: e.target.value }))}
                style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13 }} /></label>
          </div>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 16 }}>
            <Button variant="ghost" onClick={() => setShowDNForm(false)}>Cancel</Button>
            <Button variant="primary" onClick={handleAddDN}><Plus size={14} /> Create DN</Button>
          </div>
        </div>
      )}

      {tab === 'quotes' && (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left' }}>
                <th style={{ padding: '10px 12px' }}>Quote No</th>
                <th style={{ padding: '10px 12px' }}>Customer</th>
                <th style={{ padding: '10px 12px' }}>Date</th>
                <th style={{ padding: '10px 12px' }}>Valid Until</th>
                <th style={{ padding: '10px 12px' }}>Total</th>
                <th style={{ padding: '10px 12px' }}>Status</th>
                <th style={{ padding: '10px 12px' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredQuotes.length === 0 ? (
                <tr><td colSpan={7} style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>No quotes</td></tr>
              ) : filteredQuotes.map(q => (
                <tr key={q.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                  <td style={{ padding: '10px 12px', fontWeight: 600 }}>{q.quoteNo}</td>
                  <td style={{ padding: '10px 12px' }}>{q.customerName}</td>
                  <td style={{ padding: '10px 12px' }}>{q.date}</td>
                  <td style={{ padding: '10px 12px' }}>{q.validUntil}</td>
                  <td style={{ padding: '10px 12px' }}>{formatCurrency(q.total)}</td>
                  <td style={{ padding: '10px 12px' }}><Badge tone={q.status === 'Sent' ? 'info' : q.status === 'Accepted' ? 'success' : q.status === 'Converted' ? 'accent' : 'neutral'}>{q.status}</Badge></td>
                  <td style={{ padding: '10px 12px', display: 'flex', gap: 4 }}>
                    {q.status !== 'Converted' && (
                      <Button size="sm" variant="primary" onClick={() => convertQuoteToSO(q.id)}><ArrowRight size={12} /> Convert to SO</Button>
                    )}
                    <Button size="sm" variant="ghost" onClick={() => deleteQuote(q.id)} style={{ color: 'var(--danger)' }}>Delete</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'sales-orders' && (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left' }}>
                <th style={{ padding: '10px 12px' }}>SO No</th>
                <th style={{ padding: '10px 12px' }}>Customer</th>
                <th style={{ padding: '10px 12px' }}>Date</th>
                <th style={{ padding: '10px 12px' }}>Delivery</th>
                <th style={{ padding: '10px 12px' }}>Total</th>
                <th style={{ padding: '10px 12px' }}>Status</th>
                <th style={{ padding: '10px 12px' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredSOs.length === 0 ? (
                <tr><td colSpan={7} style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>No sales orders</td></tr>
              ) : filteredSOs.map(so => (
                <tr key={so.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                  <td style={{ padding: '10px 12px', fontWeight: 600 }}>{so.orderNo}</td>
                  <td style={{ padding: '10px 12px' }}>{so.customerName}</td>
                  <td style={{ padding: '10px 12px' }}>{so.orderDate}</td>
                  <td style={{ padding: '10px 12px' }}>{so.deliveryDate}</td>
                  <td style={{ padding: '10px 12px' }}>{formatCurrency(so.total)}</td>
                  <td style={{ padding: '10px 12px' }}><Badge tone={so.status === 'Delivered' ? 'success' : so.status === 'Confirmed' ? 'info' : so.status === 'Invoiced' ? 'accent' : 'neutral'}>{so.status}</Badge></td>
                  <td style={{ padding: '10px 12px', display: 'flex', gap: 4 }}>
                    {so.status !== 'Invoiced' && (
                      <Button size="sm" variant="primary" onClick={() => convertSOToInvoice(so.id)}><ArrowRight size={12} /> Convert to Invoice</Button>
                    )}
                    <Button size="sm" variant="ghost" onClick={() => deleteSalesOrder(so.id)} style={{ color: 'var(--danger)' }}>Delete</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'delivery-notes' && (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left' }}>
                <th style={{ padding: '10px 12px' }}>DN No</th>
                <th style={{ padding: '10px 12px' }}>Customer</th>
                <th style={{ padding: '10px 12px' }}>Dispatch</th>
                <th style={{ padding: '10px 12px' }}>Delivery</th>
                <th style={{ padding: '10px 12px' }}>Items</th>
                <th style={{ padding: '10px 12px' }}>Status</th>
                <th style={{ padding: '10px 12px' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredDNs.length === 0 ? (
                <tr><td colSpan={7} style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>No delivery notes</td></tr>
              ) : filteredDNs.map(dn => (
                <tr key={dn.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                  <td style={{ padding: '10px 12px', fontWeight: 600 }}>{dn.dnNo}</td>
                  <td style={{ padding: '10px 12px' }}>{dn.customerName}</td>
                  <td style={{ padding: '10px 12px' }}>{dn.dispatchDate}</td>
                  <td style={{ padding: '10px 12px' }}>{dn.deliveryDate || '-'}</td>
                  <td style={{ padding: '10px 12px' }}>{dn.totalItems}</td>
                  <td style={{ padding: '10px 12px' }}><Badge tone={dn.status === 'Delivered' ? 'success' : dn.status === 'Dispatched' ? 'info' : 'neutral'}>{dn.status}</Badge></td>
                  <td style={{ padding: '10px 12px' }}>
                    <Button size="sm" variant="ghost" onClick={() => deleteDeliveryNote(dn.id)} style={{ color: 'var(--danger)' }}>Delete</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
