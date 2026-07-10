'use client';

import { UserPlus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import type { ChurnPredictionResult } from '@/lib/api';

export function ChurnPredictionsWidget({ data }: { data: ChurnPredictionResult }) {
  const router = useRouter();
  if (data.totalAtRisk === 0) return null;

  return (
    <div className="rounded-xl border border-rose-200 bg-rose-50 p-4">
      <div className="flex items-center gap-2 mb-3">
        <UserPlus size={16} className="text-rose-600" />
        <span className="text-sm font-semibold text-rose-800">At-Risk Customers</span>
        <span className="text-[10px] text-rose-600 bg-rose-100 px-2 py-0.5 rounded-full ml-auto">
          {data.highRiskCount} high risk
        </span>
      </div>
      <div className="flex items-center gap-4 mb-3 text-xs text-rose-700">
        <span>{data.totalAtRisk} of {data.totalCustomers} customers</span>
        <span className="font-semibold">{data.churnRate}% churn rate</span>
      </div>
      <div className="space-y-2">
        {data.churnPredictions.slice(0, 3).map((p, i) => (
          <div key={i} className="flex items-start gap-2 text-sm">
            <div className={`w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0 ${p.severity === 'high' ? 'bg-rose-500' : 'bg-rose-300'}`} />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-rose-700">{p.customerName}</div>
              <p className="text-[11px] text-rose-600/80 line-clamp-1">{p.reasons[0]}</p>
            </div>
          </div>
        ))}
      </div>
      <button onClick={() => router.push('/customers')} className="mt-2 text-xs font-medium text-rose-700 hover:text-rose-800 underline underline-offset-2">
        View customer retention
      </button>
    </div>
  );
}
