'use client';
import { type CSSProperties, type ReactNode, useState } from 'react';
import { useAppStore } from '@/lib/store';
import { Panel, PanelHeader } from './Primitives';
import { cn } from '@/lib/utils';

interface PageShellProps {
  title?: string;
  subtitle?: string;
  children: ReactNode;
  action?: ReactNode;
  loading?: boolean;
  empty?: { title: string; description: string; action?: ReactNode } | null;
  hideHeader?: boolean;
  className?: string;
  style?: CSSProperties;
  advanced?: ReactNode;
}

export function PageShell({
  title, subtitle, children, action, loading, empty, hideHeader, className, style, advanced,
}: PageShellProps) {
  const language = useAppStore((s) => s.settings.language);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const t = (key: string) => key; // simplified

  if (loading) {
    return (
      <div className="flex flex-col gap-6 animate-pulse" style={style}>
        <div className="h-8 w-48 bg-muted rounded" />
        <div className="h-64 bg-muted rounded-xl" />
      </div>
    );
  }

  if (empty) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-6 text-center px-4" style={style}>
        <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center">
          <svg className="w-8 h-8 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" /></svg>
        </div>
        <div>
          <h2 className="text-xl font-semibold mb-1">{empty.title}</h2>
          <p className="text-sm text-muted-foreground max-w-md">{empty.description}</p>
        </div>
        {empty.action && <div>{empty.action}</div>}
      </div>
    );
  }

  return (
    <div className={cn('flex flex-col gap-6', className)} style={style}>
      {!hideHeader && title && (
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
            {subtitle && <p className="text-sm text-muted-foreground mt-1">{subtitle}</p>}
          </div>
          {action && <div className="flex items-center gap-2 shrink-0">{action}</div>}
        </div>
      )}

      {children}

      {advanced && (
        <div className="border-t pt-4 mt-4">
          <button
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 mb-3"
          >
            <svg className={cn('w-3 h-3 transition-transform', showAdvanced && 'rotate-90')} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
            {showAdvanced ? 'Hide Advanced' : 'Show Advanced'}
          </button>
          {showAdvanced && <div>{advanced}</div>}
        </div>
      )}
    </div>
  );
}

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-20 px-4 text-center gap-4">
      {icon || (
        <div className="w-14 h-14 rounded-full bg-muted flex items-center justify-center">
          <svg className="w-7 h-7 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" /></svg>
        </div>
      )}
      <div>
        <h3 className="text-lg font-semibold">{title}</h3>
        <p className="text-sm text-muted-foreground mt-1 max-w-sm">{description}</p>
      </div>
      {action}
    </div>
  );
}

interface QuickActionsProps {
  items: { label: string; onClick: () => void; icon?: ReactNode }[];
}

export function QuickActions({ items }: QuickActionsProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
      {items.map((item) => (
        <button
          key={item.label}
          onClick={item.onClick}
          className="flex flex-col items-center gap-2 p-4 rounded-xl border bg-card hover:bg-accent/5 hover:border-accent/30 transition-all text-sm font-medium"
        >
          {item.icon && <span className="text-foreground/70">{item.icon}</span>}
          <span>{item.label}</span>
        </button>
      ))}
    </div>
  );
}
