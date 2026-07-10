'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { useAppStore } from '@/lib/store';
import { request } from '@/lib/api';
import type { Currency, AppLanguage, AppSettings } from '@/lib/domain';

// Step components
import {
  WelcomeStep,
  OrgStep,
  IndustryStep,
  AIBlueprintStep,
  BusinessSizeStep,
  GoalsStep,
  WorkspaceCreationStep,
  SubscriptionStep,
  WelcomeReadyStep,
  AITourStep,
  ImportStep,
  MarketplaceStep,
  AIAdvisorStep,
} from '@/components/onboarding/steps';

export type OnboardingData = {
  org: {
    businessName: string;
    email: string;
    phone: string;
    country: string;
    timezone: string;
    currency: string;
    language: string;
    fiscalYearStart: string;
    province: string;
    district: string;
    panVat: string;
  };
  industrySlug: string;
  businessSize: 'solo' | 'small' | 'medium' | 'large' | 'enterprise' | null;
  goals: string[];
  plan: 'free' | 'professional' | 'enterprise' | null;
  importSource: string | null;
  taskId: string | null;
};

const INITIAL_DATA: OnboardingData = {
  org: {
    businessName: '',
    email: '',
    phone: '',
    country: 'NP',
    timezone: 'Asia/Kathmandu',
    currency: 'NPR',
    language: 'en',
    fiscalYearStart: 'April',
    province: '',
    district: '',
    panVat: '',
  },
  industrySlug: '',
  businessSize: null,
  goals: [],
  plan: null,
  importSource: null,
  taskId: null,
};

const TOTAL_STEPS = 13;

const STEP_NAMES = [
  'Welcome',
  'Organization',
  'Industry',
  'Blueprint Preview',
  'Business Size',
  'Goals',
  'Creating Workspace',
  'Subscription',
  'Ready',
  'Tour',
  'Import Data',
  'Marketplace',
  'AI Advisor',
];

