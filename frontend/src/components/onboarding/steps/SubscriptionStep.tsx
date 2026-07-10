'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Sparkles, Minus, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';

import type { OnboardingData } from '@/app/onboarding/page';

interface Props {
  businessSize: OnboardingData['businessSize'];
  onSelect: (plan: OnboardingData['plan']) => void;
  onNext: () => void;
  onBack: () => void;
}

interface PlanDef {
  id: 'free' | 'professional' | 'enterprise';
  name: string;
  price: string;
  period: string;
  popular: boolean;
  features: string[];
}

const PLANS: PlanDef[] = [
  {
    id: 'free',
    name: 'Free',
    price: 'Rs 0',
    period: 'forever',
    popular: false,
    features: [
      'Core accounting',
      '1 user',
      'Basic reports',
      'Community support',
    ],
  },
  {
    id: 'professional',
    name: 'Professional',
    price: 'Rs 5,999',
    period: '/month',
    popular: true,
    features: [
      'Everything in Free',
      'Unlimited users',
      'Inventory management',
      'Invoice & billing',
      'Advanced reports',
      'Automation',
      'WhatsApp integration',
      'Plugin Marketplace',
      'API access',
      'Priority support',
    ],
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    price: 'Custom',
    period: '',
    popular: false,
    features: [
      'Everything in Professional',
      'Unlimited plugins',
      'Custom branding',
      'Multi-company',
      'Advanced security',
      'SSO',
      'Developer SDK',
      'Private AI',
      'Dedicated support',
      'White label',
    ],
  },
];

const FEATURE_ROWS: Array<{ label: string; values: string[] }> = [
  { label: 'Pricing', values: ['Rs 0 forever', 'Rs 5,999/mo', 'Custom'] },
  { label: 'Users', values: ['1 user', 'Unlimited', 'Unlimited'] },
  { label: 'Core Accounting', values: ['✓', '✓', '✓'] },
  { label: 'Basic Reports', values: ['✓', '✓', '✓'] },
  { label: 'Inventory Management', values: ['—', '✓', '✓'] },
  { label: 'Invoice & Billing', values: ['—', '✓', '✓'] },
  { label: 'Advanced Reports', values: ['—', '✓', '✓'] },
  { label: 'Automation', values: ['—', '✓', '✓'] },
  { label: 'WhatsApp Integration', values: ['—', '✓', '✓'] },
  { label: 'Plugin Marketplace', values: ['—', '✓', '✓'] },
  { label: 'API Access', values: ['—', '✓', '✓'] },
  { label: 'Priority Support', values: ['—', '✓', '—'] },
  { label: 'Custom Branding', values: ['—', '—', '✓'] },
  { label: 'Multi-company', values: ['—', '—', '✓'] },
  { label: 'Advanced Security / SSO', values: ['—', '—', '✓'] },
  { label: 'Developer SDK', values: ['—', '—', '✓'] },
  { label: 'Private AI', values: ['—', '—', '✓'] },
  { label: 'Dedicated Support', values: ['—', '—', '✓'] },
  { label: 'White Label', values: ['—', '—', '✓'] },
];

export function SubscriptionStep({ businessSize, onSelect, onNext, onBack }: Props) {
  const [selected, setSelected] = useState<string>('professional');

  const handleSelect = (id: string) => {
    setSelected(id);
    onSelect(id as OnboardingData['plan']);
  };

  return (
    <div className="py-6 text-center">
      <motion.h2
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-xl font-semibold mb-2"
      >
        Choose your plan
      </motion.h2>
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.1 }}
        className="text-sm text-[var(--text-secondary)] mb-6"
      >
        Start free, upgrade as you grow
      </motion.p>

      <div className="overflow-x-auto -mx-5">
        <div className="min-w-[640px] px-5">
          {/* Plan headers */}
          <div className="grid grid-cols-[1fr_1fr_1fr_1fr] gap-2 mb-4 text-left">
            <div />
            {PLANS.map((plan, i) => {
              const isSelected = selected === plan.id;
              return (
                <motion.div
                  key={plan.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.15 + i * 0.08 }}
                >
                  <button
                    onClick={() => handleSelect(plan.id)}
                    className={`w-full relative rounded-xl border-2 p-3 transition-all duration-200 ${
                      isSelected
                        ? 'border-brand-green-500 bg-brand-green-50 shadow-sm'
                        : 'border-[var(--border-subtle)] bg-[var(--surface-raised)] hover:border-[var(--border)]'
                    } ${plan.popular ? 'ring-2 ring-brand-green-400' : ''}`}
                  >
                    {plan.popular && (
                      <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 inline-flex items-center gap-1 rounded-full bg-brand-green-600 px-2.5 py-0.5 text-[10px] font-semibold text-white whitespace-nowrap">
                        <Sparkles size={10} /> Popular
                      </span>
                    )}
                    <div className="font-bold text-sm">{plan.name}</div>
                    <div className="text-xl font-bold mt-1">{plan.price}</div>
                    {plan.period && (
                      <div className="text-[10px] text-[var(--text-muted)]">{plan.period}</div>
                    )}
                    {isSelected && (
                      <div className="text-[10px] font-semibold text-brand-green-700 mt-1">Selected</div>
                    )}
                  </button>
                </motion.div>
              );
            })}
          </div>

          {/* Feature comparison table */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.35 }}
            className="rounded-xl border border-[var(--border-subtle)] overflow-hidden"
          >
            {FEATURE_ROWS.map((row, i) => {
              const isEven = i % 2 === 0;
              return (
                <div
                  key={row.label}
                  className={`grid grid-cols-[1fr_1fr_1fr_1fr] gap-2 px-4 py-2.5 text-sm ${
                    isEven ? 'bg-[var(--surface-raised)]' : 'bg-[var(--surface-page)]'
                  }`}
                >
                  <div className="text-left text-[var(--text-secondary)] font-medium">
                    {row.label}
                  </div>
                  {row.values.map((v, vi) => {
                    const val = v === '✓' ? (
                      <Check size={14} className="text-brand-green-600 mx-auto" />
                    ) : v === '—' ? (
                      <Minus size={14} className="text-[var(--text-muted)] mx-auto" />
                    ) : (
                      <span className="text-[var(--text-primary)]">{v}</span>
                    );
                    return (
                      <div key={`${row.label}_${vi}`} className="flex items-center justify-center">
                        {val}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </motion.div>
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
        className="flex justify-between mt-8"
      >
        <Button variant="outline" onClick={onBack}><ArrowLeft size={16} className="mr-1" /> Back</Button>
        <Button onClick={onNext}>
          {selected === 'free' ? 'Start Free' : `Start ${selected.charAt(0).toUpperCase() + selected.slice(1)} Trial`}
        </Button>
      </motion.div>
    </div>
  );
}
