'use client';

const techCategories = [
  {
    label: 'Frontend',
    color: '#4f46e5',
    items: ['Next.js', 'React', 'TypeScript', 'Flutter', 'React Native', 'Tailwind CSS', 'Three.js', 'Framer Motion'],
  },
  {
    label: 'Backend',
    color: '#0d9488',
    items: ['FastAPI', 'Node.js', 'Django', 'Express.js', 'GraphQL', 'REST APIs', 'WebSockets', 'Celery'],
  },
  {
    label: 'Data & AI',
    color: '#d97706',
    items: ['PostgreSQL', 'MongoDB', 'Redis', 'Elasticsearch', 'TensorFlow', 'LLM Integration', 'Data Pipelines', 'Apache Kafka'],
  },
  {
    label: 'Infrastructure',
    color: '#db2777',
    items: ['Docker', 'Kubernetes', 'AWS', 'GitHub Actions', 'Nginx', 'Terraform', 'Prometheus', 'Grafana'],
  },
];

export function PortfolioTechStack() {
  return (
    <section
      style={{
        padding: '100px 0',
        borderTop: '1px solid #e2e8f0',
        background: '#ffffff',
        overflow: 'hidden',
        position: 'relative',
      }}
    >
      <div style={{ maxWidth: '1240px', margin: '0 auto', padding: '0 24px', marginBottom: '60px' }}>
        {/* Header */}
        <div style={{ textAlign: 'center' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: '0.75rem',
              fontWeight: '700',
              color: '#4f46e5',
              textTransform: 'uppercase',
              letterSpacing: '2px',
              marginBottom: '16px',
            }}
          >
            <span style={{ width: '24px', height: '1.5px', background: '#6366f1', display: 'inline-block' }} />
            Technology Stack
            <span style={{ width: '24px', height: '1.5px', background: '#6366f1', display: 'inline-block' }} />
          </div>
          <h2
            style={{
              fontSize: 'clamp(1.8rem, 3.5vw, 2.8rem)',
              fontWeight: '800',
              color: '#0f172a',
              letterSpacing: '-1px',
              lineHeight: '1.1',
            }}
          >
            Built with the best tools
          </h2>
          <p style={{ fontSize: '1rem', color: '#64748b', marginTop: '16px', maxWidth: '500px', margin: '16px auto 0', lineHeight: '1.7' }}>
            We use modern, battle-tested technologies to build reliable, performant, and maintainable systems.
          </p>
        </div>
      </div>

      {/* Marquee rows */}
      {techCategories.map((cat, idx) => (
        <div
          key={cat.label}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '40px',
            marginBottom: '20px',
            overflow: 'hidden',
            padding: '4px 0',
          }}
        >
          {/* Category label */}
          <div
            style={{
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: '0.65rem',
              fontWeight: '700',
              color: cat.color,
              textTransform: 'uppercase',
              letterSpacing: '2px',
              whiteSpace: 'nowrap',
              minWidth: '90px',
              textAlign: 'right',
            }}
          >
            {cat.label}
          </div>

          {/* Scrolling track */}
          <div
            style={{
              flex: 1,
              overflow: 'hidden',
              maskImage: 'linear-gradient(to right, transparent, black 10%, black 90%, transparent)',
              WebkitMaskImage: 'linear-gradient(to right, transparent, black 10%, black 90%, transparent)',
            }}
          >
            <div
              style={{
                display: 'inline-flex',
                gap: '16px',
                animation: `techMarquee${idx % 2 === 0 ? 'Left' : 'Right'} ${35 + idx * 5}s linear infinite`,
              }}
            >
              {[...cat.items, ...cat.items, ...cat.items].map((item, i) => (
                <span
                  key={`${item}-${i}`}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    background: '#ffffff',
                    border: '1px solid #e2e8f0',
                    color: '#475569',
                    padding: '8px 20px',
                    borderRadius: '100px',
                    fontSize: '0.85rem',
                    fontWeight: '600',
                    whiteSpace: 'nowrap',
                    transition: 'all 0.2s ease',
                    cursor: 'default',
                    boxShadow: '0 2px 4px rgba(0,0,0,0.01)',
                  }}
                  onMouseEnter={(e) => {
                    const el = e.currentTarget as HTMLElement;
                    el.style.borderColor = cat.color;
                    el.style.color = '#0f172a';
                    el.style.transform = 'translateY(-1px)';
                  }}
                  onMouseLeave={(e) => {
                    const el = e.currentTarget as HTMLElement;
                    el.style.borderColor = '#e2e8f0';
                    el.style.color = '#475569';
                    el.style.transform = 'translateY(0)';
                  }}
                >
                  <span
                    style={{
                      width: '6px',
                      height: '6px',
                      borderRadius: '50%',
                      background: cat.color,
                      display: 'inline-block',
                      opacity: '0.8',
                    }}
                  />
                  {item}
                </span>
              ))}
            </div>
          </div>
        </div>
      ))}

      <style>{`
        @keyframes techMarqueeLeft {
          0% { transform: translateX(0); }
          100% { transform: translateX(-33.333%); }
        }
        @keyframes techMarqueeRight {
          0% { transform: translateX(-33.333%); }
          100% { transform: translateX(0); }
        }
      `}</style>
    </section>
  );
}
