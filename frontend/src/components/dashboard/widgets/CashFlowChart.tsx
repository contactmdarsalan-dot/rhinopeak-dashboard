'use client';

import { useMemo } from 'react';
import { format, subDays } from 'date-fns';
import { Card, CardContent } from '@/components/ui/card';
import { useAppStore } from '@/lib/store';
import { formatCurrency } from '@/lib/utils';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';

export function CashFlowChart() {
  const sales = useAppStore((s) => s.sales);
  const expenses = useAppStore((s) => s.expenses);
  const cashBankAccounts = useAppStore((s) => s.cashBankAccounts);

  const activeSales = useMemo(() => sales.filter((s) => !s.deletedAt && s.status === 'Completed'), [sales]);

  const chartData = useMemo(() => {
    const weekly: Record<string, { inflow: number; outflow: number }> = {};
    for (let w = 11; w >= 0; w--) {
      const start = subDays(new Date(), w * 7 + 6);
      const weekLabel = format(start, 'MMM d');
      weekly[weekLabel] = { inflow: 0, outflow: 0 };
    }
    for (const s of activeSales) {
      const d = new Date(s.date);
      for (const w of Object.keys(weekly)) {
        const weekStart = new Date(w + ' ' + new Date().getFullYear());
        if (Math.abs(d.getTime() - weekStart.getTime()) < 7 * 86400000) {
          weekly[w].inflow += s.amount;
          break;
        }
      }
    }
    for (const e of expenses) {
      if (!e.date) continue;
      const d = new Date(e.date);
      for (const w of Object.keys(weekly)) {
        const weekStart = new Date(w + ' ' + new Date().getFullYear());
        if (Math.abs(d.getTime() - weekStart.getTime()) < 7 * 86400000) {
          weekly[w].outflow += e.amount;
          break;
        }
      }
    }
    return Object.entries(weekly).map(([week, d]) => ({
      week,
      inflow: d.inflow,
      outflow: d.outflow,
      net: d.inflow - d.outflow,
    }));
  }, [activeSales, expenses]);

  const cashBalance = useMemo(() => {
    let total = 0;
    for (const acc of (cashBankAccounts || [])) total += acc.balance || 0;
    return total;
  }, [cashBankAccounts]);

  const hasData = chartData.some((d) => d.inflow > 0 || d.outflow > 0);

  return (
    <Card className="shadow-sm">
      <CardContent className="p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold">Cash Flow</h3>
          <span className="text-xs font-medium text-muted-foreground">
            Balance: <span className="text-emerald-600 font-semibold">{formatCurrency(cashBalance)}</span>
          </span>
        </div>
        {hasData ? (
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" strokeOpacity={0.4} />
                <XAxis dataKey="week" tick={{ fontSize: 9 }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false} tickFormatter={(v: number) => v >= 1000 ? `${(v / 1000).toFixed(0)}k` : String(v)} />
                <Tooltip
                  contentStyle={{ background: 'var(--bg-glass)', backdropFilter: 'blur(8px)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }}
                  labelStyle={{ color: 'var(--text-primary)', fontWeight: 600 }}
                />
                <ReferenceLine y={0} stroke="var(--border)" />
                <Bar dataKey="inflow" name="Inflow" fill="#22c55e" radius={[3, 3, 0, 0]} />
                <Bar dataKey="outflow" name="Outflow" fill="#f43f5e" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="h-48 flex items-center justify-center text-sm text-muted-foreground">
            No cash flow data yet.
          </div>
        )}
      </CardContent>
    </Card>
  );
}
