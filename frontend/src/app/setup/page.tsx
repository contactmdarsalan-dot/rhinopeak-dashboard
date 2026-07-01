'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAppStore } from '@/lib/store';
import { BusinessSetupPage } from '@/components/onboarding/BusinessSetupPage';

export default function SetupPage() {
  const { isAuthenticated, businesses } = useAppStore();
  const router = useRouter();
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    if (!isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, hydrated, router]);

  if (!hydrated || !isAuthenticated) return null;

  const biz = businesses?.[0];
  const profileComplete = biz?.category
    && biz.category !== 'General'
    && biz?.taxId
    && biz?.phone
    && biz?.address;

  if (profileComplete) {
    router.push('/dashboard');
    return null;
  }

  return <BusinessSetupPage />;
}