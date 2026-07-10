'use client';

import { useEffect, useState } from 'react';
import { Loader2, CheckCircle, XCircle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAppStore } from '@/lib/store';
import type { OnboardingData } from '@/app/onboarding/page';
import type { Currency, AppLanguage, AppSettings } from '@/lib/domain';

interface Props {
  data: OnboardingData;
  onTaskId: (taskId: string) => void;
  onComplete: () => void;
  onError: () => void;
}

interface ProgressStep {
  step: string;
  status: 'pending' | 'in_progress' | 'done' | 'error';
  message?: string;
}

const STEPS_LABELS: Record<string, string> = {
  create_workspace: 'Creating workspace',
  create_roles: 'Setting up user roles',
  install_blueprint: 'Installing industry blueprint',
  configure_modules: 'Configuring modules',
  setup_coa: 'Setting up chart of accounts',
  configure_dashboard: 'Configuring dashboard',
  save_recommendations: 'Saving recommendations',
  finalize: 'Finalizing setup',
};

const INITIAL_STEPS: ProgressStep[] = Object.entries(STEPS_LABELS).map(([step]) => ({
  step,
  status: 'pending' as const,
  message: STEPS_LABELS[step],
}));

export function WorkspaceCreationStep({ data, onTaskId, onComplete, onError }: Props) {
  const [steps, setSteps] = useState<ProgressStep[]>(INITIAL_STEPS);
  const [error, setError] = useState<string | null>(null);
  const [polling, setPolling] = useState(false);

  const markStepDone = (step: string) => {
    setSteps((prev) =>
      prev.map((s) => (s.step === step ? { ...s, status: 'done' as const } : s))
    );
  };

  const markStepError = (step: string) => {
    setSteps((prev) =>
      prev.map((s) => (s.step === step ? { ...s, status: 'error' as const } : s))
    );
  };

  const advanceStep = (step: string, delay: number) =>
    new Promise<void>((resolve) => {
      setTimeout(() => { markStepDone(step); resolve(); }, delay);
    });

  useEffect(() => {
    const install = async () => {
      try {
        const api = await import('@/lib/api');
        markStepDone('create_workspace');

        const result = await api.startOnboardingInstall({
          blueprint_slug: data.industrySlug,
          org: data.org as Record<string, string>,
          business_size: data.businessSize,
          goals: data.goals,
        });

        if (result?.taskId) {
          onTaskId(result.taskId);
        }

        // Save data locally so it's available even if backend task is still processing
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
          if (data.industrySlug) {
            const bizExists = store.businesses.length > 0;
            const biz = bizExists ? { ...store.businesses[0] } : { id: 'biz-1', name: data.org.businessName || 'My Business', category: '', address: '', phone: data.org.phone, email: data.org.email };
            biz.category = data.industrySlug;
            biz.taxId = data.org.panVat || biz.taxId;
            biz.name = data.org.businessName || biz.name;
            if (!bizExists) {
              useAppStore.setState({ businesses: [biz] });
            } else {
              useAppStore.setState({ businesses: [biz, ...store.businesses.slice(1)] });
            }
          }
        }

        if (result?.taskId) {
          await advanceStep('create_roles', 400);
          await advanceStep('install_blueprint', 500);
          await advanceStep('configure_modules', 400);
          await advanceStep('setup_coa', 400);
          await advanceStep('configure_dashboard', 300);
          await advanceStep('save_recommendations', 300);
          await advanceStep('finalize', 500);
        }
        onComplete();
      } catch (err: unknown) {
        const errorMessage = err instanceof Error ? err.message : 'Installation failed';
        setError(errorMessage);
        markStepError('finalize');
        // Save data locally so onboarding can proceed even without backend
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
          if (data.industrySlug) {
            const bizExists = store.businesses.length > 0;
            const biz = bizExists ? { ...store.businesses[0] } : { id: 'biz-1', name: data.org.businessName || 'My Business', category: '', address: '', phone: data.org.phone, email: data.org.email };
            biz.category = data.industrySlug;
            biz.taxId = data.org.panVat || biz.taxId;
            biz.name = data.org.businessName || biz.name;
            if (!bizExists) {
              useAppStore.setState({ businesses: [biz] });
            } else {
              useAppStore.setState({ businesses: [biz, ...store.businesses.slice(1)] });
            }
          }
        }
        onError?.();
      }
    };

    install();
  }, []);

  const allDone = steps.every((s) => s.status === 'done');

  return (
    <div className="py-6 text-center">
      <h2 className="text-xl font-semibold mb-2">Setting up your workspace</h2>
      <p className="text-sm text-[var(--text-secondary)] mb-8">
        We&apos;re configuring RhinoKhata for your {data.org.businessName}
      </p>

      <div className="max-w-md mx-auto space-y-3 text-left">
        {steps.map((step) => (
          <div
            key={step.step}
            className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-sm transition-all duration-300 ${
              step.status === 'done'
                ? 'border-brand-green-200 bg-brand-green-50'
                : step.status === 'error'
                ? 'border-red-200 bg-red-50'
                : step.status === 'in_progress'
                ? 'border-blue-200 bg-blue-50'
                : 'border-[var(--border-subtle)] bg-[var(--surface-raised)]'
            }`}
          >
            {step.status === 'done' && <CheckCircle size={18} className="text-brand-green-600 flex-shrink-0" />}
            {step.status === 'error' && <XCircle size={18} className="text-red-500 flex-shrink-0" />}
            {step.status === 'in_progress' && <Loader2 size={18} className="animate-spin text-blue-500 flex-shrink-0" />}
            {step.status === 'pending' && <div className="w-[18px] h-[18px] rounded-full border-2 border-[var(--border-subtle)] flex-shrink-0" />}
            <span className={step.status === 'done' ? 'text-brand-green-800' : step.status === 'error' ? 'text-red-800' : ''}>
              {step.message}
            </span>
          </div>
        ))}
      </div>

      {error && (
        <div className="mt-4 text-sm text-red-600">
          {error}
          <Button variant="ghost" size="sm" className="ml-2" onClick={() => window.location.reload()}>
            <RefreshCw size={14} className="mr-1" /> Retry
          </Button>
        </div>
      )}
    </div>
  );
}
