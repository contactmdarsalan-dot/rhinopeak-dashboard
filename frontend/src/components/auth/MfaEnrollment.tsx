'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { setupMfa, verifyMfa, disableMfa } from '@/lib/api';
import { useAppStore } from '@/lib/store';
import { Loader2, Shield, ShieldOff, Key, Copy, CheckCircle2 } from 'lucide-react';

export function MfaEnrollment() {
  const { currentUser } = useAppStore();
  const [step, setStep] = useState<'idle' | 'setup' | 'verify' | 'done'>('idle');
  const [password, setPassword] = useState('');
  const [secret, setSecret] = useState('');
  const [otpauthUrl, setOtpauthUrl] = useState('');
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [verifyCode, setVerifyCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const response = await setupMfa(password);
      setSecret(response.secret);
      setOtpauthUrl(response.otpauth_url);
      setBackupCodes(response.backup_codes);
      setStep('setup');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Setup failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await verifyMfa(verifyCode);
      setStep('done');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Verification failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleDisable = async () => {
    if (!confirm('Disable two-factor authentication? You will lose this security layer.')) return;
    setLoading(true);
    setError('');
    try {
      await disableMfa(password);
      setStep('idle');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Failed to disable MFA.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyCodes = () => {
    navigator.clipboard.writeText(backupCodes.join('\n'));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (step === 'done') {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-3 rounded-xl border border-green-200 bg-green-50 p-4 dark:border-green-800 dark:bg-green-950">
          <CheckCircle2 className="h-6 w-6 flex-shrink-0 text-green-600 dark:text-green-400" />
          <div>
            <p className="font-medium text-green-800 dark:text-green-300">Two-factor authentication enabled</p>
            <p className="text-sm text-green-600 dark:text-green-400">Your account is now protected with TOTP.</p>
          </div>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-4">
          <h4 className="mb-2 text-sm font-medium flex items-center gap-2">
            <Key size={16} /> Backup codes
          </h4>
          <p className="mb-3 text-xs text-[var(--text-secondary)]">Store these in a safe place. Each code can be used once if you lose access to your authenticator app.</p>
          <pre className="mb-3 rounded-lg bg-[var(--surface-page)] p-3 text-xs font-mono">{backupCodes.map((c) => `${c}\n`)}</pre>
          <Button variant="outline" size="sm" onClick={handleCopyCodes}>
            <Copy size={14} className="mr-1" />
            {copied ? 'Copied!' : 'Copy codes'}
          </Button>
        </div>
      </div>
    );
  }

  if (step === 'setup') {
    return (
      <div className="space-y-4">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-4">
          <h4 className="mb-2 text-sm font-medium">1. Scan QR code</h4>
          <p className="mb-3 text-xs text-[var(--text-secondary)]">Open your authenticator app and scan this QR code, or enter the secret manually.</p>
          <div className="flex justify-center mb-3">
            <img
              src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(otpauthUrl)}`}
              alt="MFA QR Code"
              className="rounded-xl border border-[var(--border-subtle)]"
              width={200}
              height={200}
            />
          </div>
          <div className="rounded-lg bg-[var(--surface-page)] p-2 text-center">
            <span className="text-xs font-mono text-[var(--text-muted)]">Secret: {secret}</span>
          </div>
        </div>
        <form onSubmit={handleVerify} className="space-y-3">
          <h4 className="text-sm font-medium">2. Verify setup</h4>
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            placeholder="Enter 6-digit code"
            value={verifyCode}
            onChange={(e) => setVerifyCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-page)] px-4 py-3 text-center text-lg font-bold tracking-[0.3em] text-[var(--text-primary)] outline-none transition-colors focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/20"
            required
          />
          {error && (
            <div className="rounded-xl border border-[var(--danger-bg)] bg-[var(--danger-bg)] p-3 text-sm text-[var(--danger-text)]">{error}</div>
          )}
          <Button type="submit" disabled={loading || verifyCode.length !== 6} className="w-full">
            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Verify & Enable
          </Button>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3 rounded-xl border border-[var(--border-subtle)] p-4">
        <Shield className="mt-0.5 h-5 w-5 flex-shrink-0 text-[var(--accent)]" />
        <div>
          <p className="font-medium">Two-factor authentication</p>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">Add an extra layer of security by requiring a one-time code from your authenticator app when logging in.</p>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-[var(--danger-bg)] bg-[var(--danger-bg)] p-3 text-sm text-[var(--danger-text)]">{error}</div>
      )}

      <form onSubmit={handleSetup} className="space-y-3">
        <div>
          <label htmlFor="mfa-password" className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">Confirm your password</label>
          <input
            id="mfa-password"
            type="password"
            autoComplete="current-password"
            placeholder="Enter current password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-page)] px-4 py-3 text-sm text-[var(--text-primary)] outline-none transition-colors focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/20"
            required
          />
        </div>
        <Button type="submit" disabled={loading || !password} className="w-full">
          {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
          Set up two-factor authentication
        </Button>
      </form>
    </div>
  );
}
