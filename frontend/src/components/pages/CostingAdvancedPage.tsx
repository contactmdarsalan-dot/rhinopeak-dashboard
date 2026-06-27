'use client';
import { useEffect, useState } from 'react';
import { DollarSign, TrendingUp, Layers, BarChart3 } from 'lucide-react';
import { Button, Field, Modal, controlStyle } from '@/components/ui/Primitives';
import { uiText } from '@/lib/i18n';
import { useAppStore } from '@/lib/store';
import { sp, br, fs, th } from '@/lib/layout';
import { getAvcoStatusInBackend, getCostLayerSummaryInBackend, fifoAddLayerInBackend, fifoConsumeInBackend, avcoInboundInBackend, avcoOutboundInBackend } from '@/lib/api';

export function CostingAdvancedPage() {
  const { settings } = useAppStore();
  const t = (k: string) => uiText(settings.language, k);
  const [productId, setProductId] = useState('');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [summary, setSummary] = useState<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [avcoStatus, setAvcoStatus] = useState<any>(null);
  const [showInbound, setShowInbound] = useState(false);
  const [showOutbound, setShowOutbound] = useState(false);
  const [showLayer, setShowLayer] = useState(false);
  const [inboundForm, setInboundForm] = useState({ productId: '', quantity: 0, unitCost: 0 });
  const [outboundForm, setOutboundForm] = useState({ productId: '', quantity: 0 });
  const [layerForm, setLayerForm] = useState({ productId: '', batchId: '', quantity: 0, unitCost: 0 });
  const [loading, setLoading] = useState(false);

  const loadData = async (pid: string) => {
    if (!pid) return;
    setLoading(true);
    try {
      const s = await getCostLayerSummaryInBackend(pid);
      setSummary(s);
      const a = await getAvcoStatusInBackend(pid);
      setAvcoStatus(a);
    } catch {} finally { setLoading(false); }
  };

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { if (productId) loadData(productId); }, [productId]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: sp['2xl'] }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: sp.xl, flexWrap: 'wrap' }}>
        <h1 style={{ color: 'var(--text-primary)', fontSize: fs['4xl'], fontWeight: 700, margin: 0 }}>
          <BarChart3 size={28} style={{ verticalAlign: 'middle', marginRight: sp.md }} /> Dynamic Costing Engine
        </h1>
      </div>

      <div style={{ display: 'flex', gap: sp.md, alignItems: 'center' }}>
        <label style={{ fontWeight: 600, color: 'var(--text-primary)' }}>Product ID:</label>
        <input value={productId} onChange={e => setProductId(e.target.value)} placeholder="Enter product ID..."
          style={{ ...controlStyle, flex: 1, maxWidth: 400, padding: `${sp.sm}px ${sp.md}px`, fontSize: fs.sm }} />
        <Button onClick={() => { setInboundForm({ productId, quantity: 0, unitCost: 0 }); setShowInbound(true); }}>AVCO Inbound</Button>
        <Button onClick={() => { setOutboundForm({ productId, quantity: 0 }); setShowOutbound(true); }}>AVCO Outbound</Button>
        <Button onClick={() => { setLayerForm({ productId, batchId: '', quantity: 0, unitCost: 0 }); setShowLayer(true); }}>Add FIFO Layer</Button>
      </div>

      {loading && <div style={{ textAlign: 'center', padding: sp['3xl'], color: 'var(--text-muted)' }}>Loading AVCO status...</div>}
      {!loading && !avcoStatus && productId && (
        <div style={{ textAlign: 'center', padding: sp['3xl'], color: 'var(--text-muted)' }}>
          No AVCO data for this product.
        </div>
      )}
      {avcoStatus && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: sp.lg }}>
          <div style={{ padding: sp.xl, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br.xl }}>
            <div style={{ fontSize: fs.xs, color: 'var(--text-muted)', fontWeight: 600 }}>Moving Average Cost</div>
            <div style={{ fontSize: fs['2xl'], fontWeight: 700, color: 'var(--text-primary)', marginTop: sp.xs }}>{avcoStatus.movingAverageCost?.toFixed(2)}</div>
          </div>
          <div style={{ padding: sp.xl, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br.xl }}>
            <div style={{ fontSize: fs.xs, color: 'var(--text-muted)', fontWeight: 600 }}>Current Stock</div>
            <div style={{ fontSize: fs['2xl'], fontWeight: 700, color: 'var(--text-primary)', marginTop: sp.xs }}>{avcoStatus.currentStock}</div>
          </div>
          <div style={{ padding: sp.xl, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br.xl }}>
            <div style={{ fontSize: fs.xs, color: 'var(--text-muted)', fontWeight: 600 }}>Total Value (AVCO)</div>
            <div style={{ fontSize: fs['2xl'], fontWeight: 700, color: 'var(--text-primary)', marginTop: sp.xs }}>{avcoStatus.totalValue?.toFixed(2)}</div>
          </div>
        </div>
      )}

      {loading && <div style={{ textAlign: 'center', padding: sp['3xl'], color: 'var(--text-muted)' }}>Loading FIFO layers...</div>}
      {!loading && !summary && productId && (
        <div style={{ textAlign: 'center', padding: sp['3xl'], color: 'var(--text-muted)' }}>
          No cost layer data for this product.
        </div>
      )}
      {summary && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: sp.md }}>
          <h3 style={{ color: 'var(--text-primary)', margin: 0 }}>FIFO Cost Layers for {summary.productName}</h3>
          <div style={{ display: 'flex', gap: sp.md }}>
            <span style={{ padding: `${sp.xs}px ${sp.sm}px`, background: 'color-mix(in srgb, var(--info) 10%, transparent)', borderRadius: br.sm, fontSize: fs.sm }}>
              AVCO Margin: {summary.avcoMarginPercent}%
            </span>
            <span style={{ padding: `${sp.xs}px ${sp.sm}px`, background: 'color-mix(in srgb, var(--success) 10%, transparent)', borderRadius: br.sm, fontSize: fs.sm }}>
              FIFO Valuation: {summary.fifoValuation?.toFixed(2)}
            </span>
            <span style={{ padding: `${sp.xs}px ${sp.sm}px`, background: 'color-mix(in srgb, var(--warning) 10%, transparent)', borderRadius: br.sm, fontSize: fs.sm }}>
              Active Layers: {summary.fifoActiveLayers}
            </span>
          </div>
          {summary.fifoLayers?.length > 0 && (
            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: br.lg, overflow: 'hidden' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: fs.sm }}>
                <thead><tr style={{ background: 'var(--bg-muted)' }}>
                  <th style={th}>Layer</th><th style={th}>Batch</th><th style={th}>Qty</th><th style={th}>Unit Cost</th><th style={th}>Total</th><th style={th}>Received</th>
                </tr></thead>
                <tbody>
                  {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                  {summary.fifoLayers.map((l: any, i: number) => (
                    <tr key={l.id} style={{ borderTop: '1px solid var(--border)' }}>
                      <td style={{ padding: sp.sm }}>{i + 1}</td>
                      <td style={{ padding: sp.sm }}>{l.batchId}</td>
                      <td style={{ padding: sp.sm }}>{l.remainingQty}</td>
                      <td style={{ padding: sp.sm }}>{l.unitCost?.toFixed(2)}</td>
                      <td style={{ padding: sp.sm }}>{(l.remainingQty * l.unitCost)?.toFixed(2)}</td>
                      <td style={{ padding: sp.sm }}>{l.receivedAt?.slice(0, 10)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {showInbound && <Modal onClose={() => setShowInbound(false)} title="AVCO Stock Inbound">
        <form onSubmit={async (e) => { e.preventDefault(); await avcoInboundInBackend(inboundForm.productId, inboundForm.quantity, inboundForm.unitCost); setShowInbound(false); loadData(inboundForm.productId); }}
          style={{ display: 'flex', flexDirection: 'column', gap: sp.md, minWidth: 350 }}>
          <Field label="Product ID"><input value={inboundForm.productId} onChange={e => setInboundForm({...inboundForm, productId: e.target.value})} style={controlStyle} /></Field>
          <Field label="Quantity"><input type="number" value={inboundForm.quantity} onChange={e => setInboundForm({...inboundForm, quantity: +e.target.value})} style={controlStyle} /></Field>
          <Field label="Unit Cost"><input type="number" step="0.01" value={inboundForm.unitCost} onChange={e => setInboundForm({...inboundForm, unitCost: +e.target.value})} style={controlStyle} /></Field>
          <div style={{ display: 'flex', gap: sp.md, justifyContent: 'flex-end' }}><Button type="button" onClick={() => setShowInbound(false)}>Cancel</Button><Button type="submit">Process</Button></div>
        </form>
      </Modal>}

      {showOutbound && <Modal onClose={() => setShowOutbound(false)} title="AVCO Stock Outbound">
        <form onSubmit={async (e) => { e.preventDefault(); await avcoOutboundInBackend(outboundForm.productId, outboundForm.quantity); setShowOutbound(false); loadData(outboundForm.productId); }}
          style={{ display: 'flex', flexDirection: 'column', gap: sp.md, minWidth: 350 }}>
          <Field label="Product ID"><input value={outboundForm.productId} onChange={e => setOutboundForm({...outboundForm, productId: e.target.value})} style={controlStyle} /></Field>
          <Field label="Quantity"><input type="number" value={outboundForm.quantity} onChange={e => setOutboundForm({...outboundForm, quantity: +e.target.value})} style={controlStyle} /></Field>
          <div style={{ display: 'flex', gap: sp.md, justifyContent: 'flex-end' }}><Button type="button" onClick={() => setShowOutbound(false)}>Cancel</Button><Button type="submit">Process</Button></div>
        </form>
      </Modal>}

      {showLayer && <Modal onClose={() => setShowLayer(false)} title="Add FIFO Cost Layer">
        <form onSubmit={async (e) => { e.preventDefault(); await fifoAddLayerInBackend(layerForm.productId, layerForm.batchId, layerForm.quantity, layerForm.unitCost); setShowLayer(false); loadData(layerForm.productId); }}
          style={{ display: 'flex', flexDirection: 'column', gap: sp.md, minWidth: 350 }}>
          <Field label="Product ID"><input value={layerForm.productId} onChange={e => setLayerForm({...layerForm, productId: e.target.value})} style={controlStyle} /></Field>
          <Field label="Batch ID"><input value={layerForm.batchId} onChange={e => setLayerForm({...layerForm, batchId: e.target.value})} style={controlStyle} /></Field>
          <Field label="Quantity"><input type="number" value={layerForm.quantity} onChange={e => setLayerForm({...layerForm, quantity: +e.target.value})} style={controlStyle} /></Field>
          <Field label="Unit Cost"><input type="number" step="0.01" value={layerForm.unitCost} onChange={e => setLayerForm({...layerForm, unitCost: +e.target.value})} style={controlStyle} /></Field>
          <div style={{ display: 'flex', gap: sp.md, justifyContent: 'flex-end' }}><Button type="button" onClick={() => setShowLayer(false)}>Cancel</Button><Button type="submit">Add Layer</Button></div>
        </form>
      </Modal>}
    </div>
  );
}
