'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ShoppingBag, Check, Loader2, ArrowLeft, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { fetchBlueprintPlugins, workspaceInstallPlugin } from '@/lib/api';

interface Props {
  industrySlug: string;
  onNext: () => void;
  onBack: () => void;
  onSkip: () => void;
}

interface Plugin {
  slug: string;
  name: string;
  description: string;
  icon?: string;
  priority: number;
}

export function MarketplaceStep({ industrySlug, onNext, onBack, onSkip }: Props) {
  const [plugins, setPlugins] = useState<Plugin[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<string[]>([]);
  const [installing, setInstalling] = useState(false);

  useEffect(() => {
    if (!industrySlug) return;
    setLoading(true);
    fetchBlueprintPlugins(industrySlug)
      .then((result) => {
        if (result && Array.isArray(result)) {
          const cleaned = result.filter(Boolean).map((p) => ({ ...p as Plugin, slug: (p as Plugin).slug ?? `plugin-${Math.random().toString(36).slice(2, 6)}` }));
          setPlugins(cleaned);
          setSelected(cleaned.map((p) => p.slug));
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [industrySlug]);

  const toggle = (slug: string) => {
    setSelected((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]
    );
  };

  const [installError, setInstallError] = useState<string | null>(null);

  const handleInstall = async () => {
    setInstalling(true);
    setInstallError(null);
    let hasError = false;
    for (const slug of selected) {
      try {
        await workspaceInstallPlugin(slug);
      } catch {
        hasError = true;
      }
    }
    setInstalling(false);
    if (hasError) {
      setInstallError('Some plugins could not be installed. You can install them later from the marketplace.');
    } else {
      onNext();
    }
  };

  return (
    <div className="py-6 text-center">
      <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-400 to-indigo-600 mb-4">
        <ShoppingBag size={28} className="text-white" />
      </div>

      <h2 className="text-xl font-semibold mb-2">Recommended Plugins</h2>
      <p className="text-sm text-[var(--text-secondary)] mb-6">
        Enhance your workspace with these industry-specific plugins
      </p>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 size={20} className="animate-spin text-indigo-600" />
          <span className="ml-2 text-sm text-[var(--text-secondary)]">Loading plugins...</span>
        </div>
      ) : plugins.length === 0 ? (
        <p className="text-sm text-[var(--text-muted)] py-8">No additional plugins available</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-2xl mx-auto">
          {(plugins ?? []).filter(Boolean).map((plugin, i) => {
            const slug = plugin?.slug ?? `plugin-${i}`;
            const isSelected = selected.includes(slug);
            return (
              <motion.button
                key={slug}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                onClick={() => toggle(slug)}
                className={`flex items-start gap-3 rounded-xl border-2 p-4 text-left text-sm transition-all ${
                  isSelected
                    ? 'border-indigo-500 bg-indigo-50 shadow-sm'
                    : 'border-[var(--border-subtle)] bg-[var(--surface-raised)] hover:border-[var(--border)]'
                }`}
              >
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold ${
                  isSelected ? 'bg-indigo-200 text-indigo-800' : 'bg-[var(--surface-muted)] text-[var(--text-muted)]'
                }`}>
                  {plugin?.icon || plugin?.name?.charAt(0) || '?'}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-medium">{plugin?.name || 'Unknown Plugin'}</div>
                  <div className="text-xs text-[var(--text-muted)] line-clamp-2">{plugin?.description}</div>
                </div>
                {isSelected && <Check size={16} className="text-indigo-600 flex-shrink-0 mt-1" />}
              </motion.button>
            );
          })}
        </div>
      )}

      {installError && (
        <div className="flex items-center gap-2 rounded-lg bg-amber-50 border border-amber-200 p-3 mt-4 text-sm text-amber-800">
          <AlertCircle size={16} className="flex-shrink-0" />
          {installError}
        </div>
      )}

      <div className="flex justify-between mt-8">
        <Button variant="outline" onClick={onBack}><ArrowLeft size={16} className="mr-1" /> Back</Button>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={onSkip}>Skip</Button>
          <Button onClick={handleInstall} disabled={loading || installing}>
            {installing ? (
              <><Loader2 size={14} className="animate-spin mr-1" /> Installing...</>
            ) : (
              `Install ${selected.length} plugin${selected.length !== 1 ? 's' : ''}`
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
