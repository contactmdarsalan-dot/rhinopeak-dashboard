'use client';
import { useEffect, useState, useCallback } from 'react';
import { Search, ArrowRight, LayoutDashboard, ShoppingCart, Package, Users, Calculator, FileText, Settings, Factory, CreditCard, Puzzle, Brain, BarChart3, MessageCircle, Sparkles, Store, Hotel, Pill, UtensilsCrossed, HardHat, Truck, type LucideIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { sp, br, fs } from '@/lib/layout';

interface CommandItem {
  id: string;
  label: string;
  href: string;
  icon: LucideIcon;
  category: string;
}

const COMMANDS: CommandItem[] = [
  { id: 'dashboard', label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard, category: 'Workspace' },
  { id: 'manufacturing', label: 'Manufacturing', href: '/manufacturing', icon: Factory, category: 'Workspace' },
  { id: 'sales', label: 'Sales', href: '/sales', icon: ShoppingCart, category: 'Sales & Inventory' },
  { id: 'purchases', label: 'Purchases', href: '/purchases', icon: ShoppingCart, category: 'Sales & Inventory' },
  { id: 'inventory', label: 'Inventory', href: '/inventory', icon: Package, category: 'Sales & Inventory' },
  { id: 'wms', label: 'Warehouse (WMS)', href: '/wms', icon: Package, category: 'Sales & Inventory' },
  { id: 'procurement', label: 'Procurement', href: '/procurement', icon: ShoppingCart, category: 'Sales & Inventory' },
  { id: 'invoicing', label: 'Invoicing', href: '/invoicing', icon: FileText, category: 'Sales & Inventory' },
  { id: 'expenses', label: 'Expenses', href: '/expenses', icon: CreditCard, category: 'Finance' },
  { id: 'accounting', label: 'Accounting', href: '/accounting', icon: Calculator, category: 'Finance' },
  { id: 'bank-reconciliation', label: 'Bank Reconciliation', href: '/bank-reconciliation', icon: CreditCard, category: 'Finance' },
  { id: 'bank-feeds', label: 'Bank Feeds', href: '/bank-feeds', icon: CreditCard, category: 'Finance' },
  { id: 'e-invoice', label: 'E-Invoicing & Forex', href: '/e-invoice', icon: FileText, category: 'Finance' },
  { id: 'tax-compliance', label: 'Tax Compliance', href: '/tax-compliance', icon: Calculator, category: 'Finance' },
  { id: 'qc', label: 'Quality Control', href: '/qc-advanced', icon: Package, category: 'Manufacturing' },
  { id: 'costing', label: 'Costing Engine', href: '/costing-advanced', icon: Calculator, category: 'Manufacturing' },
  { id: 'labor', label: 'Labor Tracking', href: '/labor-tracking', icon: Users, category: 'Manufacturing' },
  { id: 'customers', label: 'Customers', href: '/customers', icon: Users, category: 'Relations' },
  { id: 'parties', label: 'Parties', href: '/parties', icon: Users, category: 'Relations' },
  { id: 'reports', label: 'Reports', href: '/reports', icon: FileText, category: 'Tools' },
  { id: 'plugins-marketplace', label: 'Plugins Marketplace', href: '/plugins-marketplace', icon: Puzzle, category: 'Tools' },
  { id: 'advisor', label: 'AI Business Advisor', href: '/advisor', icon: Brain, category: 'AI & Insights' },
  { id: 'ai-chat', label: 'AI Chat', href: '/ai-chat', icon: MessageCircle, category: 'AI & Insights' },
  { id: 'analytics', label: 'Analytics & Reports', href: '/analytics', icon: BarChart3, category: 'AI & Insights' },
  { id: 'forecast', label: 'Forecasting', href: '/analytics', icon: Sparkles, category: 'AI & Insights' },
  { id: 'settings', label: 'Settings', href: '/settings', icon: Settings, category: 'Tools' },
  { id: 'credit-notes', label: 'Credit Notes', href: '/credit-notes', icon: FileText, category: 'Finance' },
  { id: 'debit-notes', label: 'Debit Notes', href: '/debit-notes', icon: FileText, category: 'Finance' },
  { id: 'cash-bank', label: 'Cash & Bank', href: '/cash-bank', icon: CreditCard, category: 'Finance' },
  { id: 'payroll', label: 'Payroll', href: '/payroll', icon: Users, category: 'HR & Team' },
  { id: 'team', label: 'Team Members', href: '/team', icon: Users, category: 'HR & Team' },
  { id: 'pos', label: 'Point of Sale', href: '/pos', icon: ShoppingCart, category: 'Sales & Inventory' },
  { id: 'stock-transfers', label: 'Stock Transfers', href: '/stock-transfers', icon: Package, category: 'Sales & Inventory' },
  { id: 'scan-bill', label: 'Scan Bill (AI)', href: '/scan-bill', icon: Brain, category: 'AI & Insights' },
  { id: 'reminders', label: 'Reminders', href: '/reminders', icon: FileText, category: 'Tools' },
  { id: 'documents', label: 'Documents', href: '/documents', icon: FileText, category: 'Tools' },
  { id: 'audit-trail', label: 'Audit Trail', href: '/audit-trail', icon: FileText, category: 'Tools' },
];

export function CommandPalette({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const router = useRouter();

  const filtered = query
    ? COMMANDS.filter(c => c.label.toLowerCase().includes(query.toLowerCase()) || c.category.toLowerCase().includes(query.toLowerCase()))
    : COMMANDS;

  const execute = useCallback((href: string) => {
    router.push(href);
    onClose();
    setQuery('');
  }, [router, onClose]);

  useEffect(() => {
     
    if (!isOpen) { setQuery(''); return; }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); setSelectedIndex(i => Math.min(i + 1, filtered.length - 1)); }
      if (e.key === 'ArrowUp') { e.preventDefault(); setSelectedIndex(i => Math.max(i - 1, 0)); }
      if (e.key === 'Enter' && filtered[selectedIndex]) { execute(filtered[selectedIndex].href); }
      if (e.key === 'Escape') { onClose(); }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, filtered, selectedIndex, execute, onClose]);

   
  useEffect(() => { setSelectedIndex(0); }, [query]);

  useEffect(() => {
    const handleGlobal = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); onClose(); }
    };
    window.addEventListener('keydown', handleGlobal);
    return () => window.removeEventListener('keydown', handleGlobal);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 9999, display: 'flex', alignItems: 'flex-start', justifyContent: 'center',
      paddingTop: '10vh', background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)',
    }} onClick={onClose}>
      <div onClick={e => e.stopPropagation()} style={{
        background: 'var(--bg-card)', borderRadius: br.xl, border: '1px solid var(--border)',
        boxShadow: '0 20px 60px rgba(0,0,0,0.3)', width: '90%', maxWidth: 560, overflow: 'hidden',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: sp.md, padding: sp.xl, borderBottom: '1px solid var(--border)' }}>
          <Search size={18} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
          <input autoFocus value={query} onChange={e => setQuery(e.target.value)} placeholder="Go to anything..."
            style={{ flex: 1, border: 'none', outline: 'none', background: 'transparent', fontSize: fs.lg, color: 'var(--text-primary)' }} />
          <kbd style={{ fontSize: fs.xs, color: 'var(--text-muted)', background: 'var(--bg-muted)', padding: `${sp.xs}px ${sp.sm}px`, borderRadius: br.sm }}>ESC</kbd>
        </div>
        <div style={{ maxHeight: 360, overflow: 'auto', padding: sp.sm }}>
          {filtered.length === 0 && (
            <div style={{ padding: sp.xl, textAlign: 'center', color: 'var(--text-muted)' }}>No results</div>
          )}
          {(() => {
            const groups: Record<string, CommandItem[]> = {};
            filtered.forEach(c => { (groups[c.category] = groups[c.category] || []).push(c); });
            return Object.entries(groups).map(([cat, items]) => (
              <div key={cat}>
                <div style={{ padding: `${sp.sm}px ${sp.md}px`, fontSize: fs.xs, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{cat}</div>
                {items.map((item, idx) => {
                  const globalIdx = filtered.indexOf(item);
                  return (
                    <div key={item.id} onClick={() => execute(item.href)}
                      style={{
                        display: 'flex', alignItems: 'center', gap: sp.md, padding: `${sp.sm}px ${sp.md}px`,
                        borderRadius: br.md, cursor: 'pointer', transition: 'background 0.1s',
                        background: globalIdx === selectedIndex ? 'var(--accent)' : 'transparent',
                        color: globalIdx === selectedIndex ? 'var(--accent-foreground)' : 'var(--text-primary)',
                      }}>
                      <item.icon size={16} style={{ opacity: 0.6, flexShrink: 0 }} />
                      <span style={{ flex: 1, fontSize: fs.sm }}>{item.label}</span>
                      <ArrowRight size={14} style={{ opacity: 0.3, flexShrink: 0 }} />
                    </div>
                  );
                })}
              </div>
            ));
          })()}
        </div>
      </div>
    </div>
  );
}
