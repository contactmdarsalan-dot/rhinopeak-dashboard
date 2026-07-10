'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Search, Plus, Minus, Trash2, User, Printer, X, ShoppingCart,
  Check, CreditCard, Wallet, Landmark, Smartphone, Banknote,
  Package, Loader2, Star, Zap,
} from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { createSaleInBackend } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { useRouter } from 'next/navigation';
import { useBarcodeScanner } from '@/lib/hooks/useBarcodeScanner';
import { usePOSOfflineQueue } from '@/lib/hooks/usePOSOfflineQueue';
import type { SaleLineItem, Sale, Customer, InventoryProduct, PaymentMethod } from '@/lib/domain';

const POS_PAYMENT_METHODS: PaymentMethod[] = ['Cash', 'Card', 'eSewa', 'Khalti', 'FonePay', 'Bank', 'Credit'];

const paymentIcons: Record<PaymentMethod, React.ElementType> = {
  Cash: Banknote,
  Card: CreditCard,
  eSewa: Smartphone,
  Khalti: Smartphone,
  FonePay: Smartphone,
  Bank: Landmark,
  Credit: Wallet,
};

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-NP', {
    style: 'currency',
    currency: 'NPR',
    minimumFractionDigits: 2,
  }).format(amount);
}

// ── Receipt Print Function ────────────────────────────────────────────────

