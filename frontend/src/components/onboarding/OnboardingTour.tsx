'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Sparkles } from 'lucide-react';
import { sp, br, fs } from '@/lib/layout';
import { translate } from '@/lib/i18n';
import { useAppStore } from '@/lib/store';

const ONBOARDING_KEY = 'rhinopeak_onboarding_done';

function isOnboardingDone(): boolean {
  if (typeof window === 'undefined') return true;
  return localStorage.getItem(ONBOARDING_KEY) === 'true';
}

function markOnboardingDone() {
  localStorage.setItem(ONBOARDING_KEY, 'true');
}

function shouldAutoTrigger(sales: unknown[], inventory: unknown[], parties: unknown[]): boolean {
  return sales.length === 0 && inventory.length === 0 && parties.length === 0;
}

export function OnboardingTour() {
  const { sales, inventory, parties, settings, isAuthenticated } = useAppStore();
  const pathname = usePathname();
  const [active, setActive] = useState(false);
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const foundRef = useRef(false);
  const intervalRef = useRef<number | undefined>(undefined);
  const skipAction = () => { markOnboardingDone(); setActive(false); };

  const t = (key: Parameters<typeof translate>[1]) => translate(settings.language, key);

  // Check if onboarding should trigger
  useEffect(() => {
    if (!isAuthenticated) return;
    if (isOnboardingDone()) return;
    if (!shouldAutoTrigger(sales, inventory, parties)) {
      markOnboardingDone();
      return;
    }
    if (pathname === '/login' || pathname === '/guide' || pathname === '/settings') return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setActive(true);
  }, [isAuthenticated, pathname, sales, inventory, parties]);

  // Detect mobile
  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  // Track the target element (sidebar link to /guide)
  useEffect(() => {
    if (!active) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setTargetRect(null);
      foundRef.current = false;
      return;
    }

    const updatePosition = () => {
      const el = document.querySelector<HTMLAnchorElement>('a[href="/guide"]');
      if (el) {
        setTargetRect(el.getBoundingClientRect());
        foundRef.current = true;
        if (intervalRef.current) clearInterval(intervalRef.current);
      }
    };

    const id = window.setTimeout(updatePosition, 400);
    const handleResize = () => updatePosition();
    window.addEventListener('resize', handleResize);

    if (!foundRef.current) {
      intervalRef.current = window.setInterval(updatePosition, 500);
    }

    return () => {
      clearTimeout(id);
      window.removeEventListener('resize', handleResize);
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [active]);

  // Detect navigation to /guide to mark onboarding complete
  useEffect(() => {
    if (active && pathname === '/guide') {
      markOnboardingDone();
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setActive(false);
    }
  }, [active, pathname]);

  if (!active) return null;

  // ─── Shared skip button styling ─────────────────────────────────────────────
  const skipBtnStyle = {
    background: 'transparent',
    border: '1px solid var(--border)',
    borderRadius: br.md,
    padding: `${sp.sm}px ${sp.lg}px`,
    color: 'var(--text-muted)',
    fontSize: fs.md,
    cursor: 'pointer',
    transition: 'all 0.2s ease',
  };

  // ─── Mobile: centered modal ─────────────────────────────────────────────────
  const mobileContent = isMobile && (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 999,
        background: 'rgba(0, 0, 0, 0.55)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: sp['3xl'],
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 360,
          background: 'var(--bg-glass)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          border: '1px solid var(--border)',
          borderRadius: br['2xl'],
          boxShadow: 'var(--shadow-popover)',
          padding: sp['3xl'],
          display: 'flex',
          flexDirection: 'column',
          gap: sp.lg,
          animation: 'onboardingFadeIn 0.35s ease',
        }}
      >
        <div style={{
          width: 48, height: 48, borderRadius: br['2xl'],
          background: 'linear-gradient(135deg, var(--accent), oklch(0.55 0.12 175))',
          display: 'grid', placeItems: 'center',
          alignSelf: 'center',
        }}>
          <Sparkles size={24} color="var(--accent-contrast)" />
        </div>
        <p style={{ color: 'var(--text-primary)', fontWeight: 800, fontSize: fs['2xl'], textAlign: 'center' }}>
          {t('guide.badge')}
        </p>
        <p style={{ color: 'var(--text-secondary)', fontSize: fs.lg, lineHeight: 1.6, textAlign: 'center' }}>
          Tap <strong style={{ color: 'var(--accent)' }}>More</strong> at the bottom, then tap <strong style={{ color: 'var(--accent)' }}>Getting Started</strong> to begin the interactive tour.
        </p>
        <button
          onClick={skipAction}
          style={skipBtnStyle}
          onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--bg-card-hover)'; e.currentTarget.style.color = 'var(--text-secondary)'; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--text-muted)'; }}
        >
          Skip tour
        </button>
      </div>
    </div>
  );

  // ─── Desktop: spotlight overlay + tooltip ──────────────────────────────────
  const desktopContent = !isMobile && targetRect && (() => {
    const tooltipWidth = 320;
    const gap = 12;
    const tooltipLeft = targetRect.right + gap;
    const tooltipTop = Math.max(16, targetRect.top - 10);
    const adjusted = tooltipLeft + tooltipWidth > window.innerWidth - 16
      ? targetRect.left - tooltipWidth - gap
      : tooltipLeft;
    const finalLeft = adjusted < 16 ? 16 : adjusted;

    return (
      <>
        <div style={{ position: 'fixed', inset: 0, zIndex: 999, pointerEvents: 'auto' }}>
          <div
            style={{
              position: 'absolute',
              left: targetRect.left - 4,
              top: targetRect.top - 4,
              width: targetRect.width + 8,
              height: targetRect.height + 8,
              borderRadius: br.xl,
              boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.55)',
              pointerEvents: 'none',
              animation: 'onboardingPulse 2s ease-in-out infinite',
              zIndex: 1000,
            }}
          />
        </div>

        <div
          style={{
            position: 'fixed',
            left: finalLeft,
            top: tooltipTop,
            width: tooltipWidth,
            zIndex: 1001,
            background: 'var(--bg-glass)',
            backdropFilter: 'blur(16px)',
            WebkitBackdropFilter: 'blur(16px)',
            border: '1px solid var(--border)',
            borderRadius: br['2xl'],
            boxShadow: 'var(--shadow-popover), 0 0 30px oklch(0.48 0.15 170 / 0.15)',
            padding: sp['2xl'],
            display: 'flex',
            flexDirection: 'column',
            gap: sp.lg,
            animation: 'onboardingFadeIn 0.35s ease',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: sp.md }}>
            <div style={{
              width: 36, height: 36, borderRadius: br.lg,
              background: 'linear-gradient(135deg, var(--accent), oklch(0.55 0.12 175))',
              display: 'grid', placeItems: 'center',
            }}>
              <Sparkles size={18} color="var(--accent-contrast)" />
            </div>
            <div>
              <p style={{ color: 'var(--text-primary)', fontWeight: 800, fontSize: fs.xl }}>
                {t('guide.badge')}
              </p>
              <p style={{ color: 'var(--text-muted)', fontSize: fs.sm, marginTop: 2 }}>
                {t('guide.hero').slice(0, 60)}...
              </p>
            </div>
          </div>

          <p style={{ color: 'var(--text-secondary)', fontSize: fs.lg, lineHeight: 1.6 }}>
            Welcome! Click <strong style={{ color: 'var(--accent)' }}>Getting Started</strong> in the sidebar to begin the interactive tour and learn how to use every feature of your business dashboard.
          </p>

          <div style={{ display: 'flex', gap: sp.md, alignItems: 'center' }}>
            <button
              onClick={skipAction}
              style={skipBtnStyle}
              onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--bg-card-hover)'; e.currentTarget.style.color = 'var(--text-secondary)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--text-muted)'; }}
            >
              Skip tour
            </button>
            <p style={{ color: 'var(--text-muted)', fontSize: fs.sm, marginLeft: 'auto' }}>
              Click &quot;Getting Started&quot; above
            </p>
          </div>
        </div>
      </>
    );
  })();

  return (
    <>
      {/* Animation keyframes — always injected for both mobile and desktop */}
      <style>{`@keyframes onboardingPulse{0%,100%{box-shadow:0 0 0 9999px rgba(0,0,0,0.55),0 0 0 3px var(--accent)}50%{box-shadow:0 0 0 9999px rgba(0,0,0,0.55),0 0 0 5px var(--accent),0 0 20px var(--accent-glow)}}@keyframes onboardingFadeIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}`}</style>
      {mobileContent}
      {desktopContent}
    </>
  );
}
