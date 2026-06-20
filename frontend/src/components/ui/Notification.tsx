import { useEffect, useState } from 'react';
import { X, AlertCircle, CheckCircle, Info, AlertTriangle } from 'lucide-react';
import { useAppStore } from '@/lib/store';

const noticeStyles: Record<string, { icon: typeof AlertCircle; bg: string; border: string; color: string }> = {
  success: { icon: CheckCircle, bg: 'color-mix(in srgb, var(--success) 8%, transparent)', border: 'color-mix(in srgb, var(--success) 25%, transparent)', color: 'var(--success)' },
  error: { icon: AlertCircle, bg: 'color-mix(in srgb, var(--danger) 8%, transparent)', border: 'color-mix(in srgb, var(--danger) 25%, transparent)', color: 'var(--danger)' },
  warning: { icon: AlertTriangle, bg: 'color-mix(in srgb, var(--warning) 8%, transparent)', border: 'color-mix(in srgb, var(--warning) 25%, transparent)', color: 'var(--warning)' },
  info: { icon: Info, bg: 'color-mix(in srgb, var(--info) 8%, transparent)', border: 'color-mix(in srgb, var(--info) 25%, transparent)', color: 'var(--info)' },
};

export function NoticeBanner() {
  const lastNotice = useAppStore((s) => s.lastNotice);
  const clearNotice = useAppStore((s) => s.clearNotice);
  const [dismissed, setDismissed] = useState(false);
  const visible = Boolean(lastNotice) && !dismissed;

  useEffect(() => {
    if (lastNotice && !dismissed) {
      const timer = setTimeout(() => {
        setDismissed(true);
        setTimeout(() => clearNotice(), 300);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [lastNotice, dismissed, clearNotice]);

  if (!lastNotice || !visible) return null;

  const isError = lastNotice.toLowerCase().includes('error') || lastNotice.toLowerCase().includes('failed');
  const isSuccess = lastNotice.toLowerCase().includes('success') || lastNotice.toLowerCase().includes('recorded') || lastNotice.toLowerCase().includes('added');
  const tone = isError ? 'error' : isSuccess ? 'success' : 'info';
  const cfg = noticeStyles[tone];
  const Icon = cfg.icon;

  return (
    <div
      role="alert"
      style={{
        position: 'fixed',
        top: 16,
        right: 16,
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: '12px 16px',
        background: cfg.bg,
        border: `1px solid ${cfg.border}`,
        borderRadius: 12,
        boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
        maxWidth: 420,
        fontSize: 13,
        color: cfg.color,
        fontWeight: 500,
        animation: 'slideInRight 0.25s ease-out',
        transition: 'opacity 0.3s ease, transform 0.3s ease',
      }}
    >
      <style>{`
        @keyframes slideInRight {
          from { opacity: 0; transform: translateX(20px); }
          to { opacity: 1; transform: translateX(0); }
        }
      `}</style>
      <Icon size={18} style={{ flexShrink: 0 }} />
      <span style={{ flex: 1, lineHeight: 1.4 }}>{lastNotice}</span>
      <button
        onClick={() => { setDismissed(true); setTimeout(() => clearNotice(), 300); }}
        style={{
          background: 'none',
          border: 'none',
          cursor: 'pointer',
          color: cfg.color,
          padding: 2,
          opacity: 0.6,
          display: 'flex',
        }}
        aria-label="Dismiss"
      >
        <X size={16} />
      </button>
    </div>
  );
}
