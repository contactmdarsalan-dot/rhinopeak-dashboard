'use client';

import { DollarSign } from 'lucide-react';
import { useRouter } from 'next/navigation';
import type { TaxSuggestionResult } from '@/lib/api';

export function TaxSuggestionsWidget({ data }: { data: TaxSuggestionResult }) {
  const router = useRouter();
  if (data.suggestionCount === 0) return null;

  return (
    <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
      <div className="flex items-center gap-2 mb-3">
        <DollarSign size={16} className="text-blue-600" />
        <span className="text-sm font-semibold text-blue-800">Tax Suggestions</span>
        <span className="text-[10px] text-blue-600 bg-blue-100 px-2 py-0.5 rounded-full ml-auto">
          {data.suggestionCount} tips
        </span>
      </div>
      <div className="space-y-2">
        {data.taxSuggestions.slice(0, 3).map((s, i) => (
          <div key={i} className="flex items-start gap-2 text-sm">
            <div className={`w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0 ${s.priority === 'critical' || s.priority === 'high' ? 'bg-blue-500' : 'bg-blue-300'}`} />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-blue-700">{s.title}</div>
              <p className="text-[11px] text-blue-600/80 line-clamp-1">{s.description}</p>
            </div>
          </div>
        ))}
      </div>
      <button onClick={() => router.push('/advisor')} className="mt-2 text-xs font-medium text-blue-700 hover:text-blue-800 underline underline-offset-2">
        View all tax tips
      </button>
    </div>
  );
}
