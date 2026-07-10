'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Building2, Globe, Clock, DollarSign, MapPin, Mail, Phone, BadgePercent, Check, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { OnboardingData } from '@/app/onboarding/page';

interface Props {
  data: OnboardingData['org'];
  detected: Record<string, string> | null;
  onChange: (patch: Partial<OnboardingData['org']>) => void;
  onNext: () => void;
  onBack: () => void;
}

const COUNTRIES = [
  { code: 'NP', name: 'Nepal' },
  { code: 'US', name: 'United States' },
  { code: 'IN', name: 'India' },
  { code: 'GB', name: 'United Kingdom' },
  { code: 'AU', name: 'Australia' },
  { code: 'CA', name: 'Canada' },
  { code: 'AE', name: 'UAE' },
  { code: 'BD', name: 'Bangladesh' },
  { code: 'LK', name: 'Sri Lanka' },
];

const DETECTED_FIELDS: Record<string, string> = {
  country: 'Country',
  currency: 'Currency',
  timezone: 'Timezone',
  language: 'Language',
};

const inputClass = 'w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] py-3 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-brand-green-500 focus:border-transparent';

export function OrgStep({ data, detected, onChange, onNext, onBack }: Props) {
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!data.businessName.trim()) errs.businessName = 'Required';
    if (!data.email.trim()) errs.email = 'Required';
    if (!data.phone.trim()) errs.phone = 'Required';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleNext = () => {
    if (validate()) onNext();
  };

  const isDetected = (field: string) => detected?.[field] !== undefined;

  const labelClass = (field: string) =>
    `mb-1.5 block text-sm font-medium ${isDetected(field) ? 'text-brand-green-700' : 'text-[var(--text-secondary)]'}`;

  return (
    <div className="py-6">
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center gap-3 pb-4 border-b border-[var(--border-subtle)] mb-6"
      >
        <Building2 size={20} className="text-brand-green-600" />
        <h2 className="text-xl font-semibold">Tell us about your business</h2>
      </motion.div>

      {/* Live detection status */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="mb-6"
      >
        {detected === null ? (
          <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-sm text-amber-800 flex items-center gap-2">
            <Loader2 size={14} className="animate-spin" />
            Detecting your location...
          </div>
        ) : (
          <div className="rounded-xl bg-brand-green-50 border border-brand-green-200 p-3 text-sm text-brand-green-800">
            <div className="flex items-center gap-2 mb-2">
              <Check size={14} className="text-brand-green-600" />
              <span className="font-medium">Auto-detected from your connection</span>
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
              {Object.entries(DETECTED_FIELDS).map(([key, label]) => {
                const val = detected[key];
                if (!val) return null;
                return (
                  <span key={key} className="inline-flex items-center gap-1">
                    <span className="text-brand-green-600">{label}:</span>
                    <span className="font-medium">{key === 'country' ? (val === 'NP' ? 'Nepal' : val) : val}</span>
                  </span>
                );
              })}
            </div>
          </div>
        )}
      </motion.div>

      <div className="space-y-4">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
        >
          <label className={labelClass('businessName')}>Business name *</label>
          <div className="relative">
            <Building2 size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              value={data.businessName}
              onChange={(e) => onChange({ businessName: e.target.value })}
              className={inputClass}
              placeholder="e.g. Himalayan Hotel"
            />
          </div>
          {errors.businessName && <p className="text-xs text-red-500 mt-1">{errors.businessName}</p>}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="grid grid-cols-2 gap-4"
        >
          <div>
            <label className={labelClass('email')}>Email *</label>
            <div className="relative">
              <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                value={data.email}
                onChange={(e) => onChange({ email: e.target.value })}
                className={inputClass}
                placeholder="email@business.com"
              />
            </div>
            {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email}</p>}
          </div>
          <div>
            <label className={labelClass('phone')}>Phone *</label>
            <div className="relative">
              <Phone size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                value={data.phone}
                onChange={(e) => onChange({ phone: e.target.value })}
                className={inputClass}
                placeholder="+977 98..."
              />
            </div>
            {errors.phone && <p className="text-xs text-red-500 mt-1">{errors.phone}</p>}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="grid grid-cols-2 gap-4"
        >
          <div>
            <label className={labelClass('country')}>
              Country {isDetected('country') && <span className="text-[10px] text-brand-green-600">(auto-detected)</span>}
            </label>
            <div className="relative">
              <Globe size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
              <select
                value={data.country}
                onChange={(e) => onChange({ country: e.target.value })}
                className={inputClass}
                style={{ paddingLeft: '2.5rem' }}
              >
                {COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>{c.name}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className={labelClass('currency')}>
              Currency {isDetected('currency') && <span className="text-[10px] text-brand-green-600">(auto-detected)</span>}
            </label>
            <div className="relative">
              <DollarSign size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
              <select
                value={data.currency}
                onChange={(e) => onChange({ currency: e.target.value })}
                className={inputClass}
                style={{ paddingLeft: '2.5rem' }}
              >
                <option value="NPR">NPR (Rs)</option>
                <option value="USD">USD ($)</option>
                <option value="INR">INR (₹)</option>
                <option value="EUR">EUR (€)</option>
              </select>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="grid grid-cols-2 gap-4"
        >
          <div>
            <label className={labelClass('timezone')}>
              Timezone {isDetected('timezone') && <span className="text-[10px] text-brand-green-600">(auto-detected)</span>}
            </label>
            <div className="relative">
              <Clock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
              <select
                value={data.timezone}
                onChange={(e) => onChange({ timezone: e.target.value })}
                className={inputClass}
                style={{ paddingLeft: '2.5rem' }}
              >
                <option value="Asia/Kathmandu">Asia/Kathmandu (UTC+5:45)</option>
                <option value="Asia/Kolkata">Asia/Kolkata (UTC+5:30)</option>
                <option value="UTC">UTC</option>
                <option value="America/New_York">America/New_York</option>
              </select>
            </div>
          </div>
          <div>
            <label className={labelClass('language')}>
              Language {isDetected('language') && <span className="text-[10px] text-brand-green-600">(auto-detected)</span>}
            </label>
            <div className="relative">
              <Globe size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
              <select
                value={data.language}
                onChange={(e) => onChange({ language: e.target.value })}
                className={inputClass}
                style={{ paddingLeft: '2.5rem' }}
              >
                <option value="en">English</option>
                <option value="ne">नेपाली (Nepali)</option>
              </select>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
          className="grid grid-cols-2 gap-4"
        >
          <div>
            <label className={labelClass('panVat')}>PAN / VAT Number</label>
            <div className="relative">
              <BadgePercent size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                value={data.panVat}
                onChange={(e) => onChange({ panVat: e.target.value })}
                className={inputClass}
                placeholder="e.g. 123456789 (optional)"
              />
            </div>
          </div>
          <div>
            <label className={labelClass('fiscalYearStart')}>Fiscal Year Start</label>
            <div className="relative">
              <Clock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
              <select
                value={data.fiscalYearStart}
                onChange={(e) => onChange({ fiscalYearStart: e.target.value })}
                className={inputClass}
                style={{ paddingLeft: '2.5rem' }}
              >
                {['January', 'April', 'July', 'October', 'Shrawan'].map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="grid grid-cols-2 gap-4"
        >
          <div>
            <label className={labelClass('province')}>Province</label>
            <div className="relative">
              <MapPin size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                value={data.province}
                onChange={(e) => onChange({ province: e.target.value })}
                className={inputClass}
                style={{ paddingLeft: '2.5rem' }}
                placeholder="Province"
              />
            </div>
          </div>
          <div>
            <label className={labelClass('district')}>District</label>
            <div className="relative">
              <MapPin size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                value={data.district}
                onChange={(e) => onChange({ district: e.target.value })}
                className={inputClass}
                style={{ paddingLeft: '2.5rem' }}
                placeholder="District"
              />
            </div>
          </div>
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
        className="flex justify-between mt-8"
      >
        <Button variant="outline" onClick={onBack}>Back</Button>
        <Button onClick={handleNext}>Continue</Button>
      </motion.div>
    </div>
  );
}
