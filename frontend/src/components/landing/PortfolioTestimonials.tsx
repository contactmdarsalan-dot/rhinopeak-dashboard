'use client';

const testimonials = [
  {
    quote: 'RhinoKhata delivered a clean, robust, and highly scalable business dashboard. Their team represents the gold standard of product engineering in Nepal.',
    author: 'Suman Adhikari',
    role: 'Managing Director, Khata Group',
    rating: 5,
  },
  {
    quote: 'The ed-tech platform built by RhinoKhata transformed our training delivery. Student engagement grew by over 60% in the first quarter itself.',
    author: 'Pooja Sharma',
    role: 'Director, Peak Learning Nepal',
    rating: 5,
  },
  {
    quote: 'Professional, proactive, and deeply skilled. RhinoKhata acted as an extension of our own team, guiding us through architecture and product design.',
    author: 'Rabin Karki',
    role: 'Founder, Fintech Nepal',
    rating: 5,
  },
];

export function PortfolioTestimonials() {
  return (
    <section
      id="testimonials"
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
            Testimonials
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
            Trusted by industry leaders
          </h2>
        </div>

        {/* Testimonials Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '24px',
          }}
          className="portfolio-testimonials-grid"
        >
          {testimonials.map((t) => (
            <div
              key={t.author}
              style={{
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '20px',
                padding: '40px 32px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                transition: 'all 0.3s ease',
                boxShadow: '0 4px 10px rgba(0,0,0,0.01)',
              }}
              onMouseEnter={(e) => {
                const el = e.currentTarget as HTMLElement;
                el.style.borderColor = '#6366f1';
                el.style.boxShadow = '0 12px 30px rgba(99,102,241,0.05)';
              }}
              onMouseLeave={(e) => {
                const el = e.currentTarget as HTMLElement;
                el.style.borderColor = '#e2e8f0';
                el.style.boxShadow = '0 4px 10px rgba(0,0,0,0.01)';
              }}
            >
              <div>
                {/* Rating */}
                <div style={{ display: 'flex', gap: '4px', marginBottom: '24px' }}>
                  {Array.from({ length: t.rating }).map((_, i) => (
                    <svg key={i} width="16" height="16" viewBox="0 0 24 24" fill="#f59e0b">
                      <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
                    </svg>
                  ))}
                </div>

                <p
                  style={{
                    fontSize: '0.95rem',
                    fontStyle: 'italic',
                    color: '#475569',
                    lineHeight: '1.8',
                    marginBottom: '32px',
                  }}
                >
                  &ldquo;{t.quote}&rdquo;
                </p>
              </div>

              <div>
                <div style={{ fontSize: '1rem', fontWeight: '700', color: '#0f172a', marginBottom: '2px' }}>
                  {t.author}
                </div>
                <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: '600' }}>
                  {t.role}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <style>{`
        @media (max-width: 900px) {
          .portfolio-testimonials-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </section>
  );
}
