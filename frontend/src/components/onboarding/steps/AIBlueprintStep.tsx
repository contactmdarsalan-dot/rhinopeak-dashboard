'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Loader2, Sparkles, LayoutDashboard, Users, Puzzle, Star, DollarSign, BarChart3, Package, User, TrendingUp, Receipt, ShoppingCart, Factory, CreditCard, Bed, Calendar, CalendarDays, Ticket, Folder, Building2, Landmark } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getIndustryDisplayName } from '@/lib/domain';
import { fetchBlueprintSummary } from '@/lib/api';

interface Props {
  industrySlug: string;
  onNext: () => void;
  onBack: () => void;
}

interface BlueprintSummary {
  coreModules: string[];
  roles: Array<{ name: string }>;
  dashboardWidgets: string[];
  inventoryCategories: string[];
  recommendedPlugins: Array<{ slug: string }>;
  features: string[];
}

const MODULE_ICONS: Record<string, React.ReactNode> = {
  accounting: <DollarSign size={14} />,
  sales: <BarChart3 size={14} />,
  customers: <Users size={14} />,
  inventory: <Package size={14} />,
  hr: <User size={14} />,
  reports: <TrendingUp size={14} />,
  dashboard: <LayoutDashboard size={14} />,
  billing: <Receipt size={14} />,
  purchases: <ShoppingCart size={14} />,
  suppliers: <Factory size={14} />,
  pos: <CreditCard size={14} />,
  rooms: <Bed size={14} />,
  reservation: <Calendar size={14} />,
  appointments: <CalendarDays size={14} />,
  memberships: <Ticket size={14} />,
  projects: <Folder size={14} />,
  expenses: <DollarSign size={14} />,
  'cash-bank': <Landmark size={14} />,
};

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.08 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 12, scale: 0.95 },
  visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.3 } },
};

export function AIBlueprintStep({ industrySlug, onNext, onBack }: Props) {
  const [summary, setSummary] = useState<BlueprintSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!industrySlug) return;
    setLoading(true);
    setVisible(false);
    fetchBlueprintSummary(industrySlug)
      .then((s) => {
        if (s) setSummary(s as unknown as BlueprintSummary);
      })
      .catch(() => {})
      .finally(() => {
        setLoading(false);
        setTimeout(() => setVisible(true), 50);
      });
  }, [industrySlug]);

  const industryName = getIndustryDisplayName(industrySlug);

  return (
    <div className="py-6 text-center">
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4 }}
        className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-400 to-brand-green-500 mb-4"
      >
        <Sparkles size={30} className="text-white" />
      </motion.div>

      <motion.h2
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15, duration: 0.3 }}
        className="text-xl font-semibold mb-1"
      >
        Perfect!
      </motion.h2>
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.25, duration: 0.3 }}
        className="text-[var(--text-secondary)] mb-6"
      >
        Based on your business, we&apos;ll prepare everything for <strong>{industryName}</strong>
      </motion.p>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 size={24} className="animate-spin text-brand-green-600" />
          <span className="ml-3 text-[var(--text-secondary)]">Preparing your workspace...</span>
        </div>
      ) : summary ? (
        <AnimatePresence>
          {visible && (
            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="visible"
              className="text-left max-w-lg mx-auto space-y-4"
            >
              {/* Core Modules by category */}
              <motion.div variants={itemVariants} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-semibold text-[var(--text-muted)] uppercase tracking-wider">Core Modules</h3>
                  <span className="text-[10px] font-medium text-brand-green-700 bg-brand-green-50 px-2 py-0.5 rounded-full">
                    {summary.coreModules.length} modules
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {summary.coreModules.map((mod) => (
                    <div key={mod} className="flex items-center gap-2 text-sm">
                      <span className="flex items-center justify-center w-5 h-5 rounded bg-[var(--surface-muted)] text-[var(--text-muted)]">{MODULE_ICONS[mod] || <LayoutDashboard size={14} />}</span>
                      <span className="capitalize">{mod.replace(/_/g, ' ')}</span>
                    </div>
                  ))}
                </div>
              </motion.div>

              {/* Features */}
              {summary.features && summary.features.length > 0 && (
                <motion.div variants={itemVariants} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <Star size={14} className="text-amber-500" />
                    <h3 className="text-sm font-semibold text-[var(--text-muted)] uppercase tracking-wider">Key Features</h3>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {summary.features.map((f) => (
                      <span key={f} className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-800">
                        {f}
                      </span>
                    ))}
                  </div>
                </motion.div>
              )}

              {/* Roles */}
              {summary.roles.length > 0 && (
                <motion.div variants={itemVariants} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <Users size={14} className="text-brand-green-600" />
                    <h3 className="text-sm font-semibold text-[var(--text-muted)] uppercase tracking-wider">User Roles</h3>
                  </div>
                  <div className="space-y-1.5">
                    {summary.roles.map((r) => (
                      <div key={r.name} className="flex items-center gap-2 text-sm">
                        <Check size={12} className="text-brand-green-600 flex-shrink-0" />
                        <span>{r.name}</span>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}

              {/* Dashboard Widgets */}
              {summary.dashboardWidgets.length > 0 && (
                <motion.div variants={itemVariants} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <LayoutDashboard size={14} className="text-blue-600" />
                    <h3 className="text-sm font-semibold text-[var(--text-muted)] uppercase tracking-wider">Dashboard</h3>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {summary.dashboardWidgets.map((w) => (
                      <span key={w} className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-medium text-blue-800">
                        {w}
                      </span>
                    ))}
                  </div>
                </motion.div>
              )}

              {/* Recommended Plugins */}
              {summary.recommendedPlugins && summary.recommendedPlugins.length > 0 && (
                <motion.div variants={itemVariants} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <Puzzle size={14} className="text-purple-600" />
                    <h3 className="text-sm font-semibold text-[var(--text-muted)] uppercase tracking-wider">Marketplace Plugins</h3>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {summary.recommendedPlugins.map((p) => (
                      <span key={p.slug} className="inline-flex items-center gap-1 rounded-full bg-purple-50 px-2.5 py-1 text-[11px] font-medium text-purple-800">
                        {p.slug.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
                      </span>
                    ))}
                  </div>
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      ) : (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-[var(--text-muted)]"
        >
          Unable to load blueprint preview
        </motion.p>
      )}

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6 }}
        className="flex justify-between mt-8"
      >
        <Button variant="outline" onClick={onBack}>Back</Button>
        <Button onClick={onNext} disabled={loading}>
          Continue
        </Button>
      </motion.div>
    </div>
  );
}
