'use client';
import { Children, isValidElement, cloneElement, type CSSProperties, type ReactElement, type ReactNode } from 'react';
import { AlertTriangle, Lock } from 'lucide-react';
import { uiText } from '@/lib/i18n';
import { useAppStore } from '@/lib/store';
import { cn } from '@/lib/utils';

// ── shadcn aliases ──────────────────────────────────────────────────────────
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button as ShadcnButton } from '@/components/ui/button';
import { Badge as ShadcnBadge } from '@/components/ui/badge';
import {
  Dialog as ShadcnDialog,
  DialogContent,
  DialogHeader as ShadcnDialogHeader,
  DialogTitle as ShadcnDialogTitle,
  DialogDescription as ShadcnDialogDescription,
} from '@/components/ui/dialog';

// ── i18n helper ─────────────────────────────────────────────────────────────
function translateNode(language: Parameters<typeof uiText>[0], node: ReactNode): ReactNode {
  return Children.map(node, (child) => {
    if (typeof child === 'string') {
      const trimmed = child.trim();
      return trimmed ? child.replace(trimmed, uiText(language, trimmed)) : child;
    }
    if (Array.isArray(child)) return translateNode(language, child);
    if (isValidElement<{ children?: ReactNode }>(child) && child.props.children) {
      return cloneElement(child as ReactElement<{ children?: ReactNode }>, {
        children: translateNode(language, child.props.children),
      });
    }
    return child;
  });
}

// ── Panel ───────────────────────────────────────────────────────────────────
export function Panel({
  children,
  style,
  className,
  header,
}: {
  children: ReactNode;
  style?: CSSProperties;
  className?: string;
  header?: string;
}) {
  return (
    <Card className={cn('shadow-[var(--shadow-soft)]', className)} style={style}>
      {header && <PanelHeader title={header} />}
      <CardContent className="p-0! last:pb-0!">{children}</CardContent>
    </Card>
  );
}

