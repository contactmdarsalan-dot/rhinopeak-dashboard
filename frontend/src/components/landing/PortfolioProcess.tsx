'use client';

const steps = [
  {
    step: '01',
    title: 'Discovery & Strategy',
    desc: 'We collaborate to define your product goals, target audience, technical constraints, and strategic roadmap.',
  },
  {
    step: '02',
    title: 'UI/UX Design',
    desc: 'We design intuitive wireframes and high-fidelity prototypes, crafting design systems that represent your brand.',
  },
  {
    step: '03',
    title: 'Precision Engineering',
    desc: 'Our full-stack engineers build responsive, performant, and secure software using next-generation tools.',
  },
  {
    step: '04',
    title: 'Quality Assurance',
    desc: 'We conduct comprehensive automated testing, load testing, and security audits to ensure a bulletproof release.',
  },
  {
    step: '05',
    title: 'Deployment & Scale',
    desc: 'We launch on optimized cloud environments (AWS, GCP, or bare metal) with active monitoring and continuous support.',
  },
];

export function PortfolioProcess() {
  return (
    <section
      id="process"
      style={{
        padding: '120px 0',
        background: '#f8fafc',
        borderTop: '1px solid #e2e8f0',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <div style={{ maxWidth: '1240px', margin: '0 auto', padding: '0 24px', position: 'relative', zIndex: 1 }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '72px' }}>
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
            Our Delivery Model
            <span style={{ width: '24px', height: '1.5px', background: '#6366f1', display: 'inline-block' }} />
          </div>
          <h2
            style={{
              fontSize: 'clamp(2rem, 4vw, 3.2rem)',
              fontWeight: '800',
              color: '#0f172a',
              letterSpacing: '-1.5px',
              lineHeight: '1.1',
            }}
          >
            How we bring products to life
          </h2>
          <p style={{ fontSize: '1rem', color: '#64748b', marginTop: '16px', maxWidth: '520px', margin: '16px auto 0', lineHeight: '1.7' }}>
            A systematic, collaborative, and quality-driven approach from the first sketch to production scale.
          </p>
        </div>

        {/* Steps Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(5, 1fr)',
            gap: '20px',
          }}
          className="portfolio-process-grid"
        >
          {steps.map((step, idx) => (
            <div
              key={step.title}
              style={{
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '20px',
                padding: '32px 24px',
                position: 'relative',
                transition: 'all 0.3s ease',
                boxShadow: '0 4px 10px rgba(0,0,0,0.01)',
              }}
              onMouseEnter={(e) => {
                const el = e.currentTarget as HTMLElement;
                el.style.borderColor = '#6366f1';
                el.style.transform = 'translateY(-4px)';
                el.style.boxShadow = '0 16px 36px rgba(99,102,241,0.06)';
              }}
              onMouseLeave={(e) => {
                const el = e.currentTarget as HTMLElement;
                el.style.borderColor = '#e2e8f0';
                el.style.transform = 'translateY(0)';
                el.style.boxShadow = '0 4px 10px rgba(0,0,0,0.01)';
              }}
            >
              {/* Number */}
              <div
                style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: '2rem',
                  fontWeight: '800',
                  color: 'rgba(99,102,241,0.15)',
                  marginBottom: '16px',
                  lineHeight: '1',
                }}
              >
                {step.step}
              </div>

              <h3
                style={{
                  fontSize: '1rem',
                  fontWeight: '700',
                  color: '#0f172a',
                  marginBottom: '12px',
                  lineHeight: '1.3',
                }}
              >
                {step.title}
              </h3>

              <p
                style={{
                  fontSize: '0.82rem',
                  color: '#475569',
                  lineHeight: '1.6',
                }}
              >
                {step.desc}
              </p>
            </div>
          ))}
        </div>
      </div>

      <style>{`
        @media (max-width: 1024px) {
          .portfolio-process-grid {
            grid-template-columns: repeat(3, 1fr) !important;
          }
        }
        @media (max-width: 768px) {
          .portfolio-process-grid {
            grid-template-columns: repeat(2, 1fr) !important;
          }
        }
        @media (max-width: 500px) {
          .portfolio-process-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </section>
  );
}
