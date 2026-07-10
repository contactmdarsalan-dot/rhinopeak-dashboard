'use client';

import { useEffect, useState } from 'react';
import { Zap, ArrowRight, Check, Loader2, Sparkles, TrendingUp } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { fetchAdvisorPluginRecommendations, installRecommendedPlugins, workspaceInstallPlugin } from '@/lib/api';
import type { AdvisorPluginRecommendation } from '@/lib/api';

export function PluginsRecommendationWidget() {
  const [plugins, setPlugins] = useState<AdvisorPluginRecommendation[]>([]);
  const [loading, setLoading] = useState(true);
  const [installing, setInstalling] = useState<string | null>(null);
  const [installed, setInstalled] = useState<Set<string>>(new Set());
  const [installAllLoading, setInstallAllLoading] = useState(false);
  const [installAllDone, setInstallAllDone] = useState(false);

  const load = () => {
    setLoading(true);
    fetchAdvisorPluginRecommendations()
      .then(setPlugins)
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleInstall = async (slug: string) => {
    setInstalling(slug);
    try {
      await workspaceInstallPlugin(slug);
      setInstalled((prev) => new Set(prev).add(slug));
    } catch {
      // Silently handle
    } finally {
      setInstalling(null);
    }
  };

  const handleInstallAll = async () => {
    setInstallAllLoading(true);
    try {
      const result = await installRecommendedPlugins();
      const newInstalled = new Set(installed);
      result.installed.forEach((p) => newInstalled.add(p.slug));
      setInstalled(newInstalled);
      setInstallAllDone(true);
      setTimeout(() => setInstallAllDone(false), 3000);
    } catch {
      // Silently handle
    } finally {
      setInstallAllLoading(false);
    }
  };

  const highImpact = plugins.filter((p) => p.impact === 'high').slice(0, 3);

  if (loading) {
    return (
      <Card className="shadow-sm border-indigo-200/50">
        <CardContent className="p-4">
          <div className="animate-pulse space-y-3">
            <div className="h-4 bg-gray-200 rounded w-1/3" />
            <div className="h-12 bg-gray-200 rounded" />
            <div className="h-12 bg-gray-200 rounded" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (highImpact.length === 0 && plugins.length === 0) return null;

  const displayPlugins = highImpact.length > 0 ? highImpact : plugins.slice(0, 3);

  return (
    <Card className="shadow-sm border-indigo-200/50 bg-gradient-to-br from-indigo-50/50 to-purple-50/50">
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Sparkles size={16} className="text-indigo-600" />
            <span className="text-sm font-semibold text-indigo-900">AI Recommends</span>
          </div>
          {displayPlugins.length > 1 && (
            <Button
              variant="outline"
              size="sm"
              className="h-7 text-xs border-indigo-200 text-indigo-700 hover:bg-indigo-100"
              onClick={handleInstallAll}
              disabled={installAllLoading || installAllDone}
            >
              {installAllLoading ? (
                <Loader2 size={12} className="mr-1 animate-spin" />
              ) : installAllDone ? (
                <Check size={12} className="mr-1" />
              ) : (
                <Zap size={12} className="mr-1" />
              )}
              {installAllDone ? 'Installed!' : 'Install All'}
            </Button>
          )}
        </div>

        <div className="space-y-2">
          {displayPlugins.map((p) => {
            const isInstalled = installed.has(p.slug);
            const isInstalling = installing === p.slug;
            return (
              <div key={p.slug} className="flex items-center gap-3 p-2.5 rounded-lg bg-white/80 border border-indigo-100/50 hover:border-indigo-200 transition-all">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                  p.impact === 'high' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'
                }`}>
                  <TrendingUp size={14} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-semibold text-indigo-900">{p.name}</div>
                  <div className="text-[10px] text-muted-foreground truncate">{p.reason}</div>
                  {p.estimatedRevenueIncrease && (
                    <div className="text-[10px] font-medium text-green-700 mt-0.5 flex items-center gap-1">
                      <TrendingUp size={10} />
                      {p.estimatedRevenueIncrease}
                    </div>
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className={`h-7 text-xs flex-shrink-0 ${
                    isInstalled ? 'text-green-700 bg-green-50' : 'text-indigo-700 hover:bg-indigo-100'
                  }`}
                  onClick={() => handleInstall(p.slug)}
                  disabled={isInstalled || isInstalling}
                >
                  {isInstalling ? (
                    <Loader2 size={12} className="animate-spin" />
                  ) : isInstalled ? (
                    <>
                      <Check size={12} className="mr-1" /> Installed
                    </>
                  ) : (
                    <>
                      <Zap size={12} className="mr-1" /> Install
                    </>
                  )}
                </Button>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
