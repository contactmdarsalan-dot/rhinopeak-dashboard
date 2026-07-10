'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { registerWithBackend } from '@/lib/api';
import { useAppStore } from '@/lib/store';
import { Eye, EyeOff, Loader2 } from 'lucide-react';

interface RegisterFormProps {
  onSwitchToLogin: () => void;
}

export function RegisterForm({ onSwitchToLogin }: RegisterFormProps) {
  const router = useRouter();
  const { completeAuth, markBackendOffline } = useAppStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const getPasswordStrength = (p: string): { label: string; color: string; width: string } => {
    if (p.length < 8) return { label: 'Too short', color: 'bg-red-500', width: 'w-1/4' };
    const hasUpper = /[A-Z]/.test(p);
    const hasLower = /[a-z]/.test(p);
    const hasDigit = /\d/.test(p);
    const score = [hasUpper, hasLower, hasDigit].filter(Boolean).length;
    if (score < 2) return { label: 'Weak', color: 'bg-red-500', width: 'w-2/4' };
    if (score < 3) return { label: 'Medium', color: 'bg-yellow-500', width: 'w-3/4' };
    return { label: 'Strong', color: 'bg-green-500', width: 'w-full' };
  };

  const strength = getPasswordStrength(password);
  const isValid = password.length >= 8 && /[A-Z]/.test(password) && /[a-z]/.test(password) && /\d/.test(password);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid) return;
    setLoading(true);
    setError('');
    try {
      const response = await registerWithBackend(name, email, password, businessName);
      completeAuth(response.user, response.session, response.bootstrap, 'Workspace created. Start by adding products, customers, and team roles.');
      router.push('/setup');
    } catch (caught) {
      const nextError = caught instanceof Error ? caught.message : 'Registration failed.';
      if (/fetch|network|failed/i.test(nextError)) markBackendOffline(nextError);
      setError(nextError);
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45 }}
    >
      <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[var(--accent)]">Start free</p>
      <h1 className="mt-3 text-3xl font-semibold">Create your business workspace.</h1>
      <p className="mt-3 text-sm leading-6 text-[var(--text-secondary)]">
        Add the owner account first. Products, customers, roles, billing, and reports are ready after signup.
      </p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-4">
        <div>
          <label htmlFor="reg-name" className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">Your name</label>
          <input
            id="reg-name"
            type="text"
            autoComplete="name"
            placeholder="Owner name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-page)] px-4 py-3 text-sm text-[var(--text-primary)] outline-none transition-colors focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/20"
            required
            minLength={1}
            maxLength={100}
          />
        </div>
        <div>
          <label htmlFor="reg-email" className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">Work email</label>
          <input
            id="reg-email"
            type="email"
            autoComplete="email"
            placeholder="owner@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-page)] px-4 py-3 text-sm text-[var(--text-primary)] outline-none transition-colors focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/20"
            required
          />
        </div>
        <div>
          <label htmlFor="reg-business" className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">Business name</label>
          <input
            id="reg-business"
            type="text"
            autoComplete="organization"
            placeholder="Business or branch name"
            value={businessName}
            onChange={(e) => setBusinessName(e.target.value)}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-page)] px-4 py-3 text-sm text-[var(--text-primary)] outline-none transition-colors focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/20"
            required
            minLength={1}
            maxLength={200}
          />
        </div>
        <div>
          <label htmlFor="reg-password" className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">Password</label>
          <div className="relative">
            <input
              id="reg-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="At least 8 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-page)] px-4 py-3 pr-12 text-sm text-[var(--text-primary)] outline-none transition-colors focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/20"
              required
              minLength={8}
              maxLength={128}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-secondary)]"
              tabIndex={-1}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          {password.length > 0 && (
            <div className="mt-2">
              <div className="h-1.5 w-full rounded-full bg-[var(--border-subtle)]">
                <div className={`h-full rounded-full transition-all ${strength.color} ${strength.width}`} />
              </div>
              <p className={`mt-1 text-xs ${strength.color.replace('bg-', 'text-')}`}>{strength.label}</p>
            </div>
          )}
        </div>

        {error && (
          <div className="rounded-xl border border-[var(--danger-bg)] bg-[var(--danger-bg)] p-4 text-sm text-[var(--danger-text)]">{error}</div>
        )}

        <Button type="submit" disabled={loading || !isValid} className="w-full">
          {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
          {loading ? 'Creating workspace...' : 'Create workspace'}
        </Button>
      </form>

      <p className="mt-6 text-xs leading-5 text-[var(--text-muted)]">
        Use RhinoKhata for real business records and customer operations.
      </p>

      <p className="mt-6 text-center text-sm text-[var(--text-secondary)]">
        Already have an account?{' '}
        <button
          type="button"
          onClick={onSwitchToLogin}
          className="font-semibold text-[var(--accent)] hover:underline"
        >
          Log in
        </button>
      </p>
    </motion.div>
  );
}
