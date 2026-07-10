'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { requestPasswordReset, resetPassword } from '@/lib/api';
import { Loader2, Eye, EyeOff, CheckCircle2 } from 'lucide-react';

interface PasswordResetFormProps {
  onBackToLogin: () => void;
}

export function PasswordResetForm({ onBackToLogin }: PasswordResetFormProps) {
  const [step, setStep] = useState<'request' | 'confirm'>('request');
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const response = await requestPasswordReset(email);
      setSuccess(response.message || 'If the email exists, a reset code has been issued.');
      setStep('confirm');
    } catch (caught) {
      const nextError = caught instanceof Error ? caught.message : 'Request failed.';
      setError(nextError);
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const response = await resetPassword(email, token, newPassword);
      setSuccess('Password updated. You can log in now.');
      setTimeout(() => onBackToLogin(), 2000);
    } catch (caught) {
      const nextError = caught instanceof Error ? caught.message : 'Reset failed.';
      setError(nextError);
    } finally {
      setLoading(false);
    }
  };

  if (success && step === 'confirm') {
    return (
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="text-center"
      >
        <CheckCircle2 className="mx-auto h-12 w-12 text-green-500" />
        <h2 className="mt-4 text-xl font-semibold">Password Updated</h2>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">Redirecting to login...</p>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45 }}
    >
      <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">Secure reset</p>
      <h2 className="mt-2 text-3xl font-semibold">
        {step === 'request' ? 'Reset your workspace password' : 'Choose a new password'}
      </h2>
      <p className="mt-3 text-sm leading-6 text-[var(--text-secondary)]">
        {step === 'request'
          ? 'Request a reset code, then choose a new password.'
          : 'Enter the reset code sent to your email and choose a new password.'}
      </p>

      {step === 'request' ? (
        <form onSubmit={handleRequest} className="mt-8 space-y-4">
          <div>
            <label htmlFor="reset-email" className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">Email</label>
            <input
              id="reset-email"
              type="email"
              autoComplete="email"
              placeholder="owner@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-page)] px-4 py-3 text-sm text-[var(--text-primary)] outline-none transition-colors focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/20"
              required
            />
          </div>
          {error && (
            <div className="rounded-xl border border-[var(--danger-bg)] bg-[var(--danger-bg)] p-4 text-sm text-[var(--danger-text)]">{error}</div>
          )}
          {success && (
            <div className="rounded-xl border border-[var(--success-bg)] bg-[var(--success-bg)] p-4 text-sm text-[var(--success-text)]">{success}</div>
          )}
          <Button type="submit" disabled={loading} className="w-full">
            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            {loading ? 'Sending...' : 'Send code'}
          </Button>
        </form>
      ) : (
        <form onSubmit={handleConfirm} className="mt-8 space-y-4">
          <div>
            <label htmlFor="reset-token" className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">Reset code</label>
            <input
              id="reset-token"
              type="text"
              autoComplete="off"
              placeholder="Paste reset code"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-page)] px-4 py-3 text-sm text-[var(--text-primary)] outline-none transition-colors focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/20"
              required
            />
          </div>
          <div>
            <label htmlFor="reset-new-password" className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">New password</label>
            <div className="relative">
              <input
                id="reset-new-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="New secure password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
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
          </div>
          {error && (
            <div className="rounded-xl border border-[var(--danger-bg)] bg-[var(--danger-bg)] p-4 text-sm text-[var(--danger-text)]">{error}</div>
          )}
          {success && (
            <div className="rounded-xl border border-[var(--success-bg)] bg-[var(--success-bg)] p-4 text-sm text-[var(--success-text)]">{success}</div>
          )}
          <Button type="submit" disabled={loading} className="w-full">
            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            {loading ? 'Resetting...' : 'Reset password'}
          </Button>
        </form>
      )}

      <div className="mt-6 text-center">
        <button
          type="button"
          onClick={onBackToLogin}
          className="text-sm font-medium text-[var(--accent)] hover:underline"
        >
          Back to login
        </button>
      </div>
    </motion.div>
  );
}
