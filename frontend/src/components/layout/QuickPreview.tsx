'use client';
import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { sp, br, fs } from '@/lib/layout';
import { getAvcoStatusInBackend } from '@/lib/api';

interface AvcoStatus {
  currentStock: number;
  movingAverageCost: number;
  totalValue: number;
}

export function QuickPreview() {
  const [productId, setProductId] = useState('');
  const [preview, setPreview] = useState<AvcoStatus | null>(null);
  const [loading, setLoading] = useState(false);

  const loadPreview = async (id: string) => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await getAvcoStatusInBackend(id);
      setPreview(data);
    } catch { setPreview(null); }
    setLoading(false);
  };

  useEffect(() => {
    const handler = (e: CustomEvent) => {
      const { type, id } = e.detail || {};
      if (type === 'product') { setProductId(id); loadPreview(id); }
    };
    window.addEventListener('quick-preview', handler as EventListener);
    return () => window.removeEventListener('quick-preview', handler as EventListener);
  }, []);

  if (!productId) return null;

  return (
    <AnimatePresence>
      {productId && (
        <motion.div
          initial={{ x: 320, opacity: 0 }} animate={{ x: 0, opacity: 1 }}
          exit={{ x: 320, opacity: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          style={{
            position: 'fixed', right: 0, top: 0, bottom: 0, width: 320, zIndex: 9998,
            background: 'var(--bg-card)', borderLeft: '1px solid var(--border)',
            boxShadow: '-4px 0 24px rgba(0,0,0,0.1)', padding: sp.xl, overflow: 'auto',
          }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: sp.lg }}>
            <h3 style={{ margin: 0, fontSize: fs.lg, fontWeight: 600, color: 'var(--text-primary)' }}>Quick Preview</h3>
            <button onClick={() => { setProductId(''); setPreview(null); }}
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}><X size={18} /></button>
          </div>
          <div style={{ fontSize: fs.sm, color: 'var(--text-muted)', marginBottom: sp.md }}>Product: {productId}</div>
          {loading && <div style={{ color: 'var(--text-muted)' }}>Loading...</div>}
          {preview && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: sp.md }}>
              <div style={{ padding: sp.md, background: 'var(--bg-muted)', borderRadius: br.md }}>
                <div style={{ fontSize: fs.xs, color: 'var(--text-muted)' }}>Current Stock</div>
                <div style={{ fontSize: fs['2xl'], fontWeight: 700, color: 'var(--text-primary)' }}>{preview.currentStock}</div>
              </div>
              <div style={{ padding: sp.md, background: 'var(--bg-muted)', borderRadius: br.md }}>
                <div style={{ fontSize: fs.xs, color: 'var(--text-muted)' }}>Moving Average Cost</div>
                <div style={{ fontSize: fs['2xl'], fontWeight: 700, color: 'var(--text-primary)' }}>{preview.movingAverageCost?.toFixed(2)}</div>
              </div>
              <div style={{ padding: sp.md, background: 'var(--bg-muted)', borderRadius: br.md }}>
                <div style={{ fontSize: fs.xs, color: 'var(--text-muted)' }}>Total Value</div>
                <div style={{ fontSize: fs['2xl'], fontWeight: 700, color: 'var(--text-primary)' }}>{preview.totalValue?.toFixed(2)}</div>
              </div>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function triggerQuickPreview(type: string, id: string) {
  window.dispatchEvent(new CustomEvent('quick-preview', { detail: { type, id } }));
}
