'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Brain, TrendingUp, Shield, Zap, Lightbulb, Check, Loader2,
  Sparkles, ArrowRight, DollarSign, Package, Users, MessageCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  fetchAdvisorAll, fetchAdvisorPluginRecommendations,
  installRecommendedPlugins, workspaceInstallPlugin,
} from '@/lib/api';
import type { AdvisorHealthScore, AdvisorInsight, AdvisorPluginRecommendation } from '@/lib/api';

interface OnboardingData {
  org: Record<string, string>;
  industrySlug: string;
  businessSize: string | null;
  goals: string[];
  plan: string | null;
  importSource: string | null;
  taskId: string | null;
}

interface Props {
  onDone: () => void;
  onboardingData?: OnboardingData;
}

interface Suggestion {
  icon: React.ReactNode;
  title: string;
  description: string;
  color: string;
  key: string;
}

function healthScoreToColor(score: number): string {
  if (score >= 80) return 'text-green-500';
  if (score >= 60) return 'text-amber-500';
  if (score >= 40) return 'text-orange-500';
  return 'text-red-500';
}

function healthScoreToGradient(score: number): string {
  if (score >= 80) return 'from-green-400 to-green-600';
  if (score >= 60) return 'from-amber-400 to-amber-600';
  if (score >= 40) return 'from-orange-400 to-orange-600';
  return 'from-red-400 to-red-600';
}

function insightToSuggestion(insight: AdvisorInsight, index: number): Suggestion {
  const iconMap: Record<string, React.ReactNode> = {
    revenue: <TrendingUp size={20} />,
    expense: <Shield size={20} />,
    tax: <Shield size={20} />,
    customer: <Lightbulb size={20} />,
    inventory: <Zap size={20} />,
  };
  const colorMap: Record<string, string> = {
    revenue: 'from-brand-green-400 to-brand-green-600',
    expense: 'from-blue-400 to-blue-600',
    tax: 'from-purple-400 to-purple-600',
    customer: 'from-amber-400 to-amber-600',
    inventory: 'from-rose-400 to-rose-600',
  };
  return {
    icon: iconMap[insight.type] || <Lightbulb size={20} />,
    title: insight.title,
    description: insight.description,
    color: colorMap[insight.type] || 'from-amber-400 to-amber-600',
    key: `insight_${index}`,
  };
}

