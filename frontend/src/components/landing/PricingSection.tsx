'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';

type BillingPeriod = 'monthly' | 'yearly';
type Currency = 'NPR' | 'USD' | 'GBP' | 'EUR';

interface PricePlan {
  monthly: Record<Currency, string>;
  yearly: Record<Currency, string>;
}

const starterPrices: PricePlan = {
  monthly: { NPR: 'NPR 2,499', USD: '$24', GBP: '£19', EUR: '€22' },
  yearly: { NPR: 'NPR 1,999', USD: '$19', GBP: '£15', EUR: '€17' },
};

const professionalPrices: PricePlan = {
  monthly: { NPR: 'NPR 5,999', USD: '$57', GBP: '£45', EUR: '€52' },
  yearly: { NPR: 'NPR 4,999', USD: '$47', GBP: '£37', EUR: '€43' },
};

const scrollVariants = {
  hidden: { opacity: 0, y: 32 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] as const },
  },
};

function CheckIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 20 20"
      fill="currentColor"
      aria-hidden="true"
    >
      <path
        fillRule="evenodd"
        d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
        clipRule="evenodd"
      />
    </svg>
  );
}

export function PricingSection() {
  const [billing, setBilling] = useState<BillingPeriod>('yearly');
  const [currency, setCurrency] = useState<Currency>('NPR');

  const showBadge = billing === 'yearly';

  return (
    <>
      {/* Heading */}
      <section className="max-w-7xl mx-auto px-4">
        <motion.div
          variants={scrollVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' }}
        >
          <div className="flex justify-center mb-6">
            <span className="inline-block rounded-full bg-green-400 px-4 py-1.5 text-sm font-semibold text-green-800">
              Pricing
            </span>
          </div>
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold text-gray-950 text-center mb-6 max-w-3xl mx-auto">
            Choose the right plan for your business
          </h2>
          <p className="text-gray-800 text-lg text-center max-w-3xl mx-auto">
            All features included — just choose the plan that fits your team
            size.
          </p>
        </motion.div>
      </section>

      {/* Cards */}
      <section className="max-w-7xl mx-auto px-4 pb-24 pt-16">
        <motion.div
          variants={scrollVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' }}
        >
          {/* Top bar: toggle + currency */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-12 relative">
            {/* Toggle */}
            <div className="bg-neutral-50 rounded-full p-4 inline-flex gap-2">
              <button
                type="button"
                onClick={() => setBilling('monthly')}
                className={`rounded-full px-5 py-2 text-sm font-semibold transition-all cursor-pointer ${
                  billing === 'monthly'
                    ? 'bg-yellow-500 text-black'
                    : 'bg-transparent text-gray-700 hover:text-gray-900'
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setBilling('yearly')}
                className={`rounded-full px-5 py-2 text-sm font-semibold transition-all cursor-pointer ${
                  billing === 'yearly'
                    ? 'bg-yellow-500 text-black'
                    : 'bg-transparent text-gray-700 hover:text-gray-900'
                }`}
              >
                Yearly
              </button>
            </div>

            {/* Currency select */}
            <div className="sm:absolute sm:right-0">
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as Currency)}
                className="bg-neutral-50 rounded-full pl-4 pr-10 py-2.5 text-sm font-medium text-gray-700 appearance-none cursor-pointer border-none outline-none"
                style={{
                  backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%236b7280' stroke-width='2'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' d='M19 9l-7 7-7-7'/%3E%3C/svg%3E")`,
                  backgroundRepeat: 'no-repeat',
                  backgroundPosition: 'right 0.75rem center',
                  backgroundSize: '1rem',
                }}
              >
                <option value="NPR">NPR</option>
                <option value="USD">USD</option>
                <option value="GBP">GBP</option>
                <option value="EUR">EUR</option>
              </select>
            </div>
          </div>

          {/* Cards grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start max-w-lg mx-auto lg:max-w-none">
            {/* Card 1 — Starter */}
            <div className="rounded-[2.5rem] p-8 bg-neutral-50 text-gray-900 min-h-[500px] h-full flex flex-col">
              {/* Header box */}
              <div className="mb-6 rounded-3xl p-6 bg-white">
                <div className="flex items-center justify-between gap-3 mb-3 flex-wrap">
                  <h3 className="text-lg md:text-xl font-semibold text-gray-950">
                    Starter
                  </h3>
                  {showBadge && (
                    <span className="inline-block rounded-full bg-yellow-500 px-3 py-1 text-xs font-semibold text-yellow-900">
                      Get 2 months free
                    </span>
                  )}
                </div>
                <div className="flex items-baseline gap-2 mb-2">
                  <span className="text-3xl md:text-4xl lg:text-5xl font-bold text-gray-950">
                    {starterPrices[billing][currency]}
                  </span>
                  <span className="text-gray-500 text-sm">per month</span>
                </div>
                <p className="text-gray-600 text-sm">
                  Perfect for small shops and new businesses
                </p>
              </div>

              {/* Features */}
              <ul className="space-y-4 mb-8 flex-grow">
                {[
                  '1 user',
                  'Sales & inventory tracking',
                  'Customer management',
                  'Basic reports',
                  'All core features included',
                ].map((feature) => (
                  <li key={feature} className="flex items-center gap-3">
                    <span className="flex items-center justify-center bg-yellow-400 text-yellow-900 rounded-full w-5 h-5 flex-shrink-0">
                      <CheckIcon className="w-3.5 h-3.5" />
                    </span>
                    <span className="text-gray-700">{feature}</span>
                  </li>
                ))}
              </ul>

              {/* CTA */}
              <a
                href="/signup"
                className="flex items-center justify-center bg-black text-white hover:bg-indigo-400 rounded-full h-12 px-6 w-full mt-auto font-semibold text-sm transition-colors"
              >
                Start My Free 14-Day Trial
              </a>
            </div>

            {/* Card 2 — Professional (featured) */}
            <div className="rounded-[2.5rem] p-8 bg-indigo-500 text-white min-h-[500px] h-full flex flex-col">
              {/* Header box */}
              <div className="mb-6 rounded-3xl p-6 bg-white">
                <div className="flex items-center justify-between gap-3 mb-3 flex-wrap">
                  <h3 className="text-lg md:text-xl font-semibold text-gray-950">
                    Professional
                  </h3>
                  {showBadge && (
                    <span className="inline-block rounded-full bg-yellow-500 px-3 py-1 text-xs font-semibold text-yellow-900">
                      Get 2 months free
                    </span>
                  )}
                </div>
                <div className="flex items-baseline gap-2 mb-2">
                  <span className="text-3xl md:text-4xl lg:text-5xl font-bold text-gray-950">
                    {professionalPrices[billing][currency]}
                  </span>
                  <span className="text-gray-500 text-sm">per month</span>
                </div>
                <p className="text-gray-800 text-sm">
                  Ideal for growing businesses with teams
                </p>
              </div>

              {/* Features */}
              <ul className="space-y-4 mb-8 flex-grow">
                {[
                  'Up to 5 users',
                  'Everything in Starter',
                  'Advanced analytics',
                  'Team permissions & roles',
                ].map((feature) => (
                  <li key={feature} className="flex items-center gap-3">
                    <span className="flex items-center justify-center bg-white text-indigo-500 rounded-full w-5 h-5 flex-shrink-0">
                      <CheckIcon className="w-3.5 h-3.5" />
                    </span>
                    <span className="text-white">{feature}</span>
                  </li>
                ))}
              </ul>

              {/* CTA */}
              <a
                href="/signup"
                className="flex items-center justify-center bg-white text-gray-900 hover:bg-gray-950 hover:text-white rounded-full h-12 px-6 w-full mt-auto font-semibold text-sm transition-colors"
              >
                Start My Free 14-Day Trial
              </a>
            </div>

            {/* Card 3 — Enterprise */}
            <div className="rounded-[2.5rem] p-8 bg-neutral-50 text-gray-900 min-h-[500px] h-full flex flex-col">
              {/* Header box */}
              <div className="mb-6 rounded-3xl p-6 bg-white">
                <div className="flex items-center justify-between gap-3 mb-3">
                  <h3 className="text-lg md:text-xl font-semibold text-gray-950">
                    Enterprise
                  </h3>
                </div>
                <div className="flex items-baseline gap-2 mb-2">
                  <span className="text-3xl md:text-4xl lg:text-5xl font-bold text-gray-950">
                    Custom
                  </span>
                </div>
                <p className="text-gray-600 text-sm">
                  Built for large businesses and multi-location operations
                </p>
              </div>

              {/* Features */}
              <ul className="space-y-4 mb-8 flex-grow">
                {['Unlimited users', 'Everything in Professional'].map(
                  (feature) => (
                    <li key={feature} className="flex items-center gap-3">
                      <span className="flex items-center justify-center bg-yellow-400 text-yellow-900 rounded-full w-5 h-5 flex-shrink-0">
                        <CheckIcon className="w-3.5 h-3.5" />
                      </span>
                      <span className="text-gray-700">{feature}</span>
                    </li>
                  )
                )}
              </ul>

              {/* CTA */}
              <a
                href="/contact"
                className="flex items-center justify-center bg-black text-white hover:bg-indigo-400 rounded-full h-12 px-6 w-full mt-auto font-semibold text-sm transition-colors"
              >
                Contact us
              </a>
            </div>
          </div>

          {/* Sub-text */}
          <p className="text-base text-gray-700 mt-8 text-center">
            Free 14-day trial. No credit card required.
          </p>
        </motion.div>
      </section>
    </>
  );
}
