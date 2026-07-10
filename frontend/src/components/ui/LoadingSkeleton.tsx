import { type CSSProperties } from 'react';

const pulseKeyframes = `
@keyframes sk-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.4; }
}
@keyframes sk-shimmer {
  0% { background-position: -200% 0; }
  100% { background-position: 200% 0; }
}
@media (prefers-reduced-motion: reduce) {
  .sk-animate { animation: none !important; }
}
`;

const style: CSSProperties = {
  background: 'linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%)',
  backgroundSize: '200% 100%',
  borderRadius: 6,
  animation: 'sk-shimmer 1.5s ease-in-out infinite',
};

function SkeletonBase({ width, height, borderRadius }: { width?: number | string; height?: number | string; borderRadius?: number }) {
  return (
    <div
      className="sk-animate"
      style={{ ...style, width: width ?? '100%', height: height ?? 16, borderRadius: borderRadius ?? 6 }}
      aria-hidden="true"
    />
  );
}

export function SkeletonLine({ width = '100%' }: { width?: number | string }) {
  return <SkeletonBase width={width} height={14} />;
}

export function SkeletonTitle({ width = '60%' }: { width?: number | string }) {
  return <SkeletonBase width={width} height={24} />;
}

export function SkeletonAvatar({ size = 36 }: { size?: number }) {
  return <SkeletonBase width={size} height={size} borderRadius={size} />;
}

export function SkeletonBadge({ width = 48 }: { width?: number }) {
  return <SkeletonBase width={width} height={22} borderRadius={11} />;
}

export function SkeletonStatTile() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: 16, background: '#fff', borderRadius: 12, border: '1px solid #f0f0f0' }}>
      <SkeletonLine width="40%" />
      <SkeletonTitle width="30%" />
    </div>
  );
}

function pseudoWidth(index: number): string {
  const widths = ['40%', '55%', '48%', '62%', '50%', '45%', '60%', '52%'];
  return widths[index % widths.length];
}

export function SkeletonTableRow({ cells = 6 }: { cells?: number }) {
  return (
    <tr aria-hidden="true">
      {Array.from({ length: cells }).map((_, i) => (
        <td key={i} style={{ padding: '12px 16px' }}>
          <SkeletonLine width={i === 0 ? '70%' : pseudoWidth(i)} />
        </td>
      ))}
    </tr>
  );
}

export function SkeletonTable({ rows = 5, cells = 6 }: { rows?: number; cells?: number }) {
  return (
    <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #f0f0f0', overflow: 'hidden' }}>
      <style>{pulseKeyframes}</style>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ borderBottom: '1px solid #f0f0f0' }}>
            {Array.from({ length: cells }).map((_, i) => (
              <th key={i} style={{ padding: '14px 16px' }}>
                <SkeletonLine width={pseudoWidth(i + 10)} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }).map((_, i) => (
            <SkeletonTableRow key={i} cells={cells} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function SkeletonPage() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <style>{pulseKeyframes}</style>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
        {Array.from({ length: 4 }).map((_, i) => <SkeletonStatTile key={i} />)}
      </div>
      <div style={{ display: 'flex', gap: 10 }}>
        <SkeletonBase width={280} height={38} borderRadius={8} />
        <SkeletonBase width={100} height={38} borderRadius={8} />
        <SkeletonBase width={120} height={38} borderRadius={8} />
      </div>
      <SkeletonTable rows={5} cells={6} />
    </div>
  );
}
