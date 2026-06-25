'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { ArrowRight, Building2, Factory, Hotel, MapPin, Phone, Pill, Rocket, ShoppingBag, Store, Truck, UtensilsCrossed, Wheat } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { updateBusinessProfileInBackend } from '@/lib/api';
import { BUSINESS_INDUSTRIES } from '@/lib/domain';
import { useAppStore } from '@/lib/store';

function IndustryIcon({ industry }: { industry: string }) {
  switch (industry) {
    case 'Manufacturing & Production': return <Factory size={20} />;
    case 'Retail & Wholesale': return <ShoppingBag size={20} />;
    case 'Dairy & Agriculture': return <Wheat size={20} />;
    case 'Food & Beverage': return <UtensilsCrossed size={20} />;
    case 'Pharmaceuticals': return <Pill size={20} />;
    case 'Hospitality & Hotels': return <Hotel size={20} />;
    case 'Trading & Distribution': return <Truck size={20} />;
    case 'SMEs & Startups': return <Rocket size={20} />;
    default: return null;
  }
}

export function BusinessSetupPage() {
  const router = useRouter();
  const { currentUser, businesses } = useAppStore();
  const existing = businesses?.[0];

  const [businessName, setBusinessName] = useState(existing?.name || currentUser?.name || '');
  const [businessCategory, setBusinessCategory] = useState('');
  const [address, setAddress] = useState(existing?.address || '');
  const [phone, setPhone] = useState(existing?.phone || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!businessName.trim()) { setError('Business name is required.'); return; }
    if (!businessCategory) { setError('Please select a business industry.'); return; }
    setLoading(true);
    setError('');
    try {
      const result = await updateBusinessProfileInBackend({
        businessName: businessName.trim(),
        businessCategory,
        phone: phone.trim() || undefined,
        address: address.trim() || undefined,
      });
      useAppStore.setState({ businesses: result.businesses, settings: result.settings as any });
      router.push('/dashboard');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Failed to save business profile.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="rhinopeak-connect-public min-h-screen bg-[var(--surface-page)] text-[var(--text-primary)] flex items-center justify-center" style={{ colorScheme: 'only light' as unknown as React.CSSProperties['colorScheme'] }}>
      <div className="w-full max-w-[560px] px-5 py-12">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
        >
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-brand-green-100 text-brand-green-600 mb-4">
              <Store size={28} />
            </div>
            <h1 className="text-3xl font-semibold">Set up your business</h1>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">
              Tell us about your business to get started with a tailored dashboard.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-6 shadow-[var(--shadow-soft)] space-y-5">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-[var(--text-secondary)]">Business name</label>
              <div className="relative">
                <Building2 size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  className="input-dark w-full rounded-xl py-3 pl-10 pr-4 text-sm"
                  placeholder="Your business name"
                  required
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-[var(--text-secondary)]">Business industry</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {BUSINESS_INDUSTRIES.map((industry) => (
                  <button
                    key={industry}
                    type="button"
                    onClick={() => setBusinessCategory(industry)}
                    className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-sm text-left transition-all duration-200 ${
                      businessCategory === industry
                        ? 'border-brand-green-500 bg-brand-green-50 text-brand-green-900 ring-1 ring-brand-green-500'
                        : 'border-[var(--border-subtle)] bg-[var(--surface-muted)] text-[var(--text-secondary)] hover:border-[var(--border)] hover:bg-[var(--surface-raised)]'
                    }`}
                  >
                    <span className="text-[var(--text-muted)]"><IndustryIcon industry={industry} /></span>
                    <span className="font-medium">{industry}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-[var(--text-secondary)]">Address (optional)</label>
              <div className="relative">
                <MapPin size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="input-dark w-full rounded-xl py-3 pl-10 pr-4 text-sm"
                  placeholder="e.g. Kathmandu, Nepal"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-[var(--text-secondary)]">Phone (optional)</label>
              <div className="relative">
                <Phone size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="input-dark w-full rounded-xl py-3 pl-10 pr-4 text-sm"
                  placeholder="e.g. 980-1234567"
                />
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-[var(--danger-bg)] bg-[var(--danger-bg)] p-4 text-sm text-[var(--danger-text)]">
                {error}
              </div>
            )}

            <Button type="submit" disabled={loading} size="lg" className="w-full">
              {loading ? 'Saving...' : <><span>Complete setup</span> <ArrowRight size={16} /></>}
            </Button>
          </form>
        </motion.div>
      </div>
    </main>
  );
}