'use client';

import { useState } from 'react';
import { TrendingUp, DollarSign, BarChart3, Users, Clock, Shield, Zap, Target, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { OnboardingData } from '@/app/onboarding/page';

interface Props {
  selected: OnboardingData['goals'];
  onToggle: (goals: OnboardingData['goals']) => void;
  onNext: () => void;
  onBack: () => void;
}

const GOALS = [
  { id: 'track_sales', icon: <TrendingUp size={20} />, label: 'Track sales & revenue' },
  { id: 'manage_inventory', icon: <BarChart3 size={20} />, label: 'Manage inventory' },
  { id: 'invoicing', icon: <DollarSign size={20} />, label: 'Send invoices' },
  { id: 'payroll', icon: <Users size={20} />, label: 'Run payroll' },
  { id: 'tax_compliance', icon: <Shield size={20} />, label: 'Tax compliance' },
  { id: 'save_time', icon: <Clock size={20} />, label: 'Save time on paperwork' },
  { id: 'automate', icon: <Zap size={20} />, label: 'Automate workflows' },
  { id: 'scale', icon: <Target size={20} />, label: 'Scale my business' },
];

export function GoalsStep({ selected, onToggle, onNext, onBack }: Props) {
  const toggle = (id: string) => {
    const next = selected.includes(id)
      ? selected.filter((g) => g !== id)
      : [...selected, id];
    onToggle(next);
  };

  return (
    <div className="py-6 text-center">
      <h2 className="text-xl font-semibold mb-2">What are your main goals?</h2>
      <p className="text-sm text-[var(--text-secondary)] mb-6">
        Pick what matters most — we&apos;ll prioritize those features
      </p>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-2xl mx-auto">
        {GOALS.map((g) => {
          const isSelected = selected.includes(g.id);
          return (
            <button
              key={g.id}
              onClick={() => toggle(g.id)}
              className={`flex flex-col items-center gap-2 rounded-xl border-2 p-4 text-sm text-center transition-all duration-200 ${
                isSelected
                  ? 'border-brand-green-500 bg-brand-green-50 text-brand-green-900 shadow-sm'
                  : 'border-[var(--border-subtle)] bg-[var(--surface-raised)] text-[var(--text-secondary)] hover:border-[var(--border)]'
              }`}
            >
              <span className={isSelected ? 'text-brand-green-600' : 'text-[var(--text-muted)]'}>
                {g.icon}
              </span>
              <span className="font-medium">{g.label}</span>
            </button>
          );
        })}
      </div>

      <div className="flex justify-between mt-8">
        <Button variant="outline" onClick={onBack}><ArrowLeft size={16} className="mr-1" /> Back</Button>
        <Button onClick={onNext} disabled={selected.length === 0}>
          Continue ({selected.length} selected)
        </Button>
      </div>
    </div>
  );
}
