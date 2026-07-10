'use client';

const values = [
  {
    icon: '🎯',
    title: 'Precision Engineering',
    desc: 'We obsess over quality at every layer — from database schema design to pixel-perfect UI. No shortcuts, ever.',
  },
  {
    icon: '🚀',
    title: 'Move Fast, Stay Solid',
    desc: 'Rapid iteration without technical debt. We ship fast because we architect well from day one.',
  },
  {
    icon: '🌏',
    title: 'Nepal-First Vision',
    desc: "Building world-class software from Kathmandu — proving Nepal's talent can compete with any global studio.",
  },
  {
    icon: '🤝',
    title: 'Long-Term Partnership',
    desc: 'We\'re not just vendors. We become embedded engineering partners invested in your growth.',
  },
];

const team = [
  {
    name: 'Founders',
    role: 'Leadership & Vision',
    desc: 'Experienced engineers and product thinkers who have shipped software used by hundreds.',
    emoji: '👥',
  },
  {
    name: 'Engineering Team',
    role: 'Full-Stack & Mobile',
    desc: 'Senior developers fluent in modern web, mobile, and cloud-native architectures.',
    emoji: '⚙️',
  },
  {
    name: 'Design Team',
    role: 'UX & Product Design',
    desc: 'Designers who think in systems — creating interfaces that are both beautiful and conversion-optimized.',
    emoji: '🎨',
  },
];

