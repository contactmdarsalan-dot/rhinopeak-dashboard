'use client';

import { useState, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Building2,
  Check,
  Factory,
  Hotel,
  Image as ImageIcon,
  MapPin,
  Phone,
  Pill,
  Rocket,
  ShoppingBag,
  SkipForward,
  Store,
  Truck,
  Upload,
  RefreshCw,
  UtensilsCrossed,
  Wheat,
  X,
  Receipt,
  ChevronRight,
  ShieldCheck,
  Loader2,
  HeartPulse,
  HeartHandshake,
  Globe,
  ShoppingCart,
  HardHat,
  GraduationCap,
  Car,
  Scissors,
  Dumbbell,
  Briefcase,
  Lightbulb,
  User,
  Building,
} from 'lucide-react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { updateBusinessProfileInBackend } from '@/lib/api';
import { BUSINESS_INDUSTRIES } from '@/lib/domain';
import { useAppStore } from '@/lib/store';

function IndustryIcon({ industry }: { industry: string }) {
  const iconBySlug: Record<string, React.ReactNode> = {
    manufacturing: <Factory size={20} />,
    retail: <ShoppingBag size={20} />,
    wholesale: <Truck size={20} />,
    hospitality: <Hotel size={20} />,
    pharmacy: <Pill size={20} />,
    salon: <Scissors size={20} />,
    coworking: <Building2 size={20} />,
    fitness: <Dumbbell size={20} />,
    hotel: <Hotel size={20} />,
    restaurant: <UtensilsCrossed size={20} />,
    construction: <HardHat size={20} />,
    hospital: <HeartPulse size={20} />,
    ngo: <HeartHandshake size={20} />,
    travel: <Globe size={20} />,
    ecommerce: <ShoppingCart size={20} />,
    logistics: <Truck size={20} />,
    'real-estate': <Building size={20} />,
    agriculture: <Wheat size={20} />,
    education: <GraduationCap size={20} />,
    automobile: <Car size={20} />,
    gym: <Dumbbell size={20} />,
    'service-company': <Briefcase size={20} />,
    consultancy: <Lightbulb size={20} />,
    freelancer: <User size={20} />,
    startup: <Rocket size={20} />,
  };
  return iconBySlug[industry.toLowerCase()] ?? <Building2 size={20} />;
}

const SETUP_STEPS = [
  { key: 'business', label: 'Business Info', icon: Building2 },
  { key: 'details', label: 'Contact Details', icon: Phone },
  { key: 'branding', label: 'Branding', icon: ImageIcon },
];

const MAX_LOGO_DIMENSION = 200;
const MAX_LOGO_SIZE_BYTES = 2 * 1024 * 1024;

/**
 * Compress an image File to a JPEG data URL no larger than MAX_LOGO_DIMENSION
 * on either side. Reduces base64 payload sent to backend.
 */
function compressImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => {
      let { width, height } = img;
      if (width > MAX_LOGO_DIMENSION || height > MAX_LOGO_DIMENSION) {
        const ratio = Math.min(MAX_LOGO_DIMENSION / width, MAX_LOGO_DIMENSION / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Failed to get canvas context for logo compression.'));
        return;
      }
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => reject(new Error('Failed to load image for compression.'));
    img.src = URL.createObjectURL(file);
  });
}

interface FieldProps {
  label: string;
  required?: boolean;
  error?: string;
  children: React.ReactNode;
  hint?: string;
}

function Field({ label, required, error, children, hint }: FieldProps) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-[var(--text-secondary)]">
        {label}
        {required && <span className="text-[var(--danger-text)] ml-1">*</span>}
      </label>
      {children}
      {hint && !error && (
        <p className="mt-1 text-xs text-[var(--text-muted)]">{hint}</p>
      )}
      {error && (
        <p className="mt-1 text-xs text-[var(--danger-text)]">{error}</p>
      )}
    </div>
  );
}

