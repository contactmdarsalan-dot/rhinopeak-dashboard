'use client';

import { AlertTriangle } from 'lucide-react';
import { useRouter } from 'next/navigation';
import type { FraudDetectionResult } from '@/lib/api';

export function FraudAlertWidget({ data }: { data: FraudDetectionResult }) {
  const router = useRouter();
  if (data.highCount === 0) return null;

  return (
    <div className="rounded-xl border border-red-200 bg-red-50 p-4">
      <div className="flex items-center gap-2 mb-3">
        <AlertTriangle size={16} className="text-red-600" />
        <span className="text-sm font-semibold text-red-800">
          {data.highCount} Fraud Alert{data.highCount > 1 ? 's' : ''}
        </span>
        <span className="text-[10px] text-red-600 bg-red-100 px-2 py-0.5 rounded-full ml-auto">
          {data.alertCount} total
        </span>
      </div>
      <div className="space-y-2">
        {data.fraudAlerts.slice(0, 3).map((alert, i) => (
          <div key={i} className="flex items-start gap-2 text-sm">
            <AlertTriangle size={12} className="text-red-500 mt-0.5 flex-shrink-0" />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-red-700">{alert.title}</div>
              <p className="text-[11px] text-red-600/80 line-clamp-1">{alert.description}</p>
            </div>
          </div>
        ))}
      </div>
      <button onClick={() => router.push('/advisor')} className="mt-2 text-xs font-medium text-red-700 hover:text-red-800 underline underline-offset-2">
        Review all alerts
      </button>
    </div>
  );
}
