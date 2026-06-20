'use client';
import { useEffect, type ReactNode } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { Sidebar } from '@/components/layout/Sidebar';
import { Topbar } from '@/components/layout/Topbar';
import { MobileBottomNav } from '@/components/layout/MobileBottomNav';
import { OnboardingTour } from '@/components/onboarding/OnboardingTour';
import { sp, br } from '@/lib/layout';
import { uiText } from '@/lib/i18n';
import { useAppStore } from '@/lib/store';
import { AnimatePresence, motion } from 'framer-motion';
import { NoticeBanner } from '@/components/ui/Notification';

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const isAuthenticated = useAppStore((s) => s.isAuthenticated);
  const session = useAppStore((s) => s.session);
  const lastNotice = useAppStore((s) => s.lastNotice);
  const backendStatus = useAppStore((s) => s.backendStatus);
  const settings = useAppStore((s) => s.settings);
  const clearNotice = useAppStore((s) => s.clearNotice);
  const hydrateFromBackend = useAppStore((s) => s.hydrateFromBackend);
  const logout = useAppStore((s) => s.logout);
  const markBackendOffline = useAppStore((s) => s.markBackendOffline);
  
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, router]);

  useEffect(() => {
    if (!isAuthenticated || backendStatus !== 'idle' || !session?.accessToken) return;
    import('@/lib/api').then(({ getBootstrap }) => {
      getBootstrap(session.accessToken)
        .then(hydrateFromBackend)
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
  }, [backendStatus, hydrateFromBackend, isAuthenticated, logout, markBackendOffline, router, session?.accessToken]);

  if (!isAuthenticated) return null;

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
              <button onClick={clearNotice} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontWeight: 700 }}>{uiText(settings.language, 'Dismiss')}</button>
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
    </div>
  );
}
