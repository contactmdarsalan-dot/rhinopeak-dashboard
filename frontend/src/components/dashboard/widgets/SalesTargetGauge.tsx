'use client';

import { useMemo } from 'react';
import { useAppStore } from '@/lib/store';
import { formatCurrency } from '@/lib/utils';

export function SalesTargetGauge() {
  const sales = useAppStore((s) => s.sales);
  const settings = useAppStore((s) => s.settings);

  const monthlySales = useMemo(() => {
    const month = new Date().toISOString().slice(0, 7);
    return sales
      .filter((s) => !s.deletedAt && s.date.startsWith(month))
      .reduce((sum, s) => sum + (s.amount || 0), 0);
  }, [sales]);

  // Estimate target from last 3 months average * 1.1
  const target = useMemo(() => {
    const now = new Date();
    const months: number[] = [];
    for (let i = 1; i <= 3; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const prefix = d.toISOString().slice(0, 7);
      const total = sales
        .filter((s) => !s.deletedAt && s.date.startsWith(prefix))
        .reduce((sum, s) => sum + (s.amount || 0), 0);
      months.push(total);
    }
    const avg = months.length > 0 ? months.reduce((a, b) => a + b, 0) / months.length : monthlySales * 1.1;
    return avg * 1.1;
  }, [sales, monthlySales]);

  const pct = target > 0 ? Math.min(Math.round((monthlySales / target) * 100), 100) : 0;
  const color = pct >= 100 ? 'text-green-600 stroke-green-500' : pct >= 70 ? 'text-amber-600 stroke-amber-500' : 'text-red-600 stroke-red-500';

  return (
    <div className="p-3 flex flex-col items-center justify-center text-center">
      <div className="relative w-20 h-20 mb-2">
        <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80">
          <circle cx="40" cy="40" r="32" fill="none" stroke="#e5e7eb" strokeWidth="6" />
          <circle cx="40" cy="40" r="32" fill="none" className={color} strokeWidth="6" strokeLinecap="round"
            strokeDasharray={`${(pct / 100) * 201} 201`} />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className={`text-lg font-bold ${color.split(' ')[0]}`}>{pct}%</span>
        </div>
      </div>
      <span className="text-[10px] text-muted-foreground">Monthly Target</span>
      <span className="text-xs font-semibold mt-0.5">{formatCurrency(monthlySales)} / {formatCurrency(target)}</span>
    </div>
  );
}
