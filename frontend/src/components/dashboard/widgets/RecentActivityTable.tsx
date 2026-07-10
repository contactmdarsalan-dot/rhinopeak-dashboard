'use client';

import { useMemo } from 'react';
import { Clock, ArrowRight } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { useAppStore } from '@/lib/store';
import { formatCurrency } from '@/lib/utils';

export function RecentActivityTable() {
  const sales = useAppStore((s) => s.sales);
  const activeSales = useMemo(() => sales.filter((s) => !s.deletedAt), [sales]);
  const recentSales = useMemo(() =>
    [...activeSales].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 5),
    [activeSales]
  );

  return (
    <div className="p-3">
      <div className="flex items-center gap-2 mb-3">
        <Clock size={14} className="text-muted-foreground" />
        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Recent Activity</span>
      </div>
      {recentSales.length === 0 ? (
        <p className="text-xs text-muted-foreground text-center py-6">No sales yet.</p>
      ) : (
        <div className="divide-y divide-[var(--border-subtle)]">
          {recentSales.map((sale) => (
            <div key={sale.id || sale.invoiceNo} className="flex items-center justify-between py-2.5">
              <div className="min-w-0">
                <p className="text-xs font-medium truncate">{sale.customer || 'Walk-in'}</p>
                <p className="text-[10px] text-muted-foreground">{sale.date} · {sale.invoiceNo}</p>
              </div>
              <span className="text-xs font-semibold flex-shrink-0">{formatCurrency(sale.amount)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
