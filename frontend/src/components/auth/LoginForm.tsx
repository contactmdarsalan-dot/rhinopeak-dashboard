'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import {
  loginWithBackend,
  verifyMfa,
} from '@/lib/api';
import { useAppStore } from '@/lib/store';
import { Eye, EyeOff, Loader2 } from 'lucide-react';

interface LoginFormProps {
  onSwitchToRegister: () => void;
  onSwitchToReset: () => void;
}

export function LoginForm({ onSwitchToRegister, onSwitchToReset }: LoginFormProps) {
  const router = useRouter();
  const { completeAuth, markBackendOffline, setMfaPending, setPreAuthToken } = useAppStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [mfaCode, setMfaCode] = useState('');
  const [mfaLoading, setMfaLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const response = await loginWithBackend(email, password);
      if (response.mfaRequired) {
        setMfaPending(true);
        setPreAuthToken(response.preAuthToken ?? null);
        return;
      }
      completeAuth(
        response.user,
        response.session,
        response.bootstrap,
        `Welcome back, ${response.user.name}.`,
      );
      const biz = response.bootstrap.businesses?.[0];
      const profileComplete = !!(biz?.category && biz.category !== 'General' && biz?.taxId && biz?.phone && biz?.address);
      router.push(profileComplete ? '/dashboard' : '/setup');
    } catch (caught) {
      const nextError = caught instanceof Error ? caught.message : 'Login failed.';
      if (/fetch|network|failed/i.test(nextError)) markBackendOffline(nextError);
      setError(nextError);
    } finally {
      setLoading(false);
    }
  };

  const handleMfaSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMfaLoading(true);
    setError('');
    try {
      const { preAuthToken } = useAppStore.getState();
      const response = await verifyMfa(mfaCode, preAuthToken || undefined);
      completeAuth(
        response.user,
        response.session,
        response.bootstrap,
        `Welcome back, ${response.user.name}.`,
      );
      setMfaPending(false);
      setPreAuthToken(null);
      const biz = response.bootstrap.businesses?.[0];
      const profileComplete = !!(biz?.category && biz.category !== 'General' && biz?.taxId && biz?.phone && biz?.address);
      router.push(profileComplete ? '/dashboard' : '/setup');
    } catch (caught) {
      const nextError = caught instanceof Error ? caught.message : 'MFA verification failed.';
      setError(nextError);
    } finally {
      setMfaLoading(false);
    }
  };

  const mfaPending = useAppStore((s) => s.mfaPending);

  if (mfaPending) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
      >
        <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">Two-Factor Auth</p>
        <h2 className="mt-2 text-2xl font-semibold">Enter verification code</h2>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">Open your authenticator app and enter the 6-digit code.</p>
        <form onSubmit={handleMfaSubmit} className="mt-6 space-y-4">
          <div>
            <input
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="000000"
              value={mfaCode}
              onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-page)] px-4 py-3 text-center text-2xl font-bold tracking-[0.5em] text-[var(--text-primary)] outline-none transition-colors focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/20"
              required
            />
          </div>
          {error && (
            <div className="rounded-xl border border-[var(--danger-bg)] bg-[var(--danger-bg)] p-3 text-sm text-[var(--danger-text)]">{error}</div>
          )}
          <Button type="submit" disabled={mfaLoading || mfaCode.length !== 6} className="w-full">
            {mfaLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Verify
          </Button>
        </form>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45 }}
    >
      <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">Welcome back</p>
      <h2 className="mt-2 text-3xl font-semibold">Log in to your workspace</h2>
      <p className="mt-3 text-sm leading-6 text-[var(--text-secondary)]">Use your workspace email and password to continue.</p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-4">
        <div>
          <label htmlFor="login-email" className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">Email</label>
          <input
            id="login-email"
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
          <label htmlFor="login-password" className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">Password</label>
          <div className="relative">
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-page)] px-4 py-3 pr-12 text-sm text-[var(--text-primary)] outline-none transition-colors focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/20"
              required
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
        </div>

        {error && (
          <div className="rounded-xl border border-[var(--danger-bg)] bg-[var(--danger-bg)] p-4 text-sm text-[var(--danger-text)]">{error}</div>
        )}

        <Button type="submit" disabled={loading} className="w-full">
          {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
          {loading ? 'Working...' : 'Log in'}
        </Button>
      </form>

      <div className="mt-6 text-center">
        <button
          type="button"
          onClick={onSwitchToReset}
          className="text-sm font-medium text-[var(--accent)] hover:underline"
        >
          Reset password
        </button>
      </div>

      <p className="mt-6 text-center text-sm text-[var(--text-secondary)]">
        New to RhinoKhata?{' '}
        <button
          type="button"
          onClick={onSwitchToRegister}
          className="font-semibold text-[var(--accent)] hover:underline"
        >
          Create an account
        </button>
      </p>
    </motion.div>
  );
}