export default function OnboardingPage() {
  const router = useRouter();
  const { isAuthenticated, businesses } = useAppStore();
  const [hydrated, setHydrated] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [data, setData] = useState<OnboardingData>(INITIAL_DATA);
  const [detected, setDetected] = useState<Record<string, string> | null>(null);

  useEffect(() => { setHydrated(true); }, []);

  // Redirect non-authenticated or already-setup users
  useEffect(() => {
    if (!hydrated) return;
    if (!isAuthenticated) { router.push('/login'); return; }
    const biz = businesses?.[0];
    if (biz?.category && biz.category !== 'General' && biz.category !== '' && biz?.taxId) {
      router.push('/dashboard');
    }
  }, [hydrated, isAuthenticated, businesses, router]);

  // Auto-detect on mount
  useEffect(() => {
    if (!hydrated || !isAuthenticated) return;
    request<{ detected: Record<string, string> }>('/onboarding/detect')
      .then((res) => {
        setDetected(res.detected);
        setData((prev) => ({
          ...prev,
          org: { ...prev.org, ...res.detected },
        }));
      })
      .catch(() => {});
  }, [hydrated, isAuthenticated]);

  const updateOrg = useCallback((patch: Partial<OnboardingData['org']>) => {
    setData((prev) => ({ ...prev, org: { ...prev.org, ...patch } }));
  }, []);

  const setIndustry = useCallback((slug: string) => {
    setData((prev) => ({ ...prev, industrySlug: slug }));
  }, []);

  const setBusinessSize = useCallback((size: OnboardingData['businessSize']) => {
    setData((prev) => ({ ...prev, businessSize: size }));
  }, []);

  const toggleGoal = useCallback((goals: string[]) => {
    setData((prev) => ({ ...prev, goals }));
  }, []);

  const setPlan = useCallback((plan: OnboardingData['plan']) => {
    setData((prev) => ({ ...prev, plan }));
  }, []);

  const setTaskId = useCallback((taskId: string) => {
    setData((prev) => ({ ...prev, taskId }));
  }, []);

  const setImportSource = useCallback((source: string | null) => {
    setData((prev) => ({ ...prev, importSource: source }));
  }, []);

  const nextStep = useCallback(() => {
    setCurrentStep((prev) => Math.min(prev + 1, TOTAL_STEPS - 1));
  }, []);

  const prevStep = useCallback(() => {
    setCurrentStep((prev) => Math.max(prev - 1, 0));
  }, []);

  const goToStep = useCallback((step: number) => {
    setCurrentStep(Math.max(0, Math.min(step, TOTAL_STEPS - 1)));
  }, []);

  const progress = ((currentStep + 1) / TOTAL_STEPS) * 100;

  if (!hydrated || !isAuthenticated) return null;

  return (
    <main className="rhinokhata-connect-public min-h-screen bg-[var(--surface-page)] text-[var(--text-primary)] flex items-center justify-center">
      <div className="w-full max-w-[720px] px-5 py-8">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
        >
          {/* Progress bar */}
          {currentStep > 0 && currentStep < 10 && (
            <div className="mb-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-[var(--text-muted)]">
                  Step {currentStep + 1} of {TOTAL_STEPS}
                </span>
                <span className="text-xs font-medium text-brand-green-600">
                  {Math.round(progress)}%
                </span>
              </div>
              <div className="w-full h-1.5 bg-[var(--surface-muted)] rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-brand-green-500 rounded-full"
                  initial={{ width: 0 }}
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 0.4, ease: 'easeInOut' }}
                />
              </div>
            </div>
          )}

          {/* Step content */}
          <AnimatePresence mode="wait">
            <motion.div
              key={`step-${currentStep}`}
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -30 }}
              transition={{ duration: 0.25 }}
            >
              {currentStep === 0 && (
                <WelcomeStep onNext={nextStep} />
              )}
              {currentStep === 1 && (
                <OrgStep
                  data={data.org}
                  detected={detected}
                  onChange={updateOrg}
                  onNext={nextStep}
                  onBack={prevStep}
                />
              )}
              {currentStep === 2 && (
                <IndustryStep
                  selected={data.industrySlug}
                  onSelect={(slug) => { setIndustry(slug); nextStep(); }}
                  onBack={prevStep}
                />
              )}
              {currentStep === 3 && (
                <AIBlueprintStep
                  industrySlug={data.industrySlug}
                  onNext={nextStep}
                  onBack={prevStep}
                />
              )}
              {currentStep === 4 && (
                <BusinessSizeStep
                  selected={data.businessSize}
                  onSelect={setBusinessSize}
                  onNext={nextStep}
                  onBack={prevStep}
                />
              )}
              {currentStep === 5 && (
                <GoalsStep
                  selected={data.goals}
                  onToggle={toggleGoal}
                  onNext={nextStep}
                  onBack={prevStep}
                />
              )}
              {currentStep === 6 && (
                <WorkspaceCreationStep
                  data={data}
                  onTaskId={setTaskId}
                  onComplete={() => goToStep(7)}
                  onError={() => {}}
                />
              )}
              {currentStep === 7 && (
                <SubscriptionStep
                  businessSize={data.businessSize}
                  onSelect={setPlan}
                  onNext={nextStep}
                  onBack={prevStep}
                />
              )}
              {currentStep === 8 && (
                <WelcomeReadyStep
                  industrySlug={data.industrySlug}
                  onNext={nextStep}
                />
              )}
              {currentStep === 9 && (
                <AITourStep
                  onNext={nextStep}
                  onBack={prevStep}
                  onSkip={() => goToStep(11)}
                />
              )}
              {currentStep === 10 && (
                <ImportStep
                  selected={data.importSource}
                  onSelect={setImportSource}
                  onNext={nextStep}
                  onSkip={() => goToStep(11)}
                  onBack={prevStep}
                />
              )}
              {currentStep === 11 && (
                <MarketplaceStep
                  industrySlug={data.industrySlug}
                  onNext={nextStep}
                  onSkip={() => goToStep(12)}
                  onBack={prevStep}
                />
              )}
              {currentStep === 12 && (
                <AIAdvisorStep
                  onDone={async () => {
                    const store = useAppStore.getState();
                    if (data.org.businessName || data.industrySlug) {
                      store.updateSettings({
                        businessName: data.org.businessName || store.settings.businessName,
                        panVatNumber: data.org.panVat || store.settings.panVatNumber,
                        timezone: data.org.timezone || store.settings.timezone,
                        currency: (data.org.currency as Currency) || store.settings.currency,
                        language: (data.org.language as AppLanguage) || store.settings.language,
                        fiscalYearStart: (data.org.fiscalYearStart as AppSettings['fiscalYearStart']) || store.settings.fiscalYearStart,
                      });
                      // Persist to backend so dashboard bootstrap won't overwrite
                      try {
                        const { updateBusinessProfileInBackend } = await import('@/lib/api');
                        await updateBusinessProfileInBackend({
                          businessName: data.org.businessName || store.settings.businessName,
                          businessCategory: data.industrySlug,
                          panVatNumber: data.org.panVat || store.settings.panVatNumber,
                          phone: data.org.phone || '',
                          address: '',
                        });
                      } catch {
                        // Local state is already updated — proceed anyway
                      }
                      const updated = useAppStore.getState();
                      if (data.industrySlug) {
                        if (updated.businesses.length > 0) {
                          const first = updated.businesses[0];
                          useAppStore.setState({
                            businesses: [
                              { ...first, category: data.industrySlug, taxId: data.org.panVat || first.taxId },
                              ...updated.businesses.slice(1),
                            ],
                          });
                        } else {
                          useAppStore.setState({
                            businesses: [{
                              id: 'biz-1', name: data.org.businessName || 'My Business',
                              category: data.industrySlug, address: '',
                              phone: data.org.phone, email: data.org.email,
                              taxId: data.org.panVat,
                            }],
                          });
                        }
                      }
                    }
                    router.push('/dashboard');
                  }}
                  onboardingData={data}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </motion.div>
      </div>
    </main>
  );
}