export function BusinessSetupPage() {
  const router = useRouter();
  const { currentUser, businesses } = useAppStore();
  const existing = businesses?.[0];

  // Step management
  const [currentStep, setCurrentStep] = useState(0);

  // Form state
  const [businessName, setBusinessName] = useState(existing?.name || currentUser?.name || '');
  const [businessCategory, setBusinessCategory] = useState('');
  const [panVatNumber, setPanVatNumber] = useState(existing?.taxId || '');
  const [phone, setPhone] = useState(existing?.phone || '');
  const [address, setAddress] = useState(existing?.address || '');
  const [logoDataUrl, setLogoDataUrl] = useState(existing?.logoUrl || '');
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [compressing, setCompressing] = useState(false);
  const [dragging, setDragging] = useState(false);

  const [stepLoading, setStepLoading] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ── Validation ──────────────────────────────────────────────────────

  const validateStep = useCallback((step: number): boolean => {
    const errors: Record<string, string> = {};
    if (step === 0) {
      if (!businessName.trim()) errors.businessName = 'Business name is required.';
      if (!businessCategory) errors.businessCategory = 'Please select your industry.';
    } else if (step === 1) {
      if (!panVatNumber.trim()) errors.panVatNumber = 'PAN / VAT number is required.';
      else if (!/^[\dA-Z-]+$/i.test(panVatNumber.trim())) errors.panVatNumber = 'Enter a valid PAN / VAT number.';
      if (!phone.trim()) errors.phone = 'Phone number is required.';
      else if (!/^[\d\s\-+()]{7,20}$/.test(phone.trim())) errors.phone = 'Enter a valid phone number.';
      if (!address.trim()) errors.address = 'Address is required.';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }, [businessName, businessCategory, panVatNumber, phone, address]);

  // ── Logo handling ───────────────────────────────────────────────────

  const handleLogoFile = useCallback(async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setFieldErrors(prev => ({ ...prev, logo: 'Please select an image file.' }));
      return;
    }
    if (file.size > MAX_LOGO_SIZE_BYTES) {
      setFieldErrors(prev => ({ ...prev, logo: 'Logo must be under 2 MB.' }));
      return;
    }
    setFieldErrors(prev => ({ ...prev, logo: '' }));
    setLogoFile(file);
    setCompressing(true);
    try {
      const compressedDataUrl = await compressImage(file);
      setLogoDataUrl(compressedDataUrl);
    } catch {
      // Fallback: use original file if compression fails
      setFieldErrors(prev => ({ ...prev, logo: 'Image compression failed. Using original.' }));
      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;
        setLogoDataUrl(result);
      };
      reader.readAsDataURL(file);
    } finally {
      setCompressing(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleLogoFile(file);
  }, [handleLogoFile]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(true);
  }, []);

  const handleDragLeave = useCallback(() => setDragging(false), []);

  const removeLogo = useCallback(() => {
    setLogoDataUrl('');
    setLogoFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, []);

  // ── Navigation ──────────────────────────────────────────────────────

  const nextStep = useCallback(() => {
    if (validateStep(currentStep)) {
      setStepLoading(true);
      // Brief delay so the user sees the loading indicator
      setTimeout(() => {
        setStepLoading(false);
        setCurrentStep(prev => Math.min(prev + 1, SETUP_STEPS.length - 1));
      }, 300);
    }
  }, [currentStep, validateStep]);

  const prevStep = useCallback(() => {
    setCurrentStep(prev => Math.max(prev - 1, 0));
  }, []);

  // ── Submit ──────────────────────────────────────────────────────────

  const handleSubmit = async (skipLogo: boolean = false) => {
    // Validate all required steps before submitting
    if (!validateStep(0)) {
      setCurrentStep(0);
      return;
    }
    if (!validateStep(1)) {
      setCurrentStep(1);
      return;
    }

    setSubmitLoading(true);
    setError('');
    setSubmitAttempted(true);
    try {
      const result = await updateBusinessProfileInBackend({
        businessName: businessName.trim(),
        businessCategory,
        panVatNumber: panVatNumber.trim(),
        phone: phone.trim(),
        address: address.trim(),
        logo: skipLogo ? undefined : logoDataUrl || undefined,
      });
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      useAppStore.setState({ businesses: result.businesses as any, settings: result.settings as any });
      router.push('/dashboard');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Failed to save business profile.');
    } finally {
      setSubmitLoading(false);
    }
  };

  const progress = ((currentStep + 1) / SETUP_STEPS.length) * 100;

  return (
    <main className="rhinokhata-connect-public min-h-screen bg-[var(--surface-page)] text-[var(--text-primary)] flex items-center justify-center" style={{ colorScheme: 'only light' as unknown as React.CSSProperties['colorScheme'] }}>
      <div className="w-full max-w-[640px] px-5 py-10">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
        >
          {/* ── Header ──────────────────────────────────────────────── */}
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-brand-green-100 text-brand-green-600 mb-4">
              <Store size={28} />
            </div>
            <h1 className="text-3xl font-semibold">Set up your business</h1>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">
              Fill in the details below to get your dashboard ready.
            </p>
          </div>

          {/* ── Progress bar ────────────────────────────────────────── */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-3">
              {SETUP_STEPS.map((step, idx) => {
                const StepIcon = step.icon;
                const isActive = idx === currentStep;
                const isCompleted = idx < currentStep;
                return (
                  <div key={step.key} className="flex items-center gap-2">
                    <div
                      className={`flex items-center gap-2 text-xs font-medium transition-colors ${
                        isActive
                          ? 'text-brand-green-600'
                          : isCompleted
                          ? 'text-brand-green-500'
                          : 'text-[var(--text-muted)]'
                      }`}
                    >
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${
                          isActive
                            ? 'bg-brand-green-100 text-brand-green-600 ring-2 ring-brand-green-500'
                            : isCompleted
                            ? 'bg-brand-green-500 text-white'
                            : 'bg-[var(--surface-muted)] text-[var(--text-muted)]'
                        }`}
                      >
                        {isCompleted ? <Check size={14} /> : <StepIcon size={14} />}
                      </div>
                      <span className="hidden sm:inline">{step.label}</span>
                    </div>
                    {idx < SETUP_STEPS.length - 1 && (
                      <ChevronRight size={14} className="text-[var(--text-muted)] mx-1" />
                    )}
                  </div>
                );
              })}
            </div>
            <div className="w-full h-2 bg-[var(--surface-muted)] rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-brand-green-500 rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.4, ease: 'easeInOut' }}
              />
            </div>
          </div>

          {/* ── Form ────────────────────────────────────────────────── */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (currentStep < SETUP_STEPS.length - 1) {
                nextStep();
              } else {
                handleSubmit(false);
              }
            }}
            className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-6 shadow-[var(--shadow-soft)] space-y-5"
          >
            <AnimatePresence mode="wait">
              {/* Step 1: Business Info */}
              {currentStep === 0 && (
                <motion.div
                  key="step-0"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.25 }}
                  className="space-y-5"
                >
                  <div className="flex items-center gap-3 pb-2 border-b border-[var(--border-subtle)]">
                    <Building2 size={18} className="text-brand-green-600" />
                    <h2 className="text-lg font-semibold">Business Information</h2>
                  </div>

                  <Field label="Business name" required error={fieldErrors.businessName}>
                    <div className="relative">
                      <Building2 size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                      <input
                        value={businessName}
                        onChange={(e) => { setBusinessName(e.target.value); setFieldErrors(p => ({ ...p, businessName: '' })); }}
                        className="input-dark w-full rounded-xl py-3 pl-10 pr-4 text-sm"
                        placeholder="Your business name"
                        required
                      />
                    </div>
                  </Field>

                  <Field label="Business industry" required error={fieldErrors.businessCategory}>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {BUSINESS_INDUSTRIES.map((industry) => (
                        <button
                          key={industry}
                          type="button"
                          onClick={() => { setBusinessCategory(industry); setFieldErrors(p => ({ ...p, businessCategory: '' })); }}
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
                  </Field>

                  <div className="flex justify-end pt-2">
                    <Button type="button" onClick={nextStep} disabled={stepLoading} size="lg">
                      {stepLoading ? (
                        <><Loader2 size={16} className="mr-1 animate-spin" /> Validating...</>
                      ) : (
                        <>Continue <ChevronRight size={16} className="ml-1" /></>
                      )}
                    </Button>
                  </div>
                </motion.div>
              )}

              {/* Step 2: Contact Details */}
              {currentStep === 1 && (
                <motion.div
                  key="step-1"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.25 }}
                  className="space-y-5"
                >
                  <div className="flex items-center gap-3 pb-2 border-b border-[var(--border-subtle)]">
                    <Receipt size={18} className="text-brand-green-600" />
                    <h2 className="text-lg font-semibold">Contact & Tax Details</h2>
                  </div>

                  <p className="text-xs text-[var(--text-muted)] -mt-2">
                    These details will appear on your invoices and reports.
                  </p>

                  <Field label="PAN / VAT Number" required error={fieldErrors.panVatNumber} hint="e.g. 302345678 or 123456789012345">
                    <div className="relative">
                      <ShieldCheck size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                      <input
                        value={panVatNumber}
                        onChange={(e) => { setPanVatNumber(e.target.value); setFieldErrors(p => ({ ...p, panVatNumber: '' })); }}
                        className="input-dark w-full rounded-xl py-3 pl-10 pr-4 text-sm"
                        placeholder="e.g. 302345678"
                        required
                      />
                    </div>
                  </Field>

                  <Field label="Phone Number" required error={fieldErrors.phone} hint="e.g. 980-1234567">
                    <div className="relative">
                      <Phone size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                      <input
                        value={phone}
                        onChange={(e) => { setPhone(e.target.value); setFieldErrors(p => ({ ...p, phone: '' })); }}
                        className="input-dark w-full rounded-xl py-3 pl-10 pr-4 text-sm"
                        placeholder="e.g. 980-1234567"
                        type="tel"
                        required
                      />
                    </div>
                  </Field>

                  <Field label="Address" required error={fieldErrors.address} hint="e.g. Kathmandu, Nepal">
                    <div className="relative">
                      <MapPin size={16} className="absolute left-3 top-3 text-[var(--text-muted)]" />
                      <textarea
                        value={address}
                        onChange={(e) => { setAddress(e.target.value); setFieldErrors(p => ({ ...p, address: '' })); }}
                        className="input-dark w-full rounded-xl py-3 pl-10 pr-4 text-sm resize-none"
                        placeholder="e.g. Kathmandu, Nepal"
                        rows={2}
                        required
                      />
                    </div>
                  </Field>

                  <div className="flex justify-between pt-2">
                    <Button type="button" variant="outline" onClick={prevStep} size="lg">
                      Back
                    </Button>
                    <Button type="button" onClick={nextStep} disabled={stepLoading} size="lg">
                      {stepLoading ? (
                        <><Loader2 size={16} className="mr-1 animate-spin" /> Validating...</>
                      ) : (
                        <>Continue <ChevronRight size={16} className="ml-1" /></>
                      )}
                    </Button>
                  </div>
                </motion.div>
              )}

              {/* Step 3: Branding / Logo */}
              {currentStep === 2 && (
                <motion.div
                  key="step-2"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.25 }}
                  className="space-y-5"
                >
                  <div className="flex items-center gap-3 pb-2 border-b border-[var(--border-subtle)]">
                    <ImageIcon size={18} className="text-brand-green-600" />
                    <h2 className="text-lg font-semibold">Branding (Optional)</h2>
                  </div>

                  <p className="text-xs text-[var(--text-muted)] -mt-2">
                    Upload your business logo to appear on invoices, quotations, and reports.
                  </p>

                  <Field label="Business Logo" error={fieldErrors.logo}>
                    <div
                      onDrop={handleDrop}
                      onDragOver={handleDragOver}
                      onDragLeave={handleDragLeave}
                      onClick={() => !compressing && fileInputRef.current?.click()}
                      className={`relative rounded-xl border-2 border-dashed p-6 text-center cursor-pointer transition-all ${
                        dragging
                          ? 'border-brand-green-500 bg-brand-green-50'
                          : logoDataUrl
                          ? 'border-brand-green-300 bg-brand-green-50/30'
                          : compressing
                          ? 'border-brand-green-500 bg-brand-green-50/50 cursor-wait'
                          : 'border-[var(--border-subtle)] hover:border-[var(--border)] hover:bg-[var(--surface-muted)]'
                      }`}
                    >
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        disabled={compressing}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleLogoFile(file);
                        }}
                      />

                      {compressing ? (
                        <div className="flex flex-col items-center gap-2">
                          <Loader2 size={24} className="animate-spin text-brand-green-600" />
                          <p className="text-sm font-medium text-[var(--text-secondary)]">
                            Compressing image...
                          </p>
                        </div>
                      ) : logoDataUrl ? (
                        <div className="flex flex-col items-center gap-3">
                          <div className="relative">
                            <Image
                              src={logoDataUrl}
                              alt="Business Logo Preview"
                              width={200}
                              height={200}
                              className="max-h-32 max-w-full rounded-lg object-contain"
                              unoptimized
                            />
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); removeLogo(); }}
                              className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-[var(--danger-bg)] text-[var(--danger-text)] flex items-center justify-center hover:bg-[var(--danger)] hover:text-white transition-colors"
                            >
                              <X size={12} />
                            </button>
                          </div>
                          <p className="text-xs text-[var(--text-muted)]">
                            {logoFile ? logoFile.name : 'Uploaded logo'} — Click to change
                          </p>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center gap-2">
                          <Upload size={24} className="text-[var(--text-muted)]" />
                          <p className="text-sm font-medium text-[var(--text-secondary)]">
                            Drop your logo here or click to browse
                          </p>
                          <p className="text-xs text-[var(--text-muted)]">
                            PNG, JPG or SVG — Max 2 MB (auto-compressed to 200×200)
                          </p>
                        </div>
                      )}
                    </div>
                  </Field>

                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-4">
                    <h4 className="text-sm font-medium text-[var(--text-secondary)] mb-2">Invoice Preview</h4>
                    <div className="flex items-center gap-4 p-3 rounded-lg bg-white border border-[var(--border-subtle)]">
                      {logoDataUrl ? (
                        <Image src={logoDataUrl} alt="Logo" width={40} height={40} className="w-10 h-10 rounded object-contain" unoptimized />
                      ) : (
                        <div className="w-10 h-10 rounded bg-[var(--surface-muted)] flex items-center justify-center">
                          <ImageIcon size={16} className="text-[var(--text-muted)]" />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-gray-800 truncate">{businessName || 'Your Business'}</p>
                        <p className="text-xs text-gray-500 truncate">{panVatNumber ? `PAN: ${panVatNumber}` : 'PAN/VAT: Not added'}</p>
                        {phone && <p className="text-xs text-gray-500">{phone}</p>}
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-between pt-2">
                    <Button type="button" variant="outline" onClick={prevStep} size="lg">
                      Back
                    </Button>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => handleSubmit(true)}
                        disabled={submitLoading}
                        className="text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-secondary)] transition-colors underline-offset-2 hover:underline"
                      >
                        <SkipForward size={14} className="inline mr-1" />
                        Skip this step
                      </button>
                      <Button type="submit" disabled={submitLoading || compressing} size="lg">
                        {submitLoading ? (
                          <><Loader2 size={16} className="mr-1 animate-spin" /> Saving...</>
                        ) : (
                          <><Check size={16} className="mr-1" /> Complete setup</>
                        )}
                      </Button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {error && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-xl border border-[var(--danger-bg)] bg-[var(--danger-bg)] p-4"
              >
                <div className="flex items-start gap-3">
                  <div className="flex-1 text-sm text-[var(--danger-text)]">{error}</div>
                  {submitAttempted && (
                    <button
                      type="button"
                      onClick={() => handleSubmit(false)}
                      disabled={submitLoading}
                      className="flex-shrink-0 flex items-center gap-1.5 rounded-lg bg-[var(--danger)]/10 px-3 py-1.5 text-xs font-semibold text-[var(--danger-text)] hover:bg-[var(--danger)]/20 transition-colors"
                    >
                      <RefreshCw size={12} />
                      Retry
                    </button>
                  )}
                </div>
              </motion.div>
            )}
          </form>

          {/* ── Summary of what you need ───────────────────────────── */}
          <div className="mt-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-4 shadow-[var(--shadow-soft)]">
            <p className="text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-2">
              You&rsquo;ll need
            </p>
            <div className="flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-green-50 px-3 py-1.5 text-xs font-medium text-brand-green-800">
                <Check size={12} /> PAN / VAT Number
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-green-50 px-3 py-1.5 text-xs font-medium text-brand-green-800">
                <Check size={12} /> Phone Number
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-green-50 px-3 py-1.5 text-xs font-medium text-brand-green-800">
                <Check size={12} /> Business Address
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-muted)] px-3 py-1.5 text-xs font-medium text-[var(--text-muted)]">
                Logo (Optional)
              </span>
            </div>
          </div>
        </motion.div>
      </div>
    </main>
  );
}
