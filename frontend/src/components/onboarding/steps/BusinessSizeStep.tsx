'use client';

import { User, Users, Building2, Store, Briefcase, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { OnboardingData } from '@/app/onboarding/page';

interface Props {
  selected: OnboardingData['businessSize'];
  onSelect: (val: OnboardingData['businessSize']) => void;
  onNext: () => void;
  onBack: () => void;
}

const OPTIONS = [
  {
    id: 'solo' as const,
    icon: <User size={28} />,
    label: 'Just me',
    desc: 'Solo entrepreneur',
  },
  {
    id: 'small' as const,
    icon: <Users size={28} />,
    label: 'Small team',
    desc: '2–10 employees',
  },
  {
    id: 'medium' as const,
    icon: <Store size={28} />,
    label: 'Growing business',
    desc: '11–50 employees',
  },
  {
    id: 'large' as const,
    icon: <Building2 size={28} />,
    label: 'Established',
    desc: '51–200 employees',
  },
  {
    id: 'enterprise' as const,
    icon: <Briefcase size={28} />,
    label: 'Enterprise',
    desc: '200+ employees',
  },
];

export function BusinessSizeStep({ selected, onSelect, onNext, onBack }: Props) {
  return (
    <div className="py-6 text-center">
      <h2 className="text-xl font-semibold mb-2">How big is your team?</h2>
      <p className="text-sm text-[var(--text-secondary)] mb-6">
        This helps us optimize permissions and collaboration features
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-2xl mx-auto">
        {OPTIONS.map((opt) => {
          const isSelected = selected === opt.id;
          return (
            <button
              key={opt.id}
              onClick={() => onSelect(opt.id)}
              className={`flex flex-col items-center gap-3 rounded-2xl border-2 p-6 text-center transition-all duration-200 ${
                isSelected
                  ? 'border-brand-green-500 bg-brand-green-50 text-brand-green-900 shadow-md'
                  : 'border-[var(--border-subtle)] bg-[var(--surface-raised)] text-[var(--text-secondary)] hover:border-[var(--border)] hover:shadow-sm'
              }`}
            >
              <span className={isSelected ? 'text-brand-green-600' : 'text-[var(--text-muted)]'}>
                {opt.icon}
              </span>
              <div>
                <div className="font-semibold">{opt.label}</div>
                <div className="text-xs text-[var(--text-muted)] mt-1">{opt.desc}</div>
              </div>
            </button>
          );
        })}
      </div>

      <div className="flex justify-between mt-8">
        <Button variant="outline" onClick={onBack}><ArrowLeft size={16} className="mr-1" /> Back</Button>
        <Button onClick={onNext} disabled={!selected}>Continue</Button>
      </div>
    </div>
  );
}