export function PortfolioAbout() {
  return (
    <section
      id="about"
      style={{
        padding: '120px 0',
        borderTop: '1px solid #e2e8f0',
        background: '#ffffff',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Decorative gradient */}
      <div
        style={{
          position: 'absolute',
          bottom: '-20%',
          right: '-10%',
          width: '600px',
          height: '600px',
          background: 'radial-gradient(circle, rgba(99,102,241,0.03) 0%, transparent 70%)',
          pointerEvents: 'none',
        }}
      />

      <div style={{ maxWidth: '1240px', margin: '0 auto', padding: '0 24px', position: 'relative', zIndex: 1 }}>
        {/* Who We Are Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '80px',
            alignItems: 'flex-start',
            marginBottom: '100px',
          }}
          className="portfolio-about-grid"
        >
          <div>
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
              Who We Are
            </div>

            <h2
              style={{
                fontSize: 'clamp(2rem, 4vw, 3.2rem)',
                fontWeight: '800',
                color: '#0f172a',
                lineHeight: '1.1',
                letterSpacing: '-1.5px',
                marginBottom: '24px',
              }}
            >
              A studio obsessed with{' '}
              <span
                style={{
                  fontFamily: "'Fraunces', serif",
                  fontStyle: 'italic',
                  fontWeight: '400',
                  background: 'linear-gradient(135deg, #4f46e5, #818cf8)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text',
                }}
              >
                craft
              </span>
            </h2>

            <p
              style={{
                fontSize: '1rem',
                color: '#475569',
                lineHeight: '1.8',
                marginBottom: '24px',
              }}
            >
              RhinoKhata Pvt. Ltd. is a Kathmandu-based software engineering studio founded by a team of passionate engineers and designers. We started with a simple belief: that great software can be built from Nepal for the world.
            </p>
            <p
              style={{
                fontSize: '1rem',
                color: '#475569',
                lineHeight: '1.8',
              }}
            >
              Today, we run two active products — <strong style={{ color: '#10b981' }}>RhinoKhata</strong> (a business intelligence platform) and <strong style={{ color: '#6366f1' }}>RhinoKhata</strong> (an ed-tech platform) — while also partnering with startups and enterprises to deliver custom digital solutions.
            </p>
          </div>

          <div>
            {/* Values */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {values.map((v) => (
                <div
                  key={v.title}
                  style={{
                    display: 'flex',
                    gap: '16px',
                    padding: '20px 24px',
                    background: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '16px',
                    transition: 'all 0.3s ease',
                    cursor: 'default',
                    boxShadow: '0 4px 10px rgba(0,0,0,0.01)',
                  }}
                  onMouseEnter={(e) => {
                    const el = e.currentTarget as HTMLElement;
                    el.style.borderColor = '#6366f1';
                    el.style.boxShadow = '0 10px 25px rgba(0,0,0,0.04)';
                  }}
                  onMouseLeave={(e) => {
                    const el = e.currentTarget as HTMLElement;
                    el.style.borderColor = '#e2e8f0';
                    el.style.boxShadow = '0 4px 10px rgba(0,0,0,0.01)';
                  }}
                >
                  <div style={{ fontSize: '1.5rem', flexShrink: 0, lineHeight: '1' }}>{v.icon}</div>
                  <div>
                    <div style={{ fontSize: '0.95rem', fontWeight: '700', color: '#0f172a', marginBottom: '4px' }}>
                      {v.title}
                    </div>
                    <div style={{ fontSize: '0.85rem', color: '#64748b', lineHeight: '1.6' }}>
                      {v.desc}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Team Section */}
        <div>
          <div style={{ textAlign: 'center', marginBottom: '52px' }}>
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
                marginBottom: '12px',
              }}
            >
              <span style={{ width: '24px', height: '1.5px', background: '#6366f1', display: 'inline-block' }} />
              Our Team
              <span style={{ width: '24px', height: '1.5px', background: '#6366f1', display: 'inline-block' }} />
            </div>
            <h3
              style={{
                fontSize: 'clamp(1.6rem, 3vw, 2.4rem)',
                fontWeight: '800',
                color: '#0f172a',
                letterSpacing: '-1px',
              }}
            >
              Small team, big impact
            </h3>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: '24px',
            }}
            className="portfolio-team-grid"
          >
            {team.map((member) => (
              <div
                key={member.name}
                style={{
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '20px',
                  padding: '36px 32px',
                  textAlign: 'center',
                  transition: 'all 0.4s cubic-bezier(0.16,1,0.3,1)',
                  cursor: 'default',
                  boxShadow: '0 4px 10px rgba(0,0,0,0.01)',
                }}
                onMouseEnter={(e) => {
                  const el = e.currentTarget as HTMLElement;
                  el.style.borderColor = '#6366f1';
                  el.style.transform = 'translateY(-4px)';
                  el.style.boxShadow = '0 16px 48px rgba(99,102,241,0.08)';
                }}
                onMouseLeave={(e) => {
                  const el = e.currentTarget as HTMLElement;
                  el.style.borderColor = '#e2e8f0';
                  el.style.transform = 'translateY(0)';
                  el.style.boxShadow = '0 4px 10px rgba(0,0,0,0.01)';
                }}
              >
                <div
                  style={{
                    width: '72px',
                    height: '72px',
                    borderRadius: '50%',
                    background: 'rgba(99,102,241,0.06)',
                    border: '1px solid rgba(99,102,241,0.1)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '2rem',
                    margin: '0 auto 20px',
                  }}
                >
                  {member.emoji}
                </div>
                <div style={{ fontSize: '1.1rem', fontWeight: '700', color: '#0f172a', marginBottom: '4px' }}>
                  {member.name}
                </div>
                <div
                  style={{
                    fontFamily: "'JetBrains Mono', monospace",
                    fontSize: '0.75rem',
                    color: '#4f46e5',
                    fontWeight: '700',
                    textTransform: 'uppercase',
                    letterSpacing: '1px',
                    marginBottom: '14px',
                  }}
                >
                  {member.role}
                </div>
                <div style={{ fontSize: '0.85rem', color: '#64748b', lineHeight: '1.6' }}>
                  {member.desc}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <style>{`
        @media (max-width: 900px) {
          .portfolio-about-grid {
            grid-template-columns: 1fr !important;
            gap: 48px !important;
          }
          .portfolio-team-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </section>
  );
}
