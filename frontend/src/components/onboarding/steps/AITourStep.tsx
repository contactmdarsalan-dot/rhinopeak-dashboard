'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, ChevronRight, ArrowLeft, LayoutDashboard, DollarSign, Package, BookOpen, Brain } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface Props {
  onNext: () => void;
  onBack: () => void;
  onSkip: () => void;
}

interface TourItem {
  title: string;
  description: string;
  icon: React.ReactNode;
  color: string;
}

const TOUR_STEPS: TourItem[] = [
  {
    title: 'Dashboard',
    description: 'Your command center. View key metrics, revenue charts, and quick actions — all personalized for your industry.',
    icon: <LayoutDashboard size={40} />,
    color: 'from-brand-green-400 to-brand-green-600',
  },
  {
    title: 'Sales & Invoicing',
    description: 'Create invoices, track payments, and manage customers. RhinoKhata auto-generates VAT-ready invoices.',
    icon: <DollarSign size={40} />,
    color: 'from-blue-400 to-blue-600',
  },
  {
    title: 'Inventory',
    description: 'Track stock levels, set reorder alerts, and manage categories. Get low-stock notifications in real time.',
    icon: <Package size={40} />,
    color: 'from-purple-400 to-purple-600',
  },
  {
    title: 'Accounting',
    description: 'Double-entry bookkeeping with Nepal-standard COA. Automatic journal entries, trial balance, and P&L reports.',
    icon: <BookOpen size={40} />,
    color: 'from-amber-400 to-amber-600',
  },
  {
    title: 'AI Advisor',
    description: 'Your business intelligence co-pilot. Get insights, anomaly detection, and actionable recommendations.',
    icon: <Brain size={40} />,
    color: 'from-rose-400 to-rose-600',
  },
];

export function AITourStep({ onNext, onBack, onSkip }: Props) {
  const [step, setStep] = useState(0);
  const current = TOUR_STEPS[step];
  const isLast = step === TOUR_STEPS.length - 1;

  return (
    <div className="py-6 text-center">
      <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-400 to-brand-green-500 mb-4">
        <Sparkles size={28} className="text-white" />
      </div>

      <h2 className="text-xl font-semibold mb-1">Quick Tour</h2>
      <p className="text-sm text-[var(--text-secondary)] mb-8">
        {step + 1} of {TOUR_STEPS.length}
      </p>

      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -40 }}
          transition={{ duration: 0.3 }}
          className="max-w-md mx-auto"
        >
          <div className={`inline-flex items-center justify-center w-24 h-24 rounded-3xl bg-gradient-to-br ${current.color} mb-5 shadow-lg text-white`}>
            {current.icon}
          </div>
          <h3 className="text-lg font-bold mb-2">{current.title}</h3>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            {current.description}
          </p>
        </motion.div>
      </AnimatePresence>

      <div className="mt-8 mb-4 flex justify-center gap-2">
        {TOUR_STEPS.map((_, i) => (
          <div
            key={i}
            className={`w-2.5 h-2.5 rounded-full transition-all duration-300 ${
              i === step
                ? 'bg-brand-green-600 w-6'
                : i < step
                ? 'bg-brand-green-300'
                : 'bg-[var(--border-subtle)]'
            }`}
          />
        ))}
      </div>

      <div className="flex justify-between items-center">
        <Button variant="ghost" size="sm" onClick={onSkip}>
          Skip tour
        </Button>
        <div className="flex gap-2">
          {step > 0 && (
            <Button variant="outline" size="sm" onClick={() => setStep(step - 1)}>
              <ArrowLeft size={14} className="mr-1" /> Prev
            </Button>
          )}
          <Button size="sm" onClick={() => (isLast ? onNext() : setStep(step + 1))}>
            {isLast ? 'Got it!' : 'Next'}
            <ChevronRight size={14} className="ml-1" />
          </Button>
        </div>
      </div>
    </div>
  );
}
