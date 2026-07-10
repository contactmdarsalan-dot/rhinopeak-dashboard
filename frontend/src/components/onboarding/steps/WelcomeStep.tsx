'use client';

import { motion } from 'framer-motion';
import { Sparkles, ArrowRight, Brain, BarChart3, Package, FileText, Shield, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface Props {
  onNext: () => void;
}

const FEATURES = [
  { icon: BarChart3, label: 'Smart Accounting' },
  { icon: Package, label: 'Inventory' },
  { icon: FileText, label: 'Invoicing' },
  { icon: Shield, label: 'Tax Compliance' },
  { icon: Brain, label: 'AI Insights' },
  { icon: Zap, label: 'Automation' },
];

export function WelcomeStep({ onNext }: Props) {
  return (
    <div className="text-center py-8">
      {/* Animated logo */}
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-brand-green-400 via-brand-green-500 to-brand-green-600 mb-6 shadow-lg shadow-brand-green-200/50"
        style={{
          background: 'linear-gradient(135deg, #22c55e 0%, #16a34a 50%, #15803d 100%)',
        }}
      >
        <Sparkles size={36} className="text-white" />
      </motion.div>

      {/* Title */}
      <motion.h1
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.15, duration: 0.5 }}
        className="text-4xl font-bold mb-2"
      >
        RhinoKhata
      </motion.h1>

      {/* AI Native badge */}
      <motion.div
        initial={{ y: 10, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.25, duration: 0.4 }}
        className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-purple-50 to-brand-green-50 border border-purple-200 px-3 py-1 mb-4"
      >
        <Brain size={14} className="text-purple-600" />
        <span className="text-xs font-semibold text-purple-700">AI Native Business OS</span>
      </motion.div>

      {/* Tagline */}
      <motion.p
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.35, duration: 0.5 }}
        className="text-lg text-[var(--text-secondary)] mb-6 max-w-md mx-auto"
      >
        Run your entire business from one platform.
        AI-powered accounting, inventory, invoicing, and insights.
      </motion.p>

      {/* Feature pills */}
      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.45, duration: 0.5 }}
        className="flex flex-wrap items-center justify-center gap-2 mb-8 max-w-sm mx-auto"
      >
        {FEATURES.map((f) => (
          <span
            key={f.label}
            className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-raised)] border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)]"
          >
            <f.icon size={12} className="text-brand-green-600" />
            {f.label}
          </span>
        ))}
      </motion.div>

      {/* AI assistant */}
      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.55, duration: 0.5 }}
        className="flex items-center justify-center gap-2 mb-8"
      >
        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand-green-400 to-brand-green-600 flex items-center justify-center">
          <Sparkles size={16} className="text-white" />
        </div>
        <div className="text-sm text-[var(--text-secondary)]">
          <span className="font-medium text-[var(--text-primary)]">Hi!</span> I&apos;ll help you set up in under 5 minutes
        </div>
      </motion.div>

      {/* CTA */}
      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.65, duration: 0.5 }}
      >
        <Button onClick={onNext} size="lg" className="px-10 shadow-lg shadow-brand-green-200/50">
          Get Started
          <ArrowRight size={18} className="ml-2" />
        </Button>
      </motion.div>

      {/* Footer */}
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.8 }}
        className="text-[10px] text-[var(--text-muted)] mt-6"
      >
        Free for small businesses · No credit card required
      </motion.p>
    </div>
  );
}
