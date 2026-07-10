'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ShoppingBag, UtensilsCrossed, Hotel, Pill, Factory, HardHat, HeartPulse,
  HeartHandshake, Globe, ShoppingCart, Truck, Building, Wheat, GraduationCap,
  Car, Scissors, Dumbbell, Building2, Briefcase, Lightbulb, User, Rocket, Search, ArrowLeft,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { BUSINESS_INDUSTRIES, getIndustrySlug } from '@/lib/domain';

interface Props {
  selected: string;
  onSelect: (slug: string) => void;
  onBack: () => void;
}

const ICON_MAP: Record<string, React.ReactNode> = {
  retail: <ShoppingBag size={24} />,
  restaurant: <UtensilsCrossed size={24} />,
  hotel: <Hotel size={24} />,
  pharmacy: <Pill size={24} />,
  manufacturing: <Factory size={24} />,
  construction: <HardHat size={24} />,
  hospital: <HeartPulse size={24} />,
  ngo: <HeartHandshake size={24} />,
  travel: <Globe size={24} />,
  ecommerce: <ShoppingCart size={24} />,
  logistics: <Truck size={24} />,
  'real-estate': <Building size={24} />,
  agriculture: <Wheat size={24} />,
  education: <GraduationCap size={24} />,
  automobile: <Car size={24} />,
  salon: <Scissors size={24} />,
  gym: <Dumbbell size={24} />,
  coworking: <Building2 size={24} />,
  'service-company': <Briefcase size={24} />,
  consultancy: <Lightbulb size={24} />,
  freelancer: <User size={24} />,
  startup: <Rocket size={24} />,
};

export function IndustryStep({ selected, onSelect, onBack }: Props) {
  const [search, setSearch] = useState('');

  const industries = [...BUSINESS_INDUSTRIES].filter((name) =>
    name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="py-6">
      <div className="text-center mb-6">
        <h2 className="text-xl font-semibold mb-2">What type of business do you run?</h2>
        <p className="text-sm text-[var(--text-secondary)]">
          Choose your industry and we&apos;ll prepare everything you need
        </p>
      </div>

      <div className="relative mb-6 max-w-md mx-auto">
        <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] py-3 pl-12 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-brand-green-500"
          placeholder="Search industries..."
        />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[400px] overflow-y-auto px-1">
        {industries.map((name, i) => {
          const slug = getIndustrySlug(name);
          const isSelected = selected === slug;
          return (
            <motion.button
              key={slug}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03, duration: 0.2 }}
              onClick={() => onSelect(slug)}
              className={`flex flex-col items-center gap-2 rounded-xl border-2 p-4 text-sm text-center transition-all duration-200 ${
                isSelected
                  ? 'border-brand-green-500 bg-brand-green-50 text-brand-green-900 shadow-md'
                  : 'border-[var(--border-subtle)] bg-[var(--surface-raised)] text-[var(--text-secondary)] hover:border-[var(--border)] hover:shadow-sm'
              }`}
            >
              <span className={isSelected ? 'text-brand-green-600' : 'text-[var(--text-muted)]'}>
                {ICON_MAP[slug] || <Building2 size={24} />}
              </span>
              <span className="font-medium leading-tight">{name}</span>
            </motion.button>
          );
        })}
      </div>

      <div className="flex justify-start mt-6">
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft size={16} className="mr-1" /> Back
        </Button>
      </div>
    </div>
  );
}
