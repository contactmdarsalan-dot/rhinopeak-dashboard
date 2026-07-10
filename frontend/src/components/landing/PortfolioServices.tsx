'use client';

const services = [
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ width: '28px', height: '28px' }}>
        <rect x="2" y="3" width="20" height="14" rx="2" strokeLinecap="round" strokeLinejoin="round" />
        <line x1="8" y1="21" x2="16" y2="21" strokeLinecap="round" />
        <line x1="12" y1="17" x2="12" y2="21" strokeLinecap="round" />
      </svg>
    ),
    title: 'Web Application Development',
    desc: 'Full-stack web apps built with modern frameworks — Next.js, React, FastAPI, and more. From MVPs to enterprise-scale platforms.',
    tags: ['Next.js', 'React', 'FastAPI', 'Node.js'],
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ width: '28px', height: '28px' }}>
        <rect x="5" y="2" width="14" height="20" rx="2" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="12" cy="17" r="1" fill="currentColor" />
      </svg>
    ),
    title: 'Mobile App Development',
    desc: 'Cross-platform mobile solutions using React Native and Flutter that feel truly native on iOS and Android.',
    tags: ['React Native', 'Flutter', 'iOS', 'Android'],
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ width: '28px', height: '28px' }}>
        <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" strokeLinecap="round" strokeLinejoin="round" />
        <polyline points="3.27 6.96 12 12.01 20.73 6.96" strokeLinecap="round" strokeLinejoin="round" />
        <line x1="12" y1="22.08" x2="12" y2="12" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
    title: 'SaaS Product Development',
    desc: 'End-to-end SaaS platform engineering — multi-tenancy, subscription billing, analytics, and scalable infrastructure.',
    tags: ['SaaS', 'Multi-tenant', 'Stripe', 'PostgreSQL'],
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ width: '28px', height: '28px' }}>
        <circle cx="12" cy="12" r="10" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M12 2a15 15 0 0 1 4 10 15 15 0 0 1-4 10 15 15 0 0 1-4-10 15 15 0 0 1 4-10z" strokeLinecap="round" strokeLinejoin="round" />
        <line x1="2" y1="12" x2="22" y2="12" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
    title: 'UI/UX & Product Design',
    desc: 'Research-driven design that delights users and drives conversion. From wireframes to pixel-perfect Figma prototypes.',
    tags: ['Figma', 'User Research', 'Prototyping', 'Design Systems'],
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ width: '28px', height: '28px' }}>
        <path d="M18 10h-1.26A8 8 0 109 20h9a5 5 0 000-10z" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
    title: 'Cloud & DevOps',
    desc: 'CI/CD pipelines, Docker, Kubernetes, and cloud deployments on AWS, GCP, or bare metal. Reliable, observable infrastructure.',
    tags: ['Docker', 'Kubernetes', 'AWS', 'CI/CD'],
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ width: '28px', height: '28px' }}>
        <path d="M12 2a10 10 0 1 0 10 10H12V2z" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M12 2a10 10 0 0 1 10 10H12V2z" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="12" cy="12" r="6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M12 12L16.5 7.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
    title: 'AI & Data Engineering',
    desc: 'Intelligent features powered by ML models — predictive analytics, NLP, recommendation engines, and automated workflows.',
    tags: ['Python', 'TensorFlow', 'LLMs', 'Analytics'],
  },
];

