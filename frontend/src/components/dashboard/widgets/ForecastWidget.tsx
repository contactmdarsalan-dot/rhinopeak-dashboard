'use client';

import { TrendingUp } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { formatCurrency } from '@/lib/utils';
import type { ForecastResult } from '@/lib/api';

export function ForecastWidget({ data }: { data: ForecastResult }) {
  const router = useRouter();
  if (data.period.totalDays === 0) return null;

  return (
    <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-4">
      <div className="flex items-center gap-2 mb-3">
        <TrendingUp size={16} className="text-indigo-600" />
        <span className="text-sm font-semibold text-indigo-800">Forecast & Demand</span>
        <span className={`text-[10px] px-2 py-0.5 rounded-full ml-auto font-medium ${
          data.trend.direction === 'up' ? 'bg-green-100 text-green-700' :
          data.trend.direction === 'down' ? 'bg-red-100 text-red-700' :
          'bg-indigo-100 text-indigo-600'
        }`}>
          {data.trend.direction === 'up' ? 'Growing' : data.trend.direction === 'down' ? 'Declining' : 'Stable'}
          {' '}({data.trend.percentage > 0 ? '+' : ''}{data.trend.percentage}%)
        </span>
      </div>
      <div className="grid grid-cols-3 gap-3 text-xs">
        <div className="bg-white/60 rounded-lg p-2.5 text-center">
          <div className="text-indigo-600 font-semibold text-sm">{formatCurrency(data.revenueForecast.next30Days)}</div>
          <div className="text-indigo-500/70 mt-0.5">30-day forecast</div>
        </div>
        <div className="bg-white/60 rounded-lg p-2.5 text-center">
          <div className="text-indigo-600 font-semibold text-sm">{data.salesForecast.next7Days}</div>
          <div className="text-indigo-500/70 mt-0.5">7-day sales</div>
        </div>
        <div className="bg-white/60 rounded-lg p-2.5 text-center">
          <div className="text-indigo-600 font-semibold text-sm">{formatCurrency(data.monthlyProjection.projectedEndOfMonth)}</div>
          <div className="text-indigo-500/70 mt-0.5">Month projection</div>
        </div>
      </div>
      {data.inventoryForecast.lowStockCount > 0 && (
        <div className="mt-2 text-[11px] text-indigo-600">
          {data.inventoryForecast.lowStockCount} items low stock &middot; {data.inventoryForecast.restockRecommendations.length} restock suggestions
        </div>
      )}
    </div>
  );
}
