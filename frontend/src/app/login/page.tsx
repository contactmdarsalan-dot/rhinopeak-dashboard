'use client';
import { AuthPage } from '@/components/pages/AuthPage';
import { useAppStore } from '@/lib/store';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

export default function LoginPage() {
  const { isAuthenticated } = useAppStore();
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => { setReady(true); }, []);

  useEffect(() => {
    if (ready && isAuthenticated) {
      router.push('/dashboard');
    }
  }, [ready, isAuthenticated, router]);

  if (!ready) return <div className="min-h-screen" />;
  if (isAuthenticated) return <div className="min-h-screen" />;
  return <AuthPage />;
}
