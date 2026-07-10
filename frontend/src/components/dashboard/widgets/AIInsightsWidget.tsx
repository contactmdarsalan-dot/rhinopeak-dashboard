'use client';

import { AlertTriangle, Lightbulb, Zap } from 'lucide-react';
import { useRouter } from 'next/navigation';
import type { AdvisorInsight } from '@/lib/api';

export function AIInsightsWidget({ insights }: { insights: AdvisorInsight[] }) {
  const router = useRouter();
  if (insights.length === 0) return null;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
      {insights.slice(0, 3).map((insight, i) => {
        const isCritical = insight.severity === 'critical';
        const isWarning = insight.severity === 'warning';
        return (
          <div key={i} className={`rounded-xl border p-3 flex items-start gap-2 text-sm ${
            isCritical ? 'bg-red-50 border-red-200' : isWarning ? 'bg-amber-50 border-amber-200' : 'bg-blue-50 border-blue-200'
          }`}>
            {isCritical ? <AlertTriangle size={14} className="text-red-600 mt-0.5 flex-shrink-0" /> :
             isWarning ? <AlertTriangle size={14} className="text-amber-600 mt-0.5 flex-shrink-0" /> :
             <Lightbulb size={14} className="text-blue-600 mt-0.5 flex-shrink-0" />}
            <div className="min-w-0">
              <div className={`font-semibold text-xs ${isCritical ? 'text-red-800' : isWarning ? 'text-amber-800' : 'text-blue-800'}`}>
                {insight.title}
              </div>
              <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-2">{insight.description}</p>
            </div>
          </div>
        );
      })}
      <button onClick={() => router.push('/advisor')} className="flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-[var(--border-subtle)] p-3 text-xs text-muted-foreground hover:border-purple-300 hover:text-purple-700 hover:bg-purple-50 transition-all">
        <Zap size={12} />
        View all insights
      </button>
    </div>
  );
}