function printReceipt(sale: Sale, businessName: string, receiptFooter: string) {
  const receiptHtml = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>Receipt</title>
<style>
  @page { margin: 0; size: 80mm auto; }
  body { font-family: 'Courier New', monospace; font-size: 12px; width: 72mm; margin: 0 auto; padding: 4mm; color: #000; }
  h2 { text-align: center; font-size: 14px; margin: 0 0 4px 0; }
  .business { text-align: center; font-size: 11px; margin-bottom: 6px; }
  .divider { border-top: 1px dashed #000; margin: 6px 0; }
  table { width: 100%; border-collapse: collapse; font-size: 11px; }
  th { text-align: left; border-bottom: 1px solid #000; padding: 2px 0; }
  td { padding: 2px 0; }
  .right { text-align: right; }
  .total-row td { font-weight: bold; border-top: 1px solid #000; padding-top: 4px; }
  .footer { text-align: center; font-size: 10px; margin-top: 8px; }
  .info { font-size: 10px; margin: 2px 0; }
</style></head><body>
  <h2>${escapeHtml(businessName)}</h2>
  <div class="business">${escapeHtml(receiptFooter)}</div>
  <div class="divider"></div>
  <div class="info">Invoice: ${sale.invoiceNo || sale.id.slice(0, 8)}</div>
  <div class="info">Date: ${new Date(sale.date).toLocaleDateString('en-NP')}</div>
  <div class="info">Customer: ${escapeHtml(sale.customer || 'Walk-in')}</div>
  <div class="divider"></div>
  <table>
    <tr><th>Item</th><th class="right">Qty</th><th class="right">Price</th><th class="right">Total</th></tr>
    ${sale.items.map(item => `
      <tr>
        <td>${escapeHtml(item.productName)}</td>
        <td class="right">${item.quantity}</td>
        <td class="right">${formatCurrency(item.unitPrice)}</td>
        <td class="right">${formatCurrency(item.lineTotal || item.quantity * item.unitPrice)}</td>
      </tr>
    `).join('')}
  </table>
  <div class="divider"></div>
  <table>
    <tr><td>Subtotal</td><td class="right">${formatCurrency(sale.subtotal || sale.amount)}</td></tr>
    ${(sale.discountTotal || 0) > 0 ? `<tr><td>Discount</td><td class="right">-${formatCurrency(sale.discountTotal || 0)}</td></tr>` : ''}
    <tr><td>VAT (13%)</td><td class="right">${formatCurrency(sale.vatAmount || 0)}</td></tr>
    <tr class="total-row"><td>Total</td><td class="right">${formatCurrency(sale.amount)}</td></tr>
  </table>
  <div class="divider"></div>
  <div class="info">Payment: ${sale.payment}</div>
  <div class="footer">Thank you for your business!</div>
</body></html>`;

  const printWindow = window.open('', '_blank', 'width=300,height=600');
  if (!printWindow) return;
  printWindow.document.write(receiptHtml);
  printWindow.document.close();
  printWindow.focus();
  setTimeout(() => printWindow.print(), 300);
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// ── Cart Item Component ──────────────────────────────────────────────────

function CartRow({
  item,
  index,
  onChange,
  onRemove,
}: {
  item: { productId: string; productName: string; quantity: number; unitPrice: number; stock: number };
  index: number;
  onChange: (index: number, field: 'quantity' | 'unitPrice', value: number) => void;
  onRemove: (index: number) => void;
}) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px',
      background: 'var(--bg-card)', borderRadius: 10, border: '1px solid var(--border)',
    }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>{item.productName}</p>
        <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: '2px 0 0' }}>
          @ {formatCurrency(item.unitPrice)} × {item.quantity}
        </p>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        <button
          onClick={() => onChange(index, 'quantity', Math.max(1, item.quantity - 1))}
          style={{
            width: 28, height: 28, borderRadius: 6, border: '1px solid var(--border)',
            background: 'var(--bg-secondary)', cursor: 'pointer', display: 'flex',
            alignItems: 'center', justifyContent: 'center', color: 'var(--text-primary)',
          }}
        >
          <Minus size={14} />
        </button>
        <input
          type="number"
          value={item.quantity}
          onChange={(e) => onChange(index, 'quantity', Math.max(1, parseInt(e.target.value) || 1))}
          style={{
            width: 48, textAlign: 'center', fontSize: 14, fontWeight: 700,
            border: '1px solid var(--border)', borderRadius: 6, padding: '4px 0',
            background: 'var(--bg-primary)', color: 'var(--text-primary)',
          }}
        />
        <button
          onClick={() => onChange(index, 'quantity', Math.min(item.stock, item.quantity + 1))}
          style={{
            width: 28, height: 28, borderRadius: 6, border: '1px solid var(--border)',
            background: 'var(--bg-secondary)', cursor: 'pointer', display: 'flex',
            alignItems: 'center', justifyContent: 'center', color: 'var(--text-primary)',
          }}
        >
          <Plus size={14} />
        </button>
      </div>
      <p style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', minWidth: 70, textAlign: 'right', margin: 0 }}>
        {formatCurrency(item.quantity * item.unitPrice)}
      </p>
      <button
        onClick={() => onRemove(index)}
        style={{
          width: 28, height: 28, borderRadius: 6, border: 'none',
          background: 'transparent', cursor: 'pointer', display: 'flex',
          alignItems: 'center', justifyContent: 'center', color: 'var(--danger)',
        }}
      >
        <Trash2 size={14} />
      </button>
    </div>
  );
}

// ── Product Card Component ──────────────────────────────────────────────

function ProductCard({
  product,
  onAdd,
  isPinned,
  onTogglePin,
}: {
  product: InventoryProduct;
  onAdd: (product: InventoryProduct) => void;
  isPinned?: boolean;
  onTogglePin?: (productId: string) => void;
}) {
  return (
    <div style={{ position: 'relative' }}>
      <button
        onClick={() => onAdd(product)}
        disabled={product.stock <= 0}
        style={{
          padding: '12px', borderRadius: 10, border: '1px solid var(--border)',
          background: product.stock > 0 ? 'var(--bg-card)' : 'var(--bg-secondary)',
          cursor: product.stock > 0 ? 'pointer' : 'not-allowed',
          opacity: product.stock > 0 ? 1 : 0.5,
          display: 'flex', flexDirection: 'column', gap: 4,
          transition: 'border-color 0.15s, transform 0.15s',
          textAlign: 'left', width: '100%',
        }}
        onMouseEnter={(e) => {
          if (product.stock > 0) {
            e.currentTarget.style.borderColor = 'var(--accent)';
            e.currentTarget.style.transform = 'translateY(-1px)';
          }
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.borderColor = 'var(--border)';
          e.currentTarget.style.transform = 'none';
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.3, color: 'var(--text-muted)' }}>
            {product.category || 'General'}
          </span>
          {product.stock <= 5 && product.stock > 0 && (
            <span style={{ fontSize: 9, color: 'var(--warning)', fontWeight: 600 }}>{product.stock} left</span>
          )}
          {product.stock <= 0 && (
            <span style={{ fontSize: 9, color: 'var(--danger)', fontWeight: 600 }}>Out</span>
          )}
        </div>
        <p style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>{product.name}</p>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 }}>
          <span style={{ fontSize: 15, fontWeight: 700, color: 'var(--accent)' }}>
            {formatCurrency(product.price)}
          </span>
          {product.stock > 0 && (
            <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>
              {product.unit || 'pcs'}
            </span>
          )}
        </div>
      </button>
      {onTogglePin && product.stock > 0 && (
        <button
          onClick={(e) => { e.stopPropagation(); onTogglePin(product.id); }}
          title={isPinned ? 'Unpin from quick buttons' : 'Pin to quick buttons'}
          style={{
            position: 'absolute', top: 4, right: 4,
            width: 22, height: 22, borderRadius: '50%',
            border: 'none', background: 'transparent',
            cursor: 'pointer', display: 'flex',
            alignItems: 'center', justifyContent: 'center',
            color: isPinned ? 'var(--warning)' : 'var(--text-muted)',
            opacity: 0.5, transition: 'opacity 0.15s, color 0.15s',
          }}
          onMouseEnter={(e) => { e.currentTarget.style.opacity = '1'; }}
          onMouseLeave={(e) => { e.currentTarget.style.opacity = '0.5'; }}
        >
          <Star size={10} fill={isPinned ? 'var(--warning)' : 'none'} />
        </button>
      )}
    </div>
  );
}

// ── Audio beep for barcode scan feedback ──────────────────────────────

let _audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext {
  if (!_audioCtx) {
    _audioCtx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
  }
  return _audioCtx;
}

function playBeep(frequency = 880, duration = 100) {
  try {
    const ctx = getAudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(frequency, ctx.currentTime);
    gain.gain.setValueAtTime(0.3, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration / 1000);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + duration / 1000);
  } catch {
    // Audio not available — silently ignore
  }
}

// ── Main POS Page ────────────────────────────────────────────────────────

export default function POSPage() {
  const { inventory, customers, settings, currentUser, sales } = useAppStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState<Array<{ productId: string; productName: string; quantity: number; unitPrice: number; stock: number }>>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash');
  const [isProcessing, setIsProcessing] = useState(false);
  const [showCustomerSearch, setShowCustomerSearch] = useState(false);
  const [customerSearch, setCustomerSearch] = useState('');
  const [lastSale, setLastSale] = useState<Sale | null>(null);
  const [showReceipt, setShowReceipt] = useState(false);
  const [lastScannedBarcode, setLastScannedBarcode] = useState<string | null>(null);
  const router = useRouter();
  const searchRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // ── Offline queue ─────────────────────────────────────────────────────
  const {
    queueCount,
    syncStatus,
    queueSale,
    syncNow,
  } = usePOSOfflineQueue();

  // ── Pinned products persisted in localStorage ────────────────────────
  const STORAGE_KEY = 'rhinokhata-pos-pinned-v1';
  const [pinnedIds, setPinnedIds] = useState<string[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch { return []; }
  });

  const togglePin = useCallback((productId: string) => {
    setPinnedIds(prev => {
      const next = prev.includes(productId)
        ? prev.filter(id => id !== productId)
        : [productId, ...prev].slice(0, 12);
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  }, []);

  // ── Top-selling products from sales history ───────────────────────────
  const productSalesCount = useMemo(() => {
    const counts: Record<string, { name: string; count: number }> = {};
    for (const sale of sales) {
      if (sale.deletedAt || sale.status !== 'Completed') continue;
      for (const item of sale.items || []) {
        if (!counts[item.productId]) {
          counts[item.productId] = { name: item.productName, count: 0 };
        }
        counts[item.productId].count += item.quantity;
      }
    }
    return counts;
  }, [sales]);

  // ── Quick buttons: pinned first, then top-sellers ─────────────────────
  const quickProducts = useMemo(() => {
    const pinned = pinnedIds
      .map(id => inventory.find(p => p.id === id))
      .filter((p): p is InventoryProduct => !!p && p.stock > 0);

    const pinnedIdsSet = new Set(pinned.map(p => p.id));
    const topSellers = inventory
      .filter(p => !pinnedIdsSet.has(p.id) && p.stock > 0)
      .sort((a, b) => (productSalesCount[b.id]?.count || 0) - (productSalesCount[a.id]?.count || 0))
      .slice(0, Math.max(0, 12 - pinned.length));

    return [...pinned, ...topSellers];
  }, [inventory, pinnedIds, productSalesCount]);

  // Focus search on mount
  useEffect(() => {
    searchRef.current?.focus();
  }, []);

  // Filter products
  const filteredProducts = useMemo(() => {
    if (!searchQuery.trim()) return inventory.filter(p => p.stock > 0).slice(0, 50);
    const q = searchQuery.toLowerCase();
    return inventory.filter(
      p => p.name.toLowerCase().includes(q) ||
           p.sku.toLowerCase().includes(q) ||
           (p.barcode || '').toLowerCase().includes(q) ||
           p.category.toLowerCase().includes(q)
    ).slice(0, 50);
  }, [inventory, searchQuery]);

  // Filter customers
  const filteredCustomers = useMemo(() => {
    if (!customerSearch.trim()) return customers.slice(0, 20);
    const q = customerSearch.toLowerCase();
    return customers.filter(
      c => c.name.toLowerCase().includes(q) || c.phone.toLowerCase().includes(q)
    ).slice(0, 20);
  }, [customers, customerSearch]);

  // Cart totals
  const cartTotals = useMemo(() => {
    const subtotal = cart.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
    const vatAmount = subtotal * 0.13;
    return { subtotal, vatAmount, total: subtotal + vatAmount };
  }, [cart]);

  // Add product to cart
  const addToCart = useCallback((product: InventoryProduct) => {
    setCart(prev => {
      const existing = prev.find(item => item.productId === product.id);
      if (existing) {
        return prev.map(item =>
          item.productId === product.id
            ? { ...item, quantity: Math.min(item.stock, item.quantity + 1) }
            : item
        );
      }
      return [...prev, {
        productId: product.id,
        productName: product.name,
        quantity: 1,
        unitPrice: product.price,
        stock: product.stock,
      }];
    });
    setSearchQuery('');
    searchRef.current?.focus();
  }, []);

  // ── Barcode scanner handler ─────────────────────────────────────────────
  const handleBarcode = useCallback((barcode: string) => {
    // addToCart is a useCallback with [] deps — stable reference
    const product = inventory.find(
      p => p.barcode === barcode || (p.sku && p.sku === barcode)
    );
    if (product && product.stock > 0) {
      playBeep(880, 100); // Success beep
      addToCart(product);
      setLastScannedBarcode(barcode);
      setTimeout(() => setLastScannedBarcode(null), 1200);
    } else if (product && product.stock <= 0) {
      setLastScannedBarcode('OUT-' + barcode);
      setTimeout(() => setLastScannedBarcode(null), 1500);
    } else {
      setLastScannedBarcode('NF-' + barcode);
      setTimeout(() => setLastScannedBarcode(null), 1500);
    }
  }, [inventory, addToCart]);

  useBarcodeScanner(handleBarcode);

  // Update cart item
  const updateCartItem = useCallback((index: number, field: 'quantity' | 'unitPrice', value: number) => {
    setCart(prev => prev.map((item, i) => i === index ? { ...item, [field]: value } : item));
  }, []);

  // Remove from cart
  const removeFromCart = useCallback((index: number) => {
    setCart(prev => prev.filter((_, i) => i !== index));
  }, []);

  // Clear cart
  const clearCart = useCallback(() => {
    setCart([]);
    setSelectedCustomer(null);
    setPaymentMethod('Cash');
    setSearchQuery('');
    searchRef.current?.focus();
  }, []);

  // Generate a simple ID
  const generateId = useCallback(() => {
    return 'SALE-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).substring(2, 6).toUpperCase();
  }, []);

  // Handle payment / create sale
  const handlePay = useCallback(async () => {
    if (cart.length === 0) return;
    setIsProcessing(true);

    const now = new Date().toISOString();
    const items: SaleLineItem[] = cart.map(item => ({
      productId: item.productId,
      productName: item.productName,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      discount: 0,
      tax: item.unitPrice * item.quantity * 0.13,
      lineTotal: item.quantity * item.unitPrice * 1.13,
    }));

    const saleData: Sale = {
      id: generateId(),
      customerId: selectedCustomer?.id || '',
      customer: selectedCustomer?.name || 'Walk-in',
      products: cart.map(i => i.productName).join(', '),
      items,
      amount: cartTotals.total,
      payment: paymentMethod,
      status: 'Completed',
      date: now,
      createdBy: currentUser.name,
      auditTrail: [],
      subtotal: cartTotals.subtotal,
      discountTotal: 0,
      taxTotal: cartTotals.vatAmount,
      taxableAmount: cartTotals.subtotal,
      vatAmount: cartTotals.vatAmount,
      invoiceType: 'Normal Bill',
    };

    try {
      const result = await createSaleInBackend(saleData);
      setLastSale({ ...result.sale, _queued: false } as Sale & { _queued: boolean });
      setShowReceipt(true);
      clearCart();
    } catch (err) {
      console.warn('POS sale failed — queuing for offline sync:', err);
      // Queue the sale locally when backend is unreachable
      queueSale(saleData);
      setLastSale({ ...saleData, _queued: true } as Sale & { _queued: boolean });
      setShowReceipt(true);
      clearCart();
      // Trigger sync attempt in background in case the connection just came back
      syncNow();
    } finally {
      setIsProcessing(false);
    }
  }, [cart, selectedCustomer, paymentMethod, cartTotals, currentUser.name, generateId, clearCart, queueSale, syncNow]);

  // Print receipt
  const handlePrintReceipt = useCallback(() => {
    if (lastSale) {
      printReceipt(lastSale, settings.businessName || 'My Business', settings.receiptFooter);
    }
    setShowReceipt(false);
  }, [lastSale, settings]);

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      // Don't fire in text inputs
      if (e.target instanceof HTMLInputElement && (e.target.type === 'text' || e.target.type === 'search' || e.target.type === 'number')) {
        return;
      }

      if (e.key === 'Enter' && !e.shiftKey && cart.length > 0) {
        e.preventDefault();
        handlePay();
      }
      if (e.key === 'Escape') {
        if (showCustomerSearch) {
          setShowCustomerSearch(false);
        } else if (cart.length > 0) {
          if (window.confirm('Clear the current cart?')) {
            clearCart();
          }
        }
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [cart.length, handlePay, showCustomerSearch, clearCart]);

  // ── Barcode flash ──
  const barcodeFlash = useMemo(() => {
    if (!lastScannedBarcode) return null;
    if (lastScannedBarcode.startsWith('OUT-')) {
      const product = inventory.find(p => p.barcode === lastScannedBarcode.slice(4));
      return { type: 'error' as const, message: `${product?.name || 'Item'} is out of stock` };
    }
    if (lastScannedBarcode.startsWith('NF-')) {
      return { type: 'error' as const, message: `Barcode "${lastScannedBarcode.slice(3)}" not found` };
    }
    const product = inventory.find(p => p.barcode === lastScannedBarcode);
    return { type: 'success' as const, message: `${product?.name || 'Item'} added ✓` };
  }, [lastScannedBarcode, inventory]);

  // ── Receipt Modal ──────────────────────────────────────────────────────

  if (showReceipt && lastSale) {
    return (
      <div style={{
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        height: '100%', padding: 40,
      }}>
        <div style={{
          background: 'var(--bg-card)', borderRadius: 20, padding: 40, maxWidth: 400,
          textAlign: 'center', border: '1px solid var(--border)',
        }}>
          <div style={{
            width: 64, height: 64, borderRadius: '50%',
            background: 'rgba(34,197,94,0.12)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 16px',
          }}>
            <Check size={32} color="rgb(34,197,94)" />
          </div>
          <h2 style={{ color: 'var(--text-primary)', margin: 0, fontSize: 22 }}>
            {(lastSale as Sale & { _queued?: boolean })._queued ? 'Sale Queued Offline' : 'Payment Complete'}
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: 13, margin: '8px 0 20px' }}>
            {(lastSale as Sale & { _queued?: boolean })._queued
              ? 'Sale saved locally and will sync when the backend is reachable.'
              : 'Sale has been recorded successfully'}
          </p>
          <div style={{ marginBottom: 24 }}>
            <p style={{ fontSize: 32, fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
              {formatCurrency(lastSale.amount)}
            </p>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
              {lastSale.payment} · {lastSale.customer}
            </p>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <Button variant="default" size="lg" onClick={handlePrintReceipt} style={{ width: '100%', gap: 8 }}>
              <Printer size={16} /> Print Receipt
            </Button>
            <Button variant="outline" size="lg" onClick={() => { setShowReceipt(false); setLastSale(null); }} style={{ width: '100%' }}>
              New Sale
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // ── Empty State ───────────────────────────────────────────────────────

  if (inventory.length === 0) {
    return (
      <div style={{
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        height: '100%', padding: 40, textAlign: 'center',
      }}>
        <Package size={48} color="var(--text-muted)" style={{ marginBottom: 16 }} />
        <h2 style={{ color: 'var(--text-primary)', margin: 0, fontSize: 20 }}>No Products Available</h2>
        <p style={{ color: 'var(--text-muted)', fontSize: 14, margin: '8px 0 20px', maxWidth: 400 }}>
          Add products to your inventory first before using POS.
        </p>
        <Button variant="default" onClick={() => router.push('/inventory')}>
          Go to Inventory
        </Button>
      </div>
    );
  }

  // ── Main POS Layout ───────────────────────────────────────────────────

  return (
    <div ref={containerRef} style={{
      display: 'flex', height: '100%', gap: 0, background: 'var(--bg-primary)',
      borderRadius: 12, overflow: 'hidden', position: 'relative',
    }}>
      <style>{`@keyframes fadeInOut { 0% { opacity: 0; transform: translateX(-50%) scale(0.9); } 15% { opacity: 1; transform: translateX(-50%) scale(1); } 80% { opacity: 1; } 100% { opacity: 0; } }`}</style>
      {/* Barcode scan flash overlay */}
      {barcodeFlash && (
        <div style={{
          position: 'absolute', top: 16, left: '50%', transform: 'translateX(-50%)',
          zIndex: 100, pointerEvents: 'none',
          padding: '10px 20px', borderRadius: 12,
          background: barcodeFlash.type === 'success'
            ? 'rgba(34,197,94,0.15)'
            : 'rgba(239,68,68,0.15)',
          backdropFilter: 'blur(8px)',
          border: '1px solid',
          borderColor: barcodeFlash.type === 'success'
            ? 'rgba(34,197,94,0.4)'
            : 'rgba(239,68,68,0.4)',
          display: 'flex', alignItems: 'center', gap: 8,
          fontSize: 14, fontWeight: 600,
          color: barcodeFlash.type === 'success' ? 'rgb(22,163,74)' : 'rgb(220,38,38)',
          animation: 'fadeInOut 1.2s ease-out',
        }}>
          <Zap size={18} />
          {barcodeFlash.message}
        </div>
      )}
      {/* ── Left Panel: Products ─────────────────────────────── */}
      <div style={{
        flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0,
        borderRight: '1px solid var(--border)',
      }}>
        {/* Quick-buttons grid */}
        {quickProducts.length > 0 && (
          <div style={{
            padding: '10px 12px', borderBottom: '1px solid var(--border)',
            background: 'var(--bg-card)',
          }}>
            <div style={{
              display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))',
              gap: 6,
            }}>
              {quickProducts.map(product => (
                <button
                  key={product.id}
                  onClick={() => addToCart(product)}
                  disabled={product.stock <= 0}
                  title={`${product.name} — ${formatCurrency(product.price)}`}
                  style={{
                    padding: '8px 10px', borderRadius: 8,
                    border: '1px solid var(--border-subtle)',
                    background: 'linear-gradient(135deg, var(--accent-glow), transparent)' ,
                    cursor: product.stock > 0 ? 'pointer' : 'not-allowed',
                    opacity: product.stock > 0 ? 1 : 0.4,
                    display: 'flex', flexDirection: 'column', gap: 2,
                    textAlign: 'left', transition: 'transform 0.1s, border-color 0.1s',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = 'var(--accent)';
                    e.currentTarget.style.transform = 'scale(1.02)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = 'var(--border-subtle)';
                    e.currentTarget.style.transform = 'none';
                  }}
                >
                  <span style={{
                    fontSize: 12, fontWeight: 600, color: 'var(--text-primary)',
                    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                  }}>{product.name}</span>
                  <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--accent)' }}>
                    {formatCurrency(product.price)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Search bar */}
        <div style={{
          padding: 16, borderBottom: '1px solid var(--border)',
          background: 'var(--bg-secondary)',
        }}>
          <div style={{
            display: 'flex', alignItems: 'center', gap: 10,
            background: 'var(--bg-card)', border: '1px solid var(--border)',
            borderRadius: 12, padding: '10px 14px',
          }}>
            <Search size={18} color="var(--text-muted)" />
            <input
              ref={searchRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search products by name, SKU, or barcode..."
              style={{
                flex: 1, border: 'none', outline: 'none', background: 'transparent',
                fontSize: 14, color: 'var(--text-primary)',
              }}
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
                <X size={16} />
              </button>
            )}
          </div>
          <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 8, marginBottom: 0 }}>
            {filteredProducts.length} product{filteredProducts.length !== 1 ? 's' : ''} found
          </p>
        </div>

        {/* Product grid */}
        <div style={{
          flex: 1, overflowY: 'auto', padding: 12,
          display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))',
          gap: 10, alignContent: 'start',
        }}>            {filteredProducts.map(product => (
            <ProductCard
              key={product.id}
              product={product}
              onAdd={addToCart}
              isPinned={pinnedIds.includes(product.id)}
              onTogglePin={togglePin}
            />
          ))}
          {filteredProducts.length === 0 && (
            <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>
              <Search size={32} style={{ margin: '0 auto 12px', opacity: 0.3 }} />
              <p style={{ fontSize: 14 }}>No products found</p>
            </div>
          )}
        </div>
      </div>

      {/* ── Right Panel: Cart ────────────────────────────────── */}
      <div style={{
        width: 420, display: 'flex', flexDirection: 'column',
        background: 'var(--bg-secondary)', flexShrink: 0,
      }}>
        {/* Customer & Header */}
        <div style={{
          padding: '12px 16px', borderBottom: '1px solid var(--border)',
          background: 'var(--bg-card)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <ShoppingCart size={18} color="var(--accent)" />
              <span style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>
                Cart ({cart.length})
              </span>
              {queueCount > 0 && (
                <button
                  onClick={syncNow}
                  title={syncStatus === 'syncing' ? 'Syncing...' : `${queueCount} sale${queueCount > 1 ? 's' : ''} queued offline — click to sync`}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 4,
                    padding: '2px 8px', borderRadius: 999, border: '1px solid var(--warning)',
                    background: 'rgba(234,179,8,0.08)',
                    fontSize: 10, fontWeight: 600, color: 'var(--warning)',
                    cursor: syncStatus === 'syncing' ? 'default' : 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                >
                  <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--warning)', animation: syncStatus === 'syncing' ? 'pulse 1s infinite' : 'none' }} />
                  {syncStatus === 'syncing' ? 'Syncing...' : `${queueCount} offline`}
                </button>
              )}
            </div>
            {cart.length > 0 && (
              <Button variant="ghost" size="icon-sm" onClick={clearCart} title="Clear cart (Esc)">
                <Trash2 size={15} />
              </Button>
            )}
          </div>

          {/* Customer selector */}
          <div style={{ position: 'relative' }}>
            <button
              onClick={() => setShowCustomerSearch(!showCustomerSearch)}
              style={{
                display: 'flex', alignItems: 'center', gap: 8, width: '100%',
                padding: '8px 12px', borderRadius: 8, border: '1px solid var(--border)',
                background: 'var(--bg-primary)', cursor: 'pointer',
                color: selectedCustomer ? 'var(--text-primary)' : 'var(--text-muted)',
                fontSize: 13, textAlign: 'left',
              }}
            >
              <User size={14} />
              <span style={{ flex: 1 }}>{selectedCustomer ? selectedCustomer.name : 'Walk-in Customer'}</span>
              <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>Change</span>
            </button>

            {showCustomerSearch && (
              <div style={{
                position: 'absolute', top: '100%', left: 0, right: 0, marginTop: 4,
                background: 'var(--bg-glass)', backdropFilter: 'blur(16px)',
                border: '1px solid var(--border)', borderRadius: 12,
                boxShadow: 'var(--shadow-popover)', zIndex: 50, overflow: 'hidden',
              }}>
                <div style={{ padding: 8 }}>
                  <input
                    type="text"
                    value={customerSearch}
                    onChange={(e) => setCustomerSearch(e.target.value)}
                    placeholder="Search customers..."
                    style={{
                      width: '100%', padding: '8px 10px', borderRadius: 8,
                      border: '1px solid var(--border)', background: 'var(--bg-primary)',
                      color: 'var(--text-primary)', fontSize: 13, outline: 'none',
                    }}
                    autoFocus
                  />
                </div>
                <div style={{ maxHeight: 200, overflowY: 'auto' }}>
                  {filteredCustomers.map(customer => (
                    <button
                      key={customer.id}
                      onClick={() => { setSelectedCustomer(customer); setShowCustomerSearch(false); setCustomerSearch(''); }}
                      style={{
                        width: '100%', padding: '8px 12px', textAlign: 'left',
                        background: selectedCustomer?.id === customer.id ? 'var(--accent-glow)' : 'transparent',
                        border: 'none', cursor: 'pointer', fontSize: 13, color: 'var(--text-primary)',
                        display: 'flex', flexDirection: 'column', gap: 2,
                      }}
                    >
                      <span style={{ fontWeight: 600 }}>{customer.name}</span>
                      <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{customer.phone}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Cart items */}
        <div style={{
          flex: 1, overflowY: 'auto', padding: 12,
          display: 'flex', flexDirection: 'column', gap: 8,
        }}>
          {cart.length === 0 ? (
            <div style={{
              display: 'flex', flexDirection: 'column', alignItems: 'center',
              justifyContent: 'center', height: '100%', color: 'var(--text-muted)', textAlign: 'center',
              padding: 40,
            }}>
              <ShoppingCart size={40} style={{ opacity: 0.2, marginBottom: 12 }} />
              <p style={{ fontSize: 14, margin: 0 }}>Cart is empty</p>
              <p style={{ fontSize: 12, marginTop: 4 }}>Search and add products from the left panel</p>
              <div style={{ marginTop: 16, fontSize: 11, color: 'var(--text-muted)', opacity: 0.6 }}>
                <p>⏎ Enter to pay · Esc to clear cart</p>
              </div>
            </div>
          ) : (
            cart.map((item, index) => (
              <CartRow
                key={item.productId}
                item={item}
                index={index}
                onChange={updateCartItem}
                onRemove={removeFromCart}
              />
            ))
          )}
        </div>

        {/* Payment & totals */}
        {cart.length > 0 && (
          <div style={{
            borderTop: '1px solid var(--border)', padding: 16,
            background: 'var(--bg-card)',
          }}>
            {/* Totals */}
            <div style={{ marginBottom: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'var(--text-secondary)', marginBottom: 4 }}>
                <span>Subtotal</span>
                <span>{formatCurrency(cartTotals.subtotal)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'var(--text-secondary)', marginBottom: 4 }}>
                <span>VAT (13%)</span>
                <span>{formatCurrency(cartTotals.vatAmount)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 20, fontWeight: 800, color: 'var(--text-primary)', borderTop: '1px solid var(--border)', paddingTop: 8 }}>
                <span>Total</span>
                <span>{formatCurrency(cartTotals.total)}</span>
              </div>
            </div>

            {/* Payment methods */}
            <div style={{ marginBottom: 16 }}>
              <p style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 0.5, margin: '0 0 8px' }}>
                Payment Method
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
                {POS_PAYMENT_METHODS.map(method => {
                  const Icon = paymentIcons[method];
                  return (
                    <button
                      key={method}
                      onClick={() => setPaymentMethod(method)}
                      style={{
                        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
                        padding: '8px 4px', borderRadius: 8,
                        border: paymentMethod === method ? '2px solid var(--accent)' : '1px solid var(--border)',
                        background: paymentMethod === method ? 'var(--accent-glow)' : 'var(--bg-primary)',
                        cursor: 'pointer', fontSize: 10, fontWeight: 600, color: 'var(--text-primary)',
                        transition: 'border-color 0.15s, background 0.15s',
                      }}
                    >
                      <Icon size={16} />
                      {method}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Pay button */}
            <Button
              variant="default"
              size="lg"
              onClick={handlePay}
              disabled={isProcessing}
              style={{
                width: '100%', height: 52, fontSize: 17, fontWeight: 700, gap: 8,
                background: 'linear-gradient(135deg, oklch(0.55 0.18 160), oklch(0.50 0.14 170))',
                color: '#fff',
              }}
            >
              {isProcessing ? (
                <><Loader2 size={18} className="animate-spin" /> Processing...</>
              ) : (
                <><Check size={20} /> Pay {formatCurrency(cartTotals.total)}</>
              )}
            </Button>
            <p style={{ fontSize: 10, color: 'var(--text-muted)', textAlign: 'center', marginTop: 6 }}>
              ⏎ Enter to pay
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
