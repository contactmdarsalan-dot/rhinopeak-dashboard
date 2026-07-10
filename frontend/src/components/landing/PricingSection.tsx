'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Button, buttonVariants } from '@/components/ui/button';
import { getPlans, getPlanFeatures } from '@/lib/api';
import { defaultPlans, defaultPlanFeatures } from '@/lib/defaultPlans';
import type { PlanFeature, Plan } from '@/lib/domain';

type BillingPeriod = 'monthly' | 'yearly';
type Currency = 'NPR' | 'USD' | 'GBP' | 'EUR';

const currencies: Currency[] = ['NPR', 'USD', 'GBP', 'EUR'];

const scrollVariants = {
  hidden: { opacity: 0, y: 32 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] as const },
  },
};

function formatPrice(price: number, currency: Currency): string {
  if (price <= 0) return 'Custom';
  const symbols: Record<Currency, string> = { NPR: 'NPR ', USD: '$', GBP: '£', EUR: '€' };
  return `${symbols[currency]}${price.toLocaleString()}`;
}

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
  const [plans, setPlans] = useState<Plan[]>([]);
  const [features, setFeatures] = useState<PlanFeature[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        const [plansRes, featuresRes] = await Promise.all([
          getPlans().catch(() => null),
          getPlanFeatures().catch(() => null),
        ]);
        setPlans(plansRes?.plans?.filter((p) => p.isActive).sort((a, b) => a.sortOrder - b.sortOrder) ?? defaultPlans);
        setFeatures(featuresRes?.features ?? defaultPlanFeatures);
      } catch {
        setPlans(defaultPlans);
        setFeatures(defaultPlanFeatures);
      } finally {
        setLoading(false);
      }
    }
    void fetchData();
  }, []);

  const showBadge = billing === 'yearly';
  const featureMap = new Map(features.map((f) => [f.id, f]));

  return (
    <>
      <section className="max-w-7xl mx-auto px-4">
        <motion.div
          variants={scrollVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' }}
        >
          <div className="flex justify-center mb-6">
            <span className="inline-flex items-center px-4 py-1.5 rounded-full text-sm font-semibold bg-brand-green-100 text-brand-green-900 border border-brand-green-100/60">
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

      <section className="max-w-7xl mx-auto px-4 pb-24 pt-16">
        <motion.div
          variants={scrollVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' }}
        >
          {loading ? (
            <div className="text-center py-12 text-gray-500">Loading plans…</div>
          ) : (
            <>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-12 relative">
                <div className="bg-gray-50 border border-gray-200/60 rounded-full p-1 inline-flex gap-1 shadow-[0_2px_8px_rgba(0,0,0,0.02)]">
                  <Button
                    type="button"
                    size="sm"
                    variant={billing === 'monthly' ? 'default' : 'ghost'}
                    onClick={() => setBilling('monthly')}
                  >
                    Monthly
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={billing === 'yearly' ? 'default' : 'ghost'}
                    onClick={() => setBilling('yearly')}
                  >
                    Yearly
                  </Button>
                </div>
                <div className="sm:absolute sm:right-0">
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value as Currency)}
                    className="bg-neutral-50 rounded-full pl-4 pr-10 py-2.5 text-sm font-medium text-gray-750 appearance-none cursor-pointer border border-gray-250/20 outline-none"
                    style={{
                      backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%236b7280' stroke-width='2'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' d='M19 9l-7 7-7-7'/%3E%3C/svg%3E")`,
                      backgroundRepeat: 'no-repeat',
                      backgroundPosition: 'right 0.75rem center',
                      backgroundSize: '1rem',
                    }}
                  >
                    {currencies.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>

              <div
                className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-stretch max-w-lg mx-auto lg:max-w-none"
                style={{ gridTemplateColumns: plans.length === 1 ? '1fr' : plans.length === 2 ? '1fr 1fr' : undefined }}
              >
                {plans.map((plan) => {
                  const isCustom = plan.monthlyPrice <= 0;
                  const price = billing === 'yearly' ? plan.annualPrice : plan.monthlyPrice;
                  const planFeatures = plan.featureIds.map((fid) => featureMap.get(fid)).filter(Boolean) as PlanFeature[];

                  if (plan.highlighted) {
                    return (
                      <div
                        key={plan.id}
                        className="rounded-[2.5rem] p-8 bg-brand-green-500 text-white min-h-[500px] h-full flex flex-col shadow-[0_16px_40px_rgba(11,70,53,0.12)] transition-all duration-300 hover:shadow-[0_24px_50px_rgba(11,70,53,0.18)] hover:-translate-y-1.5 relative overflow-hidden"
                      >
                        <div className="mb-6 rounded-3xl p-6 bg-white text-gray-900 shadow-sm border border-brand-green-600/10">
                          <div className="flex items-center justify-between gap-3 mb-3 flex-wrap">
                            <h3 className="text-lg md:text-xl font-semibold text-brand-green-900">
                              {plan.name}
                            </h3>
                            {showBadge && plan.badgeText && (
                              <span className="inline-block rounded-full bg-brand-orange-500 px-3 py-1 text-xs font-semibold text-white">
                                {plan.badgeText}
                              </span>
                            )}
                          </div>
                          <div className="flex items-baseline gap-2 mb-2">
                            <span className="text-3xl md:text-4xl lg:text-5xl font-bold text-gray-950">
                              {isCustom ? formatPrice(0, currency) : formatPrice(price, currency)}
                            </span>
                            {!isCustom && <span className="text-gray-500 text-sm">per month</span>}
                          </div>
                          <p className="text-gray-600 text-sm">
                            {plan.description}
                          </p>
                        </div>

                        <ul className="space-y-4 mb-8 flex-grow">
                          {planFeatures.map((feature) => (
                            <li key={feature.id} className="flex items-center gap-3">
                              <span className="flex items-center justify-center bg-brand-green-600 text-white rounded-full w-5 h-5 flex-shrink-0">
                                <CheckIcon className="w-3.5 h-3.5" />
                              </span>
                              <span className="text-white/95">{feature.name}</span>
                            </li>
                          ))}
                        </ul>

                        <a
                          href={plan.ctaHref}
                          className={buttonVariants({ size: "lg", className: "w-full mt-auto shadow-md" })}
                        >
                          {plan.ctaText}
                        </a>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={plan.id}
                      className="rounded-[2.5rem] p-8 bg-gray-50 border border-gray-100 shadow-[0_4px_24px_rgba(0,0,0,0.01)] text-gray-900 min-h-[500px] h-full flex flex-col transition-all duration-300 hover:shadow-[0_12px_32px_rgba(11,70,53,0.03)] hover:-translate-y-1"
                    >
                      <div className="mb-6 rounded-3xl p-6 bg-white border border-gray-100 shadow-[0_2px_8px_rgba(0,0,0,0.01)]">
                        <div className="flex items-center justify-between gap-3 mb-3 flex-wrap">
                          <h3 className="text-lg md:text-xl font-semibold text-gray-950">
                            {plan.name}
                          </h3>
                          {showBadge && plan.badgeText && (
                            <span className="inline-block rounded-full bg-brand-orange-50 border border-brand-orange-100 px-3 py-1 text-xs font-semibold text-brand-orange-600">
                              {plan.badgeText}
                            </span>
                          )}
                        </div>
                        <div className="flex items-baseline gap-2 mb-2">
                          <span className="text-3xl md:text-4xl lg:text-5xl font-bold text-gray-950">
                            {isCustom ? formatPrice(0, currency) : formatPrice(price, currency)}
                          </span>
                          {!isCustom && <span className="text-gray-500 text-sm">per month</span>}
                        </div>
                        <p className="text-gray-600 text-sm">
                          {plan.description}
                        </p>
                      </div>

                      <ul className="space-y-4 mb-8 flex-grow">
                        {planFeatures.map((feature) => (
                          <li key={feature.id} className="flex items-center gap-3">
                            <span className="flex items-center justify-center bg-brand-green-50 text-brand-green-600 rounded-full w-5 h-5 flex-shrink-0">
                              <CheckIcon className="w-3.5 h-3.5" />
                            </span>
                            <span className="text-gray-700">{feature.name}</span>
                          </li>
                        ))}
                      </ul>

                      <a
                        href={plan.ctaHref}
                        className={buttonVariants({
                          size: "lg",
                          className: `${plan.highlighted ? 'bg-brand-green-900 hover:bg-brand-green-600' : 'bg-brand-green-900 hover:bg-brand-green-600'} w-full mt-auto`,
                        })}
                      >
                        {plan.ctaText}
                      </a>
                    </div>
                  );
                })}
              </div>

              <p className="text-base text-gray-700 mt-8 text-center">
                Free 14-day trial. No credit card required.
              </p>
            </>
          )}
        </motion.div>
      </section>
    </>
  );
}
