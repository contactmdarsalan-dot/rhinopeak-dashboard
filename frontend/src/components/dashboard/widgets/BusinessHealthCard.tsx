'use client';

import { useEffect, useState } from 'react';
import { Heart, TrendingUp, TrendingDown, AlertTriangle, RefreshCw, Zap } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { fetchAdvisorHealthScore } from '@/lib/api';
import type { AdvisorHealthScore } from '@/lib/api';

export function BusinessHealthCard() {
  const [hs, setHs] = useState<AdvisorHealthScore | null>(null);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    fetchAdvisorHealthScore()
      .then(setHs)
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  if (loading) {
    return (
      <Card className="shadow-sm animate-pulse">
        <CardContent className="p-4 flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-gray-200" />
          <div className="flex-1 space-y-2"><div className="h-4 bg-gray-200 rounded w-1/3" /><div className="h-3 bg-gray-200 rounded w-1/2" /></div>
        </CardContent>
      </Card>
    );
  }

  if (!hs) return null;

  const scoreColor = hs.score >= 70 ? 'text-green-600' : hs.score >= 50 ? 'text-amber-600' : 'text-red-600';
  const bgGradient = hs.score >= 70 ? 'from-green-50 to-emerald-50 border-green-200'
    : hs.score >= 50 ? 'from-amber-50 to-yellow-50 border-amber-200'
    : 'from-red-50 to-rose-50 border-red-200';
  const ringColor = hs.score >= 70 ? 'stroke-green-500' : hs.score >= 50 ? 'stroke-amber-500' : 'stroke-red-500';

  return (
    <Card className={`shadow-sm bg-gradient-to-br ${bgGradient}`}>
      <CardContent className="p-4">
        <div className="flex items-center gap-4">
          {/* Gauge */}
          <div className="relative w-16 h-16 flex-shrink-0">
            <svg className="w-16 h-16 -rotate-90" viewBox="0 0 80 80">
              <circle cx="40" cy="40" r="34" fill="none" stroke="#e5e7eb" strokeWidth="6" />
              <circle cx="40" cy="40" r="34" fill="none" className={ringColor} strokeWidth="6" strokeLinecap="round"
                strokeDasharray={`${(hs.score / 100) * 213.6} 213.6`} />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className={`text-lg font-bold ${scoreColor}`}>{hs.score}</span>
            </div>
          </div>

          {/* Details */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <Heart size={14} className={hs.score >= 70 ? 'text-green-600' : hs.score >= 50 ? 'text-amber-600' : 'text-red-600'} />
              <span className="text-sm font-semibold">Business Health</span>
              <span className={`text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded-full ${scoreColor} bg-white/80`}>{hs.grade}</span>
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
              {Object.entries(hs.components).slice(0, 4).map(([key, val]) => (
                <span key={key} className="flex items-center gap-1">
                  <span className="capitalize">{key.replace(/_/g, ' ')}</span>
                  <span className={`font-medium ${val >= 12 ? 'text-green-600' : val >= 8 ? 'text-amber-600' : 'text-red-600'}`}>{val}</span>
                </span>
              ))}
            </div>
            {hs.reasons.length > 0 && (
              <div className="flex items-center gap-1 mt-1 text-[11px] text-muted-foreground">
                <AlertTriangle size={10} className="flex-shrink-0" />
                <span className="truncate">{hs.reasons[0]}</span>
              </div>
            )}
          </div>

          <Button variant="ghost" size="icon" className="w-8 h-8 flex-shrink-0" onClick={load} title="Refresh">
            <RefreshCw size={14} />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
