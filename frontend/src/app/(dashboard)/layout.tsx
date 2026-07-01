'use client';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { Sidebar } from '@/components/layout/Sidebar';

import { Topbar } from '@/components/layout/Topbar';
import { MobileBottomNav } from '@/components/layout/MobileBottomNav';
import { OnboardingTour } from '@/components/onboarding/OnboardingTour';
import { sp, br } from '@/lib/layout';
import { uiText } from '@/lib/i18n';
import { useAppStore } from '@/lib/store';
import { useAuthSession } from '@/lib/hooks/useAuthSession';
import { AnimatePresence, motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { NoticeBanner } from '@/components/ui/Notification';
import { CommandPalette } from '@/components/layout/CommandPalette';
import { QuickPreview } from '@/components/layout/QuickPreview';

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const { isAuthenticated, session } = useAuthSession();

  const lastNotice = useAppStore((s) => s.lastNotice);
  const backendStatus = useAppStore((s) => s.backendStatus);
  const settings = useAppStore((s) => s.settings);
  const clearNotice = useAppStore((s) => s.clearNotice);
  const hydrateFromBackend = useAppStore((s) => s.hydrateFromBackend);
  const logout = useAppStore((s) => s.logout);
  const markBackendOffline = useAppStore((s) => s.markBackendOffline);
  const markBackendOnline = useAppStore((s) => s.markBackendOnline);

  const router = useRouter();
  const pathname = usePathname();
  const [hydrated, setHydrated] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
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
    const profileComplete = !!(biz?.category && biz.category !== 'General' && biz?.taxId && biz?.phone && biz?.address);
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
          const profileComplete = !!(biz?.category && biz.category !== 'General' && biz?.taxId && biz?.phone && biz?.address);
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

  if (!hydrated || !isAuthenticated) return null;

  return (
      <div className="app-shell" style={{ display: 'flex', minHeight: '100vh', background: 'var(--bg-primary)' }}>
        <Sidebar />
        <div className="app-content-shell" style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, overflow: 'hidden' }}>
          <Topbar />
          <NoticeBanner />
          {lastNotice && (
            <motion.div 
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="app-notice"
              style={{ margin: `${sp.lg}px ${sp['2xl']}px 0`, padding: '10px 14px', borderRadius: br.lg, border: '1px solid var(--border)', background: 'var(--bg-card)', color: 'var(--text-secondary)', display: 'flex', justifyContent: 'space-between', gap: sp.xl, fontSize: 13 }}
            >
              <span>{uiText(settings.language, lastNotice)}</span>
              <Button variant="ghost" size="sm" onClick={clearNotice}>{uiText(settings.language, 'Dismiss')}</Button>
            </motion.div>
          )}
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
    </div>
  );
}
