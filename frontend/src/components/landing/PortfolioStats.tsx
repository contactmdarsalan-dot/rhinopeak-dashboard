'use client';

import { useEffect, useRef, useState } from 'react';

const stats = [
  { value: 2, suffix: '', label: 'Live Products', sub: 'In active production' },
  { value: 4, suffix: '+', label: 'Years Building', sub: 'Enterprise software' },
  { value: 500, suffix: '+', label: 'Users Served', sub: 'Across Nepal & beyond' },
  { value: 99.9, suffix: '%', label: 'Uptime SLA', sub: 'Guaranteed reliability' },
];

function AnimatedNumber({ target, suffix }: { target: number; suffix: string }) {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const started = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !started.current) {
          started.current = true;
          const duration = 1800;
          const startTime = performance.now();
          const animate = (now: number) => {
            const progress = Math.min((now - startTime) / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            setCount(Math.round(eased * target * 10) / 10);
            if (progress < 1) requestAnimationFrame(animate);
          };
          requestAnimationFrame(animate);
        }
      },
      { threshold: 0.3 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [target]);

  const display = target % 1 !== 0 ? count.toFixed(1) : Math.round(count).toString();

  return (
    <div ref={ref} style={{ fontSize: 'clamp(2.2rem, 4vw, 3rem)', fontWeight: '800', color: '#0f172a', letterSpacing: '-2px', lineHeight: 1 }}>
      {display}
      <span style={{ color: '#4f46e5' }}>{suffix}</span>
    </div>
  );
}

export function PortfolioStats() {
  return (
    <section
      style={{
        borderTop: '1px solid #e2e8f0',
        borderBottom: '1px solid #e2e8f0',
        background: '#f8fafc',
        padding: '72px 0',
      }}
    >
      <div style={{ maxWidth: '1240px', margin: '0 auto', padding: '0 24px' }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: '0',
          }}
          className="portfolio-stats-grid"
        >
          {stats.map((stat, i) => (
            <div
              key={stat.label}
              style={{
                padding: '32px',
                borderRight: i < stats.length - 1 ? '1px solid #e2e8f0' : 'none',
                textAlign: 'center',
                transition: 'all 0.3s ease',
              }}
              onMouseEnter={(e) => {
                const el = e.currentTarget as HTMLElement;
                el.style.background = '#ffffff';
                el.style.boxShadow = '0 10px 30px -10px rgba(0,0,0,0.05)';
              }}
              onMouseLeave={(e) => {
                const el = e.currentTarget as HTMLElement;
                el.style.background = 'transparent';
                el.style.boxShadow = 'none';
              }}
            >
              <AnimatedNumber target={stat.value} suffix={stat.suffix} />
              <div
                style={{
                  fontSize: '1rem',
                  fontWeight: '700',
                  color: '#0f172a',
                  marginTop: '12px',
                  marginBottom: '4px',
                }}
              >
                {stat.label}
              </div>
              <div style={{ fontSize: '0.85rem', color: '#64748b' }}>
                {stat.sub}
              </div>
            </div>
          ))}
        </div>
      </div>

      <style>{`
        @media (max-width: 768px) {
          .portfolio-stats-grid {
            grid-template-columns: repeat(2, 1fr) !important;
          }
          .portfolio-stats-grid > div {
            border-right: none !important;
            border-bottom: 1px solid #e2e8f0;
          }
          .portfolio-stats-grid > div:nth-child(3),
          .portfolio-stats-grid > div:nth-child(4) {
            border-bottom: none;
          }
        }
        @media (max-width: 480px) {
          .portfolio-stats-grid {
            grid-template-columns: 1fr !important;
          }
          .portfolio-stats-grid > div {
            border-bottom: 1px solid #e2e8f0 !important;
          }
          .portfolio-stats-grid > div:last-child {
            border-bottom: none !important;
          }
        }
      `}</style>
    </section>
  );
}
