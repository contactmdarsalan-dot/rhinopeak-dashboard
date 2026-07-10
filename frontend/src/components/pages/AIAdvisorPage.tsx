'use client';

import { useEffect, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  Brain, Lightbulb, TrendingUp, TrendingDown, AlertTriangle, RefreshCw,
  DollarSign, ShoppingBag, Users, Package, Clock, Heart, Zap,
  Check, Loader2, Sparkles, ArrowRight,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { formatCurrency } from '@/lib/utils';
import { useAppStore } from '@/lib/store';
import { uiText } from '@/lib/i18n';
import {
  fetchAdvisorInsights, fetchAdvisorRecommendations, fetchAdvisorSummary,
  fetchAdvisorSnapshot, fetchAdvisorHealthScore, fetchAdvisorPluginRecommendations,
  installRecommendedPlugins, workspaceInstallPlugin,
} from '@/lib/api';
import type { AdvisorInsight, AdvisorRecommendation, AdvisorSnapshot, AdvisorHealthScore, AdvisorPluginRecommendation } from '@/lib/api';

const SEVERITY_COLORS: Record<string, string> = {
  info: 'bg-blue-50 border-blue-200 text-blue-800',
  warning: 'bg-amber-50 border-amber-200 text-amber-800',
  critical: 'bg-red-50 border-red-200 text-red-800',
};

const SEVERITY_ICONS: Record<string, React.ReactNode> = {
  info: <Lightbulb size={16} />,
  warning: <AlertTriangle size={16} />,
  critical: <AlertTriangle size={16} />,
};

const PRIORITY_COLORS: Record<string, string> = {
  high: 'bg-red-100 text-red-700',
  medium: 'bg-amber-100 text-amber-700',
  low: 'bg-blue-100 text-blue-700',
};

export function AIAdvisorPage() {
  const settings = useAppStore((s) => s.settings);
  const tx = useCallback((v: string) => uiText(settings.language, v), [settings.language]);

  const [insights, setInsights] = useState<AdvisorInsight[]>([]);
  const [recommendations, setRecommendations] = useState<AdvisorRecommendation[]>([]);
  const [summary, setSummary] = useState('');
  const [snapshot, setSnapshot] = useState<AdvisorSnapshot | null>(null);
  const [healthScore, setHealthScore] = useState<AdvisorHealthScore | null>(null);
  const [pluginRecs, setPluginRecs] = useState<AdvisorPluginRecommendation[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const [installing, setInstalling] = useState<string | null>(null);
  const [installed, setInstalled] = useState<Set<string>>(new Set());
  const [installAllLoading, setInstallAllLoading] = useState(false);
  const [installAllDone, setInstallAllDone] = useState(false);

  const loadData = async (showRefresh = false) => {
    if (showRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');

    try {
      const [ins, recs, sum, snap, hs, plugins] = await Promise.all([
        fetchAdvisorInsights().catch(() => []),
        fetchAdvisorRecommendations().catch(() => []),
        fetchAdvisorSummary().catch(() => ''),
        fetchAdvisorSnapshot().catch(() => null),
        fetchAdvisorHealthScore().catch(() => null),
        fetchAdvisorPluginRecommendations().catch(() => []),
      ]);
      setInsights(ins);
      setRecommendations(recs);
      setSummary(sum);
      setSnapshot(snap);
      setHealthScore(hs);
      setPluginRecs(plugins);
    } catch {
      setError('Unable to load advisor data. AI service may be offline.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleRefresh = () => loadData(true);

  const handleInstallPlugin = async (slug: string) => {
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

  const highImpactPlugins = pluginRecs.filter((p) => p.impact === 'high');

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-brand-green-500 flex items-center justify-center">
            <Brain size={22} className="text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{tx('AI Business Advisor')}</h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              {summary || (loading ? 'Analyzing your business data...' : 'Proactive insights for your business')}
            </p>
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={handleRefresh} disabled={refreshing}>
          <RefreshCw size={14} className={`mr-2 ${refreshing ? 'animate-spin' : ''}`} />
          {refreshing ? 'Refreshing...' : 'Refresh'}
        </Button>
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i} className="shadow-sm animate-pulse">
              <CardContent className="p-5"><div className="h-4 bg-gray-200 rounded w-2/3 mb-3" /><div className="h-8 bg-gray-200 rounded w-1/2" /></CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <>
          {/* Business Health Score */}
          {healthScore && (
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              <Card className="md:col-span-1 shadow-sm bg-gradient-to-br from-purple-50 to-indigo-50 border-purple-200">
                <CardContent className="p-5 flex flex-col items-center justify-center text-center">
                  <div className="relative w-24 h-24 mb-2">
                    <svg className="w-24 h-24 -rotate-90" viewBox="0 0 120 120">
                      <circle cx="60" cy="60" r="52" fill="none" stroke="#e5e7eb" strokeWidth="8" />
                      <circle cx="60" cy="60" r="52" fill="none"
                        stroke={healthScore.score >= 70 ? '#22c55e' : healthScore.score >= 50 ? '#f59e0b' : '#ef4444'}
                        strokeWidth="8" strokeLinecap="round"
                        strokeDasharray={`${(healthScore.score / 100) * 326.7} 326.7`}
                      />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className={`text-2xl font-bold ${healthScore.score >= 70 ? 'text-green-600' : healthScore.score >= 50 ? 'text-amber-600' : 'text-red-600'}`}>
                        {healthScore.score}
                      </span>
                    </div>
                  </div>
                  <span className={`text-xs font-semibold uppercase tracking-wider ${healthScore.score >= 70 ? 'text-green-600' : healthScore.score >= 50 ? 'text-amber-600' : 'text-red-600'}`}>
                    {healthScore.grade}
                  </span>
                  <span className="text-[10px] text-muted-foreground mt-1">Health Score</span>
                </CardContent>
              </Card>
              <Card className="md:col-span-4 shadow-sm">
                <CardContent className="p-5">
                  <div className="flex items-center gap-2 mb-3">
                    <Heart size={16} className="text-purple-600" />
                    <span className="text-sm font-semibold">Score Breakdown</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {Object.entries(healthScore.components).map(([key, val]) => (
                      <div key={key} className="flex items-center gap-2">
                        <div className="flex-1 min-w-0">
                          <div className="text-[10px] text-muted-foreground capitalize leading-tight">
                            {key.replace(/_/g, ' ')}
                          </div>
                          <div className="w-full h-1.5 bg-gray-100 rounded-full mt-1 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${val >= 12 ? 'bg-green-500' : val >= 8 ? 'bg-amber-500' : 'bg-red-500'}`}
                              style={{ width: `${(val / 25) * 100}%` }}
                            />
                          </div>
                        </div>
                        <span className={`text-xs font-semibold ${val >= 12 ? 'text-green-600' : val >= 8 ? 'text-amber-600' : 'text-red-600'}`}>
                          {val}
                        </span>
                      </div>
                    ))}
                  </div>
                  {healthScore.reasons.length > 0 && (
                    <div className="mt-3 text-xs text-muted-foreground border-t border-gray-100 pt-2">
                      {healthScore.reasons.join(' · ')}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}

          {/* KPI Summary */}
          {snapshot && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <Card className="shadow-sm">
                <CardContent className="p-5">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-medium text-muted-foreground">Monthly Revenue</span>
                    <DollarSign size={16} className="text-brand-green-600" />
                  </div>
                  <div className="text-xl font-bold">{formatCurrency(snapshot.revenue.this_month)}</div>
                  <div className={`flex items-center gap-1 mt-1 text-xs ${snapshot.revenue.growth_pct >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {snapshot.revenue.growth_pct >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                    {Math.abs(snapshot.revenue.growth_pct)}% vs last month
                  </div>
                </CardContent>
              </Card>
              <Card className="shadow-sm">
                <CardContent className="p-5">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-medium text-muted-foreground">Sales</span>
                    <ShoppingBag size={16} className="text-blue-600" />
                  </div>
                  <div className="text-xl font-bold">{snapshot.sales_count.this_month}</div>
                  <div className="text-xs text-muted-foreground mt-1">{snapshot.sales_count.today} today</div>
                </CardContent>
              </Card>
              <Card className="shadow-sm">
                <CardContent className="p-5">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-medium text-muted-foreground">Active Customers</span>
                    <Users size={16} className="text-purple-600" />
                  </div>
                  <div className="text-xl font-bold">{snapshot.customers.active_this_month}</div>
                  <div className="text-xs text-muted-foreground mt-1">of {snapshot.customers.total} total</div>
                </CardContent>
              </Card>
              <Card className="shadow-sm">
                <CardContent className="p-5">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-medium text-muted-foreground">Low Stock</span>
                    <Package size={16} className={snapshot.inventory.low_stock_count > 0 ? 'text-red-600' : 'text-muted-foreground'} />
                  </div>
                  <div className="text-xl font-bold">{snapshot.inventory.low_stock_count}</div>
                  <div className="text-xs text-muted-foreground mt-1">items need reorder</div>
                </CardContent>
              </Card>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Insights + Plugin Recommendations */}
            <div className="lg:col-span-2 space-y-4">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <Brain size={18} className="text-purple-600" /> AI Insights
              </h2>

              {insights.length === 0 ? (
                <Card className="shadow-sm">
                  <CardContent className="p-8 text-center text-sm text-muted-foreground">
                    No insights generated yet. Add more data to receive AI-powered analysis.
                  </CardContent>
                </Card>
              ) : (
                insights.map((insight, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.08 }}
                    className={`rounded-xl border p-4 ${SEVERITY_COLORS[insight.severity] || SEVERITY_COLORS.info}`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5">{SEVERITY_ICONS[insight.severity] || <Lightbulb size={16} />}</div>
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold text-sm flex items-center gap-2">
                          {insight.title}
                          <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded-full capitalize ${
                            insight.severity === 'critical' ? 'bg-red-200 text-red-800' :
                            insight.severity === 'warning' ? 'bg-amber-200 text-amber-800' :
                            'bg-blue-200 text-blue-800'
                          }`}>
                            {insight.severity}
                          </span>
                        </div>
                        <p className="text-sm mt-1 opacity-90">{insight.description}</p>
                        <div className="flex items-start gap-2 mt-2 text-xs font-medium">
                          <Zap size={12} className="mt-0.5 flex-shrink-0" />
                          <span>{insight.action}</span>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))
              )}

              {/* Plugin recommendations section */}
              {pluginRecs.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-semibold flex items-center gap-2">
                      <Sparkles size={18} className="text-indigo-600" /> Recommended Plugins
                    </h2>
                    {highImpactPlugins.length > 1 && (
                      <Button
                        variant="default"
                        size="sm"
                        className="bg-indigo-600 hover:bg-indigo-700 text-white"
                        onClick={handleInstallAll}
                        disabled={installAllLoading || installAllDone}
                      >
                        {installAllLoading ? (
                          <Loader2 size={14} className="mr-1.5 animate-spin" />
                        ) : installAllDone ? (
                          <Check size={14} className="mr-1.5" />
                        ) : (
                          <Zap size={14} className="mr-1.5" />
                        )}
                        {installAllDone ? 'All Installed!' : `Install All (${highImpactPlugins.length})`}
                      </Button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {pluginRecs.map((p, i) => {
                      const isInstalled = installed.has(p.slug);
                      const isInstalling = installing === p.slug;
                      return (
                        <motion.div
                          key={p.slug}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: i * 0.05 }}
                          className={`rounded-xl border p-4 shadow-sm transition-all ${
                            isInstalled
                              ? 'border-green-200 bg-green-50'
                              : p.impact === 'high'
                              ? 'border-indigo-200 bg-white'
                              : 'border-gray-100 bg-white'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-sm">{p.name}</span>
                                {p.impact === 'high' && (
                                  <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-indigo-100 text-indigo-700">
                                    High Impact
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-muted-foreground mt-1">{p.reason}</p>
                              {p.estimatedRevenueIncrease && (
                                <div className="flex items-center gap-1 mt-2 text-xs font-medium text-green-700 bg-green-50 rounded-lg px-2 py-1 inline-flex">
                                  <TrendingUp size={12} />
                                  {p.estimatedRevenueIncrease}
                                </div>
                              )}
                              {!p.estimatedRevenueIncrease && p.estimatedBenefit && (
                                <div className="text-xs text-muted-foreground mt-1">
                                  {p.estimatedBenefit}
                                </div>
                              )}
                            </div>
                            <Button
                              variant={isInstalled ? 'outline' : 'default'}
                              size="sm"
                              className={`h-8 text-xs flex-shrink-0 ${
                                isInstalled
                                  ? 'border-green-200 text-green-700'
                                  : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                              }`}
                              onClick={() => handleInstallPlugin(p.slug)}
                              disabled={isInstalled || isInstalling}
                            >
                              {isInstalling ? (
                                <Loader2 size={12} className="animate-spin" />
                              ) : isInstalled ? (
                                <><Check size={12} className="mr-1" /> Installed</>
                              ) : (
                                <><Zap size={12} className="mr-1" /> Install</>
                              )}
                            </Button>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Recommendations Panel */}
            <div className="space-y-4">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <Lightbulb size={18} className="text-amber-600" /> Recommendations
              </h2>

              {recommendations.length === 0 ? (
                <Card className="shadow-sm">
                  <CardContent className="p-8 text-center text-sm text-muted-foreground">
                    No recommendations available yet.
                  </CardContent>
                </Card>
              ) : (
                recommendations.map((rec, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.1 }}
                    className="rounded-xl border border-[var(--border-subtle)] bg-card p-4 shadow-sm"
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center flex-shrink-0">
                        {rec.category === 'finance' ? <DollarSign size={16} className="text-amber-700" /> :
                         rec.category === 'growth' ? <TrendingUp size={16} className="text-amber-700" /> :
                         rec.category === 'operations' ? <Package size={16} className="text-amber-700" /> :
                         <Zap size={16} className="text-amber-700" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold text-sm">{rec.title}</div>
                        <p className="text-xs text-muted-foreground mt-1">{rec.description}</p>
                        <div className="flex items-center gap-2 mt-2">
                          <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full capitalize ${PRIORITY_COLORS[rec.priority] || PRIORITY_COLORS.low}`}>
                            {rec.priority} priority
                          </span>
                          <span className="text-[10px] text-muted-foreground capitalize">{rec.category}</span>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))
              )}

              {/* Quick Info Card */}
              <Card className="shadow-sm bg-gradient-to-br from-purple-50 to-brand-green-50 border-purple-200">
                <CardContent className="p-5">
                  <div className="flex items-center gap-2 mb-2">
                    <Clock size={14} className="text-purple-600" />
                    <span className="text-sm font-semibold text-purple-800">AI Availability</span>
                  </div>
                  <p className="text-xs text-purple-700">
                    Insights are generated using {summary ? 'your local AI model' : 'rule-based analysis'}.
                    {!summary && ' Connect Ollama for AI-powered insights.'}
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