// ── PanelHeader ─────────────────────────────────────────────────────────────
export function PanelHeader({
  title,
  subtitle,
  action,
  icon,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  const language = useAppStore((state) => state.settings.language);
  return (
    <CardHeader className="flex-row items-center justify-between gap-3 border-b px-5 py-4">
      <div className="min-w-0 flex-1">
        <CardTitle className="text-sm font-semibold leading-none text-foreground">
          {uiText(language, title)}
        </CardTitle>
        {subtitle && (
          <CardDescription className="mt-1 text-xs leading-snug">
            {uiText(language, subtitle)}
          </CardDescription>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </CardHeader>
  );
}

// ── Button ──────────────────────────────────────────────────────────────────
const variantMap: Record<string, 'default' | 'outline' | 'destructive' | 'ghost'> = {
  primary: 'default',
  secondary: 'outline',
  danger: 'destructive',
  ghost: 'ghost',
};

const sizeMap: Record<string, 'default' | 'sm' | 'lg'> = {
  default: 'default',
  sm: 'sm',
  lg: 'lg',
};

export function Button({
  children,
  onClick,
  variant = 'primary',
  size = 'default',
  type = 'button',
  disabled,
  title,
  style,
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'default' | 'sm' | 'lg';
  type?: 'button' | 'submit';
  disabled?: boolean;
  title?: string;
  style?: CSSProperties;
}) {
  const language = useAppStore((state) => state.settings.language);
  return (
    <ShadcnButton
      type={type}
      variant={variantMap[variant] ?? 'default'}
      size={sizeMap[size] ?? 'default'}
      onClick={onClick}
      disabled={disabled}
      title={title}
      style={style}
    >
      {translateNode(language, children)}
    </ShadcnButton>
  );
}

// ── Field ───────────────────────────────────────────────────────────────────
export function Field({
  label,
  hint,
  children,
  required,
  error,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
  required?: boolean;
  error?: string;
}) {
  const language = useAppStore((state) => state.settings.language);
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
        {uiText(language, label)}
        {required && <span className="ml-0.5 text-destructive">*</span>}
      </span>
      {children}
      {error && <span className="text-[11px] text-destructive">{error}</span>}
      {hint && !error && <span className="text-[11px] text-muted-foreground">{uiText(language, hint)}</span>}
    </label>
  );
}

// controlStyle (kept for backward compat — new code should use Tailwind)
export const controlStyle: CSSProperties = {
  width: '100%',
  background: 'var(--bg-card)',
  borderWidth: '1px',
  borderStyle: 'solid',
  borderColor: 'var(--border-subtle)',
  borderRadius: 12,
  color: 'var(--text-primary)',
  minHeight: 40,
  padding: '8px 12px',
  outline: 'none',
  fontSize: 13,
  transition: 'border-color 0.2s ease, box-shadow 0.2s ease',
};

// ── Badge ───────────────────────────────────────────────────────────────────
const toneMap: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  neutral: 'outline',
  success: 'default',
  warning: 'secondary',
  danger: 'destructive',
  info: 'secondary',
  accent: 'default',
};

const toneClass: Record<string, string> = {
  success: 'border-success/20! bg-success/10! text-success!',
  warning: 'border-warning/20! bg-warning/10! text-warning!',
  danger: '', // handled by 'destructive' variant
  info: 'border-info/20! bg-info/10! text-info!',
  accent: 'border-accent/20! bg-accent-glow! text-accent!',
};

export function Badge({
  children,
  tone = 'neutral',
  style,
}: {
  children: ReactNode;
  tone?: 'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'accent';
  style?: CSSProperties;
}) {
  const language = useAppStore((state) => state.settings.language);
  return (
    <ShadcnBadge
      variant={toneMap[tone] ?? 'outline'}
      className={toneClass[tone] ?? ''}
      style={style}
    >
      {translateNode(language, children)}
    </ShadcnBadge>
  );
}

// ── StatTile ────────────────────────────────────────────────────────────────
export function StatTile({
  label,
  value,
  detail,
  tone = 'neutral',
}: {
  label: string;
  value: ReactNode;
  detail?: string;
  tone?: 'neutral' | 'success' | 'warning' | 'danger' | 'accent';
}) {
  const language = useAppStore((state) => state.settings.language);
  const color = {
    neutral: 'var(--text-primary)',
    success: 'var(--success)',
    warning: 'var(--warning)',
    danger: 'var(--danger)',
    accent: 'var(--accent)',
  }[tone];

  return (
    <Card className="p-4">
      <CardContent className="p-0!">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
          {uiText(language, label)}
        </p>
        <p className="mt-1 text-[22px] font-bold leading-tight" style={{ color }}>
          {value}
        </p>
        {detail && (
          <p className="mt-1.5 text-xs text-muted-foreground">{uiText(language, detail)}</p>
        )}
      </CardContent>
    </Card>
  );
}

// ── Modal ───────────────────────────────────────────────────────────────────
export function Modal({
  title,
  subtitle,
  children,
  onClose,
  width = 520,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  onClose: () => void;
  width?: number;
}) {
  const language = useAppStore((state) => state.settings.language);
  return (
    <ShadcnDialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent
        className="max-h-[90vh] overflow-y-auto p-0!"
        style={{ maxWidth: width }}
      >
        <ShadcnDialogHeader className="border-b px-5 py-4">
          <ShadcnDialogTitle className="text-base font-bold">
            {uiText(language, title)}
          </ShadcnDialogTitle>
          {subtitle && (
            <ShadcnDialogDescription className="text-xs leading-snug">
              {uiText(language, subtitle)}
            </ShadcnDialogDescription>
          )}
        </ShadcnDialogHeader>
        <div className="p-5">{children}</div>
      </DialogContent>
    </ShadcnDialog>
  );
}

// ── ProGate ─────────────────────────────────────────────────────────────────
export function ProGate({ message, onUpgrade }: { message: string; onUpgrade: () => void }) {
  const language = useAppStore((state) => state.settings.language);
  return (
    <div className="flex items-center justify-between gap-3.5 rounded-xl border border-amber-500/25 bg-amber-500/10 p-3.5">
      <div className="flex items-center gap-2.5">
        <Lock size={16} className="shrink-0 text-warning" />
        <p className="text-sm text-secondary-foreground">{uiText(language, message)}</p>
      </div>
      <Button onClick={onUpgrade}>{uiText(language, 'Upgrade')}</Button>
    </div>
  );
}

// ── ProgressBar ─────────────────────────────────────────────────────────────
export function ProgressBar({ value, tone = 'accent' }: { value: number; tone?: 'accent' | 'warning' | 'danger' | 'success' }) {
  const color = {
    accent: 'var(--accent)',
    warning: 'var(--warning)',
    danger: 'var(--danger)',
    success: 'var(--success)',
  }[tone];

  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-border">
      <div
        className="h-full rounded-full transition-all duration-200"
        style={{
          width: `${Math.max(0, Math.min(100, value))}%`,
          background: color,
        }}
      />
    </div>
  );
}

// ── ConfirmDialog ───────────────────────────────────────────────────────────
export function ConfirmDialog({
  title,
  message,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
  loading,
  danger,
}: {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  loading?: boolean;
  danger?: boolean;
}) {
  const language = useAppStore((state) => state.settings.language);
  return (
    <Modal title={title} onClose={onCancel} width={400}>
      <div className="flex flex-col gap-4">
        <div className="flex items-start gap-3">
          <div className={`rounded-full p-2 ${danger ? 'bg-destructive/10' : 'bg-warning/10'}`}>
            <AlertTriangle size={20} className={danger ? 'text-destructive' : 'text-warning'} />
          </div>
          <p className="text-sm text-muted-foreground">{uiText(language, message)}</p>
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onCancel}>
            {cancelLabel || uiText(language, 'Cancel')}
          </Button>
          <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm} disabled={loading}>
            {loading ? uiText(language, 'Processing...') : (confirmLabel || uiText(language, 'Confirm'))}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
