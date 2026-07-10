'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAppStore } from '@/lib/store';
import { getSessionFromCookie } from '@/lib/api';

export default function AuthCompletePage() {
  const router = useRouter();
  const { completeAuth } = useAppStore();
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const response = await getSessionFromCookie();
        if (cancelled) return;

        const biz = response.bootstrap.businesses?.[0];
        const profileComplete = !!(biz?.category && biz.category !== 'General' && biz?.taxId && biz?.phone && biz?.address);

        completeAuth(
          response.user,
          response.session,
          response.bootstrap,
          'Signed in with Google.',
        );

        router.push(profileComplete ? '/dashboard' : '/setup');
      } catch (err) {
        if (cancelled) return;
        setError(
          err instanceof Error ? err.message : 'Failed to complete sign-in.',
        );
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [completeAuth, router]);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--surface-page)]">
        <div className="max-w-sm w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-8 text-center shadow-[var(--shadow-soft)]">
          <p className="text-sm text-[var(--danger-text)]">{error}</p>
          <button
            onClick={() => router.push('/login')}
            className="mt-4 text-sm font-semibold text-[var(--accent)] hover:underline"
          >
            Back to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--surface-page)]">
      <div className="max-w-sm w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-8 text-center shadow-[var(--shadow-soft)]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[var(--accent)] mx-auto" />
        <p className="mt-4 text-sm text-[var(--text-secondary)]">Completing sign-in…</p>
      </div>
    </div>
  );
}