export function AIAdvisorStep({ onDone, onboardingData }: Props) {
  const [loading, setLoading] = useState(true);
  const [healthScore, setHealthScore] = useState<AdvisorHealthScore | null>(null);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [pluginRecs, setPluginRecs] = useState<AdvisorPluginRecommendation[]>([]);
  const [enabled, setEnabled] = useState<string[]>([]);
  const [visible, setVisible] = useState(false);
  const [installAllLoading, setInstallAllLoading] = useState(false);
  const [installAllDone, setInstallAllDone] = useState(false);
  const [installing, setInstalling] = useState<string | null>(null);
  const [installed, setInstalled] = useState<Set<string>>(new Set());

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const [data, plugins] = await Promise.all([
          fetchAdvisorAll(),
          fetchAdvisorPluginRecommendations(),
        ]);

        if (cancelled) return;

        if (data.health_score) {
          setHealthScore(data.health_score);
        }

        if (data.insights && data.insights.length > 0) {
          const s = data.insights.map(insightToSuggestion);
          setSuggestions(s);
          setEnabled(s.map((_, i) => `suggestion_${i}`));
        }

        setPluginRecs(plugins);
      } catch {
        // Static fallback based on onboarding data
        if (!cancelled) {
          const industry = onboardingData?.industrySlug || 'general';
          const size = onboardingData?.businessSize || 'small';
          const goals = onboardingData?.goals || [];

          const fallback: Suggestion[] = [
            {
              icon: <TrendingUp size={20} />,
              title: 'Revenue Tracking',
              description: `Set up daily sales tracking to monitor your ${industry === 'retail' ? 'store' : 'business'} cash flow from day one.`,
              color: 'from-brand-green-400 to-brand-green-600',
              key: 'suggestion_0',
            },
            {
              icon: <Shield size={20} />,
              title: 'Tax Readiness',
              description: 'Enable auto-VAT calculation and tax reports to stay compliant with Nepal tax laws.',
              color: 'from-blue-400 to-blue-600',
              key: 'suggestion_1',
            },
            {
              icon: <Zap size={20} />,
              title: 'Automate Reminders',
              description: 'Automate payment reminders and due-date notifications for your customers.',
              color: 'from-purple-400 to-purple-600',
              key: 'suggestion_2',
            },
          ];

          if (goals.includes('crm') || goals.includes('sales')) {
            fallback.push({
              icon: <Users size={20} />,
              title: 'Customer Management',
              description: 'Track customer history, preferences, and send targeted promotions.',
              color: 'from-amber-400 to-amber-600',
              key: 'suggestion_3',
            });
          }

          if (goals.includes('inventory') || goals.includes('manufacturing')) {
            fallback.push({
              icon: <Package size={20} />,
              title: 'Inventory Alerts',
              description: `${size === 'medium' || size === 'large' ? 'Multi-warehouse' : 'Real-time'} low-stock alerts and auto-reorder suggestions.`,
              color: 'from-rose-400 to-rose-600',
              key: 'suggestion_4',
            });
          }

          setSuggestions(fallback);
          setEnabled(fallback.map((s) => s.key));

          // Create fallback plugin recommendations based on industry
          const fallbackPlugins: AdvisorPluginRecommendation[] = [];
          const industryPluginMap: Record<string, string[]> = {
            hotel: ['crm', 'channel_manager', 'housekeeping_ai'],
            restaurant: ['kitchen_display', 'qr_menu', 'online_ordering'],
            pharmacy: ['medicine_forecast', 'prescription_ai', 'supplier_portal'],
            manufacturing: ['inventory_ai', 'quality_control', 'maintenance'],
            retail: ['crm', 'loyalty', 'barcode_scanner'],
            construction: ['project_management', 'equipment_tracking', 'site_photos'],
          };
          const industryPlugins = industryPluginMap[industry] || ['crm', 'whatsapp', 'analytics'];
          industryPlugins.forEach((slug, i) => {
            fallbackPlugins.push({
              slug,
              name: slug.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase()),
              priority: i + 1,
              impact: 'high',
              reason: `Essential for ${industry} businesses`,
              estimatedBenefit: 'Improved operational efficiency',
            });
          });
          setPluginRecs(fallbackPlugins);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
          setTimeout(() => setVisible(true), 50);
        }
      }
    }

    load();
    return () => { cancelled = true; };
  }, [onboardingData]);

  const toggle = (key: string) => {
    setEnabled((prev) =>
      prev.includes(key) ? prev.filter((s) => s !== key) : [...prev, key]
    );
  };

  const handleInstallPlugin = async (slug: string) => {
    setInstalling(slug);
    try {
      await workspaceInstallPlugin(slug);
      setInstalled((prev) => new Set(prev).add(slug));
    } catch {
      // silently handle
    } finally {
      setInstalling(null);
    }
  };

  const handleInstallAll = async () => {
    setInstallAllLoading(true);
    try {
      await installRecommendedPlugins();
      const allSlugs = pluginRecs.map((p) => p.slug);
      setInstalled(new Set(allSlugs));
      setInstallAllDone(true);
      setTimeout(() => setInstallAllDone(false), 3000);
    } catch {
      // silently handle
    } finally {
      setInstallAllLoading(false);
    }
  };

  return (
    <div className="py-6 text-center">
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-rose-400 to-purple-600 mb-4"
      >
        <Brain size={32} className="text-white" />
      </motion.div>

      <motion.h2
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="text-xl font-semibold mb-2"
      >
        AI Advisor
      </motion.h2>

      <motion.p
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="text-sm text-[var(--text-secondary)] mb-6"
      >
        {onboardingData?.industrySlug
          ? `Based on your ${onboardingData.industrySlug} business setup, here are personalized recommendations`
          : 'Based on your business data, here are personalized recommendations'}
      </motion.p>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 size={24} className="animate-spin text-brand-green-600" />
          <span className="ml-3 text-[var(--text-secondary)]">Analyzing your business...</span>
        </div>
      ) : (
        <AnimatePresence>
          {visible && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ staggerChildren: 0.05 }}
              className="max-w-2xl mx-auto"
            >
              {/* Health Score */}
              {healthScore && (
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-4 mb-4 text-left"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="text-sm font-semibold text-[var(--text-muted)] uppercase tracking-wider">Business Health</div>
                    <div className="flex items-center gap-2">
                      <span className={`text-2xl font-bold ${healthScoreToColor(healthScore.score)}`}>
                        {healthScore.score}
                      </span>
                      <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[var(--surface-muted)] text-[var(--text-muted)]">
                        {healthScore.grade}
                      </span>
                    </div>
                  </div>
                  <div className="w-full h-2 bg-[var(--surface-muted)] rounded-full overflow-hidden">
                    <motion.div
                      className={`h-full rounded-full bg-gradient-to-r ${healthScoreToGradient(healthScore.score)}`}
                      initial={{ width: 0 }}
                      animate={{ width: `${healthScore.score}%` }}
                      transition={{ duration: 1, delay: 0.3, ease: 'easeOut' }}
                    />
                  </div>
                  {healthScore.reasons.length > 0 && (
                    <p className="text-xs text-[var(--text-muted)] mt-2">
                      {healthScore.reasons[0]}
                    </p>
                  )}
                </motion.div>
              )}

              {/* Plugin Recommendations */}
              {pluginRecs.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-4 mb-4 text-left"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Sparkles size={16} className="text-indigo-600" />
                      <span className="text-sm font-semibold text-indigo-900">
                        Recommended Plugins for Your Business
                      </span>
                    </div>
                    {pluginRecs.length > 1 && (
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
                    {pluginRecs.slice(0, 4).map((p, i) => {
                      const isInstalled = installed.has(p.slug);
                      const isInstalling = installing === p.slug;
                      return (
                        <div key={p.slug} className="flex items-center gap-3 p-2.5 rounded-lg bg-white/80 border border-indigo-100/50">
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                            p.impact === 'high' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'
                          }`}>
                            <TrendingUp size={14} />
                          </div>
                          <div className="flex-1 min-w-0 text-left">
                            <div className="text-xs font-semibold text-indigo-900">{p.name}</div>
                            <div className="text-[10px] text-muted-foreground truncate">{p.reason}</div>
                          </div>
                          <Button
                            variant={isInstalled ? 'outline' : 'ghost'}
                            size="sm"
                            className={`h-7 text-xs flex-shrink-0 ${
                              isInstalled
                                ? 'border-green-200 text-green-700'
                                : 'text-indigo-700 hover:bg-indigo-100'
                            }`}
                            onClick={() => handleInstallPlugin(p.slug)}
                            disabled={isInstalled || isInstalling}
                          >
                            {isInstalling ? (
                              <Loader2 size={12} className="animate-spin" />
                            ) : isInstalled ? (
                              <><Check size={12} /> Installed</>
                            ) : (
                              <><Zap size={12} className="mr-1" /> Install</>
                            )}
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                </motion.div>
              )}

              {/* Suggestions */}
              {suggestions.length === 0 ? (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="py-8 text-[var(--text-muted)] text-sm"
                >
                  No recommendations available yet. Start using your workspace to get personalized insights.
                </motion.div>
              ) : (
                <div className="space-y-3">
                  {suggestions.map((s, i) => {
                    const isEnabled = enabled.includes(s.key);
                    return (
                      <motion.div
                        key={s.key}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.4 + i * 0.08 }}
                      >
                        <button
                          onClick={() => toggle(s.key)}
                          className={`w-full flex items-start gap-3 rounded-xl border-2 p-4 text-left text-sm transition-all ${
                            isEnabled
                              ? 'border-rose-300 bg-rose-50 shadow-sm'
                              : 'border-[var(--border-subtle)] bg-[var(--surface-raised)] hover:border-[var(--border)]'
                          }`}
                        >
                          <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${s.color} flex items-center justify-center flex-shrink-0 text-white`}>
                            {s.icon}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="font-medium">{s.title}</div>
                            <div className="text-xs text-[var(--text-muted)] mt-0.5">{s.description}</div>
                          </div>
                          <div className={`w-5 h-5 rounded border-2 flex items-center justify-center flex-shrink-0 mt-1 transition-all ${
                            isEnabled
                              ? 'bg-rose-600 border-rose-600'
                              : 'border-[var(--border-subtle)]'
                          }`}>
                            {isEnabled && <Check size={12} className="text-white" />}
                          </div>
                        </button>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      )}

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.9 }}
        className="flex justify-center mt-8"
      >
        <Button onClick={onDone}>
          Go to Dashboard
        </Button>
      </motion.div>
    </div>
  );
}
