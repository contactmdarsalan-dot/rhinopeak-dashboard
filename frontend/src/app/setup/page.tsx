'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAppStore } from '@/lib/store';
import { BusinessSetupPage } from '@/components/onboarding/BusinessSetupPage';

export default function SetupPage() {
  const { isAuthenticated, businesses } = useAppStore();
  const router = useRouter();

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, router]);

  if (!isAuthenticated) return null;

  const profileComplete = businesses?.[0]?.category
    && businesses[0].category !== 'General';

  if (profileComplete) {
    router.push('/dashboard');
    return null;
  }

  return <BusinessSetupPage />;
}