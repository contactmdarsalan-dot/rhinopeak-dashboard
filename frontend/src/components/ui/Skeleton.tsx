'use client';
import { sp, br } from '@/lib/layout';

export function Skeleton({ width = '100%', height = 20, style }: {
  width?: number | string; height?: number; style?: React.CSSProperties;
}) {
  return <div style={{
    width, height, borderRadius: br.sm,
    background: 'linear-gradient(90deg, var(--bg-muted) 25%, var(--bg-card) 50%, var(--bg-muted) 75%)',
    backgroundSize: '200% 100%',
    animation: 'shimmer 1.5s ease-in-out infinite',
    ...style,
  }} />;
}

export function CardSkeleton() {
  return <div style={{
    padding: sp.xl, background: 'var(--bg-card)', border: '1px solid var(--border)',
    borderRadius: br.md, display: 'flex', flexDirection: 'column', gap: sp.md,
  }}>
    <Skeleton width="60%" height={22} />
    <Skeleton width="40%" height={16} />
    <Skeleton width="80%" height={16} />
  </div>;
}

export function ListSkeleton({ rows = 3 }: { rows?: number }) {
  return <div style={{ display: 'flex', flexDirection: 'column', gap: sp.md }}>
    {Array.from({ length: rows }).map((_, i) => <CardSkeleton key={i} />)}
  </div>;
}
