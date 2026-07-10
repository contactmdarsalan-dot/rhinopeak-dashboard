'use client';

import { useRouter } from 'next/navigation';
import { Plus, ScanLine, BarChart2, ShoppingCart, FileText, Package, UserPlus, DollarSign, Zap } from 'lucide-react';

const ACTIONS = [
  { label: 'New Sale', href: '/sales', icon: ShoppingCart, color: 'bg-blue-100 text-blue-700' },
  { label: 'Add Customer', href: '/customers', icon: UserPlus, color: 'bg-green-100 text-green-700' },
  { label: 'Add Product', href: '/inventory', icon: Package, color: 'bg-purple-100 text-purple-700' },
  { label: 'Record Expense', href: '/expenses', icon: DollarSign, color: 'bg-amber-100 text-amber-700' },
  { label: 'Scan Bill', href: '/scan-bill', icon: ScanLine, color: 'bg-indigo-100 text-indigo-700' },
  { label: 'Create Invoice', href: '/invoicing', icon: FileText, color: 'bg-rose-100 text-rose-700' },
  { label: 'View Reports', href: '/analytics', icon: BarChart2, color: 'bg-teal-100 text-teal-700' },
];

export function QuickActions() {
  const router = useRouter();
  return (
    <div className="p-3">
      <div className="flex items-center gap-2 mb-3">
        <Zap size={14} className="text-muted-foreground" />
        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Quick Actions</span>
      </div>
      <div className="grid grid-cols-4 gap-2">
        {ACTIONS.map((a) => (
          <button
            key={a.href}
            onClick={() => router.push(a.href)}
            className="flex flex-col items-center gap-1.5 p-2.5 rounded-xl border border-[var(--border-subtle)] hover:border-primary/30 hover:bg-accent/5 transition-all"
          >
            <div className={`w-8 h-8 rounded-lg ${a.color} flex items-center justify-center`}>
              <a.icon size={14} />
            </div>
            <span className="text-[10px] font-medium text-muted-foreground text-center leading-tight">{a.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}


