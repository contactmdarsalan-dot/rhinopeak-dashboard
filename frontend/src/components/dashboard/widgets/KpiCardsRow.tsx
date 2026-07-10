'use client';

import { useMemo } from 'react';
import { DollarSign, TrendingUp, ArrowUpRight, ArrowDownRight, Wallet, ShoppingBag, UserPlus, Package } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { useAppStore } from '@/lib/store';
import { formatCurrency } from '@/lib/utils';

export interface KpiData {
  todayRev: number;
  monthRev: number;
  profit: number;
  outstanding: number;
  cashTotal: number;
  totalOrders: number;
  newCusts: number;
  lowStock: number;
  monthExp: number;
  growth: number;
}

export function KpiCardsRow({ data }: { data: KpiData }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      <KpiCard label="Today's Revenue" value={data.todayRev} icon={<DollarSign className="w-4 h-4" />} />
      <KpiCard label="Monthly Revenue" value={data.monthRev} icon={<TrendingUp className="w-4 h-4" />} />
      <KpiCard label="Profit" value={data.profit} icon={<ArrowUpRight className="w-4 h-4" />} color={data.profit >= 0 ? 'text-green-600' : 'text-red-600'} />
      <KpiCard label="Outstanding" value={data.outstanding} icon={<ArrowDownRight className="w-4 h-4" />} color="text-amber-600" />
      <KpiCard label="Cash Balance" value={data.cashTotal} icon={<Wallet className="w-4 h-4" />} />
      <KpiCard label="Orders" value={data.totalOrders} icon={<ShoppingBag className="w-4 h-4" />} />
      <KpiCard label="New Customers" value={data.newCusts} icon={<UserPlus className="w-4 h-4" />} />
      <KpiCard label="Low Stock" value={data.lowStock} icon={<Package className="w-4 h-4" />} color={data.lowStock > 0 ? 'text-amber-600' : ''} />
    </div>
  );
}

function KpiCard({ label, value, icon, color }: { label: string; value: string | number; icon: React.ReactNode; color?: string }) {
  return (
    <Card className="shadow-sm">
      <CardContent className="p-5">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-medium text-muted-foreground">{label}</span>
          <div className={`w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center ${color || 'text-primary'}`}>{icon}</div>
        </div>
        <div className={`text-2xl font-bold ${color || ''}`}>{typeof value === 'number' ? formatCurrency(value) : value}</div>
      </CardContent>
    </Card>
  );
}

export function useKpiData() {
  const sales = useAppStore((s) => s.sales);
  const customers = useAppStore((s) => s.customers);
  const expenses = useAppStore((s) => s.expenses);
  const inventory = useAppStore((s) => s.inventory);
  const cashBankAccounts = useAppStore((s) => s.cashBankAccounts);

  const today = new Date().toISOString().slice(0, 10);
  const thisMonth = new Date().toISOString().slice(0, 7);
  const prevMonth = new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1).toISOString().slice(0, 7);

  return useMemo(() => {
    const activeSales = sales.filter((s) => !s.deletedAt);
    const completedSales = activeSales.filter((s) => s.status === 'Completed');
    const activeInventory = inventory.filter((i) => i.active !== false);

    let todayRev = 0, monthRev = 0, prevRev = 0, monthExp = 0, outstanding = 0, cashTotal = 0;

    for (const s of completedSales) {
      if (s.date === today) todayRev += s.amount;
      if (s.date.startsWith(thisMonth)) monthRev += s.amount;
      if (s.date.startsWith(prevMonth)) prevRev += s.amount;
    }
    for (const s of activeSales) {
      if (s.status === 'Pending') outstanding += s.amount;
    }
    for (const e of expenses) {
      if (e.date?.startsWith(thisMonth)) monthExp += e.amount;
    }
    for (const acc of (cashBankAccounts || [])) {
      cashTotal += acc.balance || 0;
    }

    const profit = monthRev - monthExp;
    const newCusts = customers.filter((c) => c.lastOrder?.startsWith(thisMonth)).length;
    const lowStock = activeInventory.filter((i) => i.status === 'Low Stock' || i.status === 'Out of Stock').length;
    const growth = prevRev ? ((monthRev - prevRev) / prevRev) * 100 : 0;

    return {
      todayRev, monthRev, profit, outstanding, cashTotal,
      totalOrders: activeSales.length, newCusts, lowStock, monthExp, growth,
    } as KpiData;
  }, [sales, customers, expenses, inventory, cashBankAccounts]);
}