export function PortfolioServices() {
  return (
    <section
      id="services"
      style={{
        padding: '120px 0',
        background: '#f8fafc',
        borderTop: '1px solid #e2e8f0',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: '-30%',
          right: '-10%',
          width: '600px',
          height: '600px',
          background: 'radial-gradient(circle, rgba(99,102,241,0.04) 0%, transparent 70%)',
          pointerEvents: 'none',
        }}
      />

      <div style={{ maxWidth: '1240px', margin: '0 auto', padding: '0 24px', position: 'relative', zIndex: 1 }}>
        {/* Header */}
        <div style={{ marginBottom: '72px' }}>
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
            Our Capabilities
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '24px' }}>
            <h2
              style={{
                fontSize: 'clamp(2.2rem, 4vw, 3.2rem)',
                fontWeight: '800',
                lineHeight: '1.1',
                color: '#0f172a',
                letterSpacing: '-1.5px',
                maxWidth: '560px',
              }}
            >
              Award-winning services{' '}
              <span
                style={{
                  background: 'linear-gradient(135deg, #4f46e5, #818cf8)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text',
                }}
              >
                built to scale
              </span>
            </h2>
            <a
              href="#contact"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                color: '#4f46e5',
                fontSize: '0.9rem',
                fontWeight: '700',
                textDecoration: 'none',
                transition: 'all 0.2s ease',
                whiteSpace: 'nowrap',
              }}
              onMouseEnter={(e) => {
                const el = e.currentTarget as HTMLElement;
                el.style.color = '#0f172a';
                el.style.gap = '12px';
              }}
              onMouseLeave={(e) => {
                const el = e.currentTarget as HTMLElement;
                el.style.color = '#4f46e5';
                el.style.gap = '8px';
              }}
            >
              Hire us for your project
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14M12 5l7 7-7 7" />
              </svg>
            </a>
          </div>
        </div>

        {/* Services Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '20px',
          }}
          className="portfolio-services-grid"
        >
          {services.map((service) => (
            <div
              key={service.title}
              style={{
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '20px',
                padding: '36px 32px',
                display: 'flex',
                flexDirection: 'column',
                gap: '0',
                transition: 'all 0.4s cubic-bezier(0.16,1,0.3,1)',
                cursor: 'default',
                position: 'relative',
                overflow: 'hidden',
                boxShadow: '0 4px 10px rgba(0,0,0,0.01)',
              }}
              onMouseEnter={(e) => {
                const el = e.currentTarget as HTMLElement;
                el.style.borderColor = '#6366f1';
                el.style.background = '#ffffff';
                el.style.transform = 'translateY(-4px)';
                el.style.boxShadow = '0 20px 40px -10px rgba(0,0,0,0.08), 0 0 0 1px rgba(99,102,241,0.05)';
              }}
              onMouseLeave={(e) => {
                const el = e.currentTarget as HTMLElement;
                el.style.borderColor = '#e2e8f0';
                el.style.background = '#ffffff';
                el.style.transform = 'translateY(0)';
                el.style.boxShadow = '0 4px 10px rgba(0,0,0,0.01)';
              }}
            >
              {/* Icon */}
              <div
                style={{
                  width: '56px',
                  height: '56px',
                  borderRadius: '16px',
                  background: 'rgba(99,102,241,0.06)',
                  border: '1px solid rgba(99,102,241,0.1)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#4f46e5',
                  marginBottom: '24px',
                  transition: 'all 0.3s ease',
                }}
              >
                {service.icon}
              </div>

              <h3
                style={{
                  fontSize: '1.1rem',
                  fontWeight: '700',
                  color: '#0f172a',
                  marginBottom: '12px',
                  lineHeight: '1.3',
                }}
              >
                {service.title}
              </h3>

              <p
                style={{
                  fontSize: '0.85rem',
                  color: '#475569',
                  lineHeight: '1.75',
                  marginBottom: '20px',
                  flex: 1,
                }}
              >
                {service.desc}
              </p>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: 'auto' }}>
                {service.tags.map((tag) => (
                  <span
                    key={tag}
                    style={{
                      background: 'rgba(99,102,241,0.05)',
                      border: '1px solid rgba(99,102,241,0.1)',
                      color: '#4f46e5',
                      padding: '3px 10px',
                      borderRadius: '100px',
                      fontSize: '0.75rem',
                      fontWeight: '600',
                      fontFamily: "'JetBrains Mono', monospace",
                    }}
                  >
                    {tag}
                  </span>
                ))}
              </div>

              {/* Subtle corner glow */}
              <div
                style={{
                  position: 'absolute',
                  bottom: 0,
                  right: 0,
                  width: '80px',
                  height: '80px',
                  background: 'radial-gradient(circle, rgba(99,102,241,0.03) 0%, transparent 70%)',
                  pointerEvents: 'none',
                }}
              />
            </div>
          ))}
        </div>
      </div>

      <style>{`
        @media (max-width: 900px) {
          .portfolio-services-grid {
            grid-template-columns: repeat(2, 1fr) !important;
          }
        }
        @media (max-width: 600px) {
          .portfolio-services-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </section>
  );
}
