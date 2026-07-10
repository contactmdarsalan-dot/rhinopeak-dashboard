'use client';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { Sidebar } from '@/components/layout/Sidebar';

import { Topbar } from '@/components/layout/Topbar';
import { MobileBottomNav } from '@/components/layout/MobileBottomNav';
import { OnboardingTour } from '@/components/onboarding/OnboardingTour';
import { sp } from '@/lib/layout';
import { useAppStore } from '@/lib/store';
import { useAuthSession } from '@/lib/hooks/useAuthSession';
import { AnimatePresence, motion } from 'framer-motion';
import { NoticeBanner } from '@/components/ui/Notification';
import { CommandPalette } from '@/components/layout/CommandPalette';
import { QuickPreview } from '@/components/layout/QuickPreview';
import { AIChatWidget } from '@/components/layout/AIChatWidget';
import { useSSE } from '@/lib/hooks/useSSE';
import { useRegisterWidgets } from '@/components/dashboard/widgets/WidgetRegistration';

export default function DashboardLayout({ children }: { children: ReactNode }) {
  useRegisterWidgets();
  const { isAuthenticated, session } = useAuthSession();

  const backendStatus = useAppStore((s) => s.backendStatus);
  const hydrateFromBackend = useAppStore((s) => s.hydrateFromBackend);
  const logout = useAppStore((s) => s.logout);
  const markBackendOffline = useAppStore((s) => s.markBackendOffline);
  const markBackendOnline = useAppStore((s) => s.markBackendOnline);

  const router = useRouter();
  const pathname = usePathname();
  const [hydrated, setHydrated] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);

  useEffect(() => {
     
    setHydrated(true);
  }, []);

  const businesses = useAppStore((s) => s.businesses);

  useEffect(() => {
    if (!hydrated) return;
    if (!isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, router, hydrated]);

  useEffect(() => {
    if (!hydrated || !isAuthenticated || pathname === '/setup') return;
    const biz = businesses?.[0];
    const profileComplete = !!(biz?.category && biz.category !== 'General' && biz.category !== '' && biz?.taxId);
    if (!profileComplete) {
      router.push('/setup');
    }
  }, [hydrated, isAuthenticated, businesses, router, pathname]);

  const doBootstrap = useCallback((token: string) => {
    import('@/lib/api').then(({ getBootstrap }) => {
      getBootstrap(token)
        .then((response) => {
          hydrateFromBackend(response);
          markBackendOnline();
          const biz = response.businesses?.[0];
          const profileComplete = !!(biz?.category && biz.category !== 'General' && biz.category !== '' && biz?.taxId);
          if (!profileComplete) {
            router.push('/setup');
          }
        })
        .catch((error: Error) => {
          const message = error.message || 'Backend API is not reachable.';
          if (/token|session/i.test(message)) {
            logout();
            router.push('/login');
            return;
          }
          markBackendOffline(message);
        });
    });
  }, [hydrateFromBackend, logout, markBackendOffline, markBackendOnline, router]);

  useEffect(() => {
    if (!isAuthenticated || !session?.accessToken) return;
    if (backendStatus === 'idle') {
      doBootstrap(session.accessToken);
    } else if (backendStatus === 'online') {
      // Quick health check on page refresh — if it fails, mark offline
      // so the periodic retry can recover.
      import('@/lib/api').then(({ getBackendHealth }) => {
        getBackendHealth().catch(() => {
          markBackendOffline('Backend API is not reachable.');
        });
      });
    }
  }, [backendStatus, doBootstrap, isAuthenticated, markBackendOffline, session?.accessToken]);

  // Periodic health check — retry if offline so badge recovers when backend comes back
  useEffect(() => {
    if (!isAuthenticated || !session?.accessToken) return;
    if (backendStatus !== 'offline') return;
    const interval = setInterval(() => {
      import('@/lib/api').then(({ getBackendHealth }) => {
        getBackendHealth()
          .then(() => {
            markBackendOnline();
            doBootstrap(session.accessToken);
          })
          .catch(() => undefined);
      });
    }, 30_000);
    return () => clearInterval(interval);
  }, [backendStatus, doBootstrap, isAuthenticated, markBackendOnline, session?.accessToken]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); setCommandPaletteOpen(p => !p); }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  useSSE();

  if (!hydrated || !isAuthenticated) return null;

  return (
      <div className="app-shell" style={{ display: 'flex', minHeight: '100vh', background: 'var(--bg-primary)' }}>
        <Sidebar />
        <div className="app-content-shell" style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, overflow: 'hidden' }}>
          <Topbar />
          <NoticeBanner />
        <main className="app-main" style={{ flex: 1, padding: sp['2xl'], overflowY: 'auto', position: 'relative' }}>
          <AnimatePresence mode="wait">
            <motion.div
              key={pathname}
              className="app-page"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
      <MobileBottomNav />
      <OnboardingTour />
      <CommandPalette isOpen={commandPaletteOpen} onClose={() => setCommandPaletteOpen(false)} />
      <QuickPreview />
      <AIChatWidget />
    </div>
  );
}
