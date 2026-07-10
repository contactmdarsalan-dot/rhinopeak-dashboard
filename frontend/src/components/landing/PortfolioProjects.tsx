'use client';

import Image from 'next/image';

const projects = [
  {
    id: 'rhinokhata',
    label: 'Business Intelligence Platform',
    name: 'RhinoKhata',
    tagline: 'The all-in-one business management system for modern Nepali enterprises',
    description:
      'RhinoKhata transforms how Nepali businesses operate — replacing scattered spreadsheets with a unified, intelligent dashboard. Built for SMEs across manufacturing, retail, and services, it delivers real-time analytics, smart sales tracking, inventory management, and automated reports.',
    url: 'https://rhinokhata.cloud/',
    image: '/rhinokhata_mockup.png',
    status: 'Live',
    statusColor: '#10b981',
    tags: ['Next.js', 'FastAPI', 'PostgreSQL', 'Docker', 'AI Analytics'],
    highlights: [
      { icon: '📊', text: 'Real-time business analytics' },
      { icon: '💼', text: 'Multi-tenant SaaS architecture' },
      { icon: '📱', text: 'Mobile-first PWA' },
      { icon: '🤖', text: 'AI-powered insights' },
    ],
    accentColor: '#10b981',
    accentGlow: 'rgba(16,185,129,0.15)',
    gradient: 'linear-gradient(135deg, rgba(16,185,129,0.03), rgba(6,78,59,0.01))',
  },
  {
    id: 'rhinokhata-academy',
    label: 'EdTech Learning Platform',
    name: 'RhinoKhata',
    tagline: 'Empowering the next generation of tech professionals in Nepal',
    description:
      'RhinoKhata is a comprehensive e-learning ecosystem connecting learners with industry-leading instructors. Featuring interactive video courses, live mentorship sessions, project-based learning, and career placement support — designed to bridge the skills gap in Nepal\'s growing tech sector.',
    url: 'https://rhinokhata.academy/',
    image: '/rhinokhata_academy_mockup.png',
    status: 'Live',
    statusColor: '#6366f1',
    tags: ['React', 'Node.js', 'MongoDB', 'WebRTC', 'LMS'],
    highlights: [
      { icon: '🎓', text: 'Interactive video learning' },
      { icon: '👨‍🏫', text: 'Live mentorship sessions' },
      { icon: '🏆', text: 'Certificate programs' },
      { icon: '🚀', text: 'Career placement support' },
    ],
    accentColor: '#6366f1',
    accentGlow: 'rgba(99,102,241,0.15)',
    gradient: 'linear-gradient(135deg, rgba(99,102,241,0.03), rgba(67,56,202,0.01))',
  },
];

export function PortfolioProjects() {
  return (
    <section
      id="projects"
      style={{ padding: '120px 0', position: 'relative', background: '#ffffff' }}
    >
      {/* Background decoration */}
      <div
        style={{
          position: 'absolute',
          top: '20%',
          left: '-10%',
          width: '500px',
          height: '500px',
          background: 'radial-gradient(circle, rgba(99,102,241,0.03) 0%, transparent 70%)',
          pointerEvents: 'none',
        }}
      />

      <div style={{ maxWidth: '1240px', margin: '0 auto', padding: '0 24px' }}>
        {/* Section Header */}
        <div style={{ marginBottom: '80px' }}>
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
            Active Projects
          </div>
          <h2
            style={{
              fontSize: 'clamp(2.2rem, 4vw, 3.2rem)',
              fontWeight: '800',
              lineHeight: '1.1',
              letterSpacing: '-1.5px',
              color: '#0f172a',
              maxWidth: '600px',
            }}
          >
            Products we&apos;re{' '}
            <span
              style={{
                background: 'linear-gradient(135deg, #4f46e5, #818cf8)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
              }}
            >
              shipping today
            </span>
          </h2>
          <p style={{ fontSize: '1.1rem', color: '#64748b', marginTop: '20px', maxWidth: '520px', lineHeight: '1.7' }}>
            Two live products, hundreds of users, zero compromises. Built and maintained by the RhinoKhata team.
          </p>
        </div>

        {/* Projects */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '48px' }}>
          {projects.map((project, index) => (
            <div
              key={project.id}
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '60px',
                alignItems: 'center',
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '28px',
                padding: '52px',
                position: 'relative',
                overflow: 'hidden',
                transition: 'all 0.4s cubic-bezier(0.16,1,0.3,1)',
                boxShadow: '0 10px 30px -10px rgba(0,0,0,0.04), 0 1px 3px rgba(0,0,0,0.01)',
              }}
              className={`portfolio-project-card ${index % 2 === 1 ? 'portfolio-project-reverse' : ''}`}
              onMouseEnter={(e) => {
                const el = e.currentTarget as HTMLElement;
                el.style.borderColor = `${project.accentColor}40`;
                el.style.boxShadow = `0 20px 40px -10px rgba(0,0,0,0.08), 0 0 0 1px ${project.accentColor}10`;
              }}
              onMouseLeave={(e) => {
                const el = e.currentTarget as HTMLElement;
                el.style.borderColor = '#e2e8f0';
                el.style.boxShadow = '0 10px 30px -10px rgba(0,0,0,0.04), 0 1px 3px rgba(0,0,0,0.01)';
              }}
            >
              {/* Background gradient accent */}
              <div
                style={{
                  position: 'absolute',
                  top: 0,
                  right: 0,
                  bottom: 0,
                  left: 0,
                  background: project.gradient,
                  pointerEvents: 'none',
                  borderRadius: '28px',
                }}
              />

              {/* Content */}
              <div style={{ position: 'relative', zIndex: 1 }}>
                {/* Status badge */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      background: `${project.statusColor}10`,
                      border: `1px solid ${project.statusColor}25`,
                      color: project.statusColor,
                      padding: '4px 12px',
                      borderRadius: '100px',
                      fontSize: '0.72rem',
                      fontWeight: '700',
                      fontFamily: "'JetBrains Mono', monospace",
                      letterSpacing: '1px',
                    }}
                  >
                    <span
                      style={{
                        width: '6px',
                        height: '6px',
                        borderRadius: '50%',
                        background: project.statusColor,
                        display: 'inline-block',
                        boxShadow: `0 0 8px ${project.statusColor}`,
                        animation: 'pulseGreen 1.5s infinite',
                      }}
                    />
                    {project.status.toUpperCase()}
                  </span>
                  <span
                    style={{
                      fontFamily: "'JetBrains Mono', monospace",
                      fontSize: '0.75rem',
                      color: '#64748b',
                      textTransform: 'uppercase',
                      letterSpacing: '1px',
                      fontWeight: '600',
                    }}
                  >
                    {project.label}
                  </span>
                </div>

                {/* Name */}
                <h3
                  style={{
                    fontSize: 'clamp(1.8rem, 3vw, 2.4rem)',
                    fontWeight: '800',
                    color: '#0f172a',
                    letterSpacing: '-1px',
                    marginBottom: '12px',
                    lineHeight: '1.15',
                  }}
                >
                  {project.name}
                </h3>

                <p
                  style={{
                    fontSize: '1rem',
                    color: '#4f46e5',
                    fontWeight: '600',
                    marginBottom: '20px',
                    lineHeight: '1.5',
                  }}
                >
                  {project.tagline}
                </p>

                <p
                  style={{
                    fontSize: '0.9rem',
                    color: '#475569',
                    lineHeight: '1.75',
                    marginBottom: '28px',
                  }}
                >
                  {project.description}
                </p>

                {/* Highlights */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: '10px',
                    marginBottom: '28px',
                  }}
                >
                  {project.highlights.map((h) => (
                    <div
                      key={h.text}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        fontSize: '0.85rem',
                        color: '#475569',
                      }}
                    >
                      <span style={{ fontSize: '1rem' }}>{h.icon}</span>
                      {h.text}
                    </div>
                  ))}
                </div>

                {/* Tags */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '32px' }}>
                  {project.tags.map((tag) => (
                    <span
                      key={tag}
                      style={{
                        background: '#f1f5f9',
                        border: '1px solid #e2e8f0',
                        color: '#475569',
                        padding: '4px 12px',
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

                {/* CTA */}
                <a
                  href={project.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '10px',
                    background: project.accentColor,
                    color: 'white',
                    padding: '12px 28px',
                    borderRadius: '100px',
                    fontWeight: '700',
                    fontSize: '0.9rem',
                    textDecoration: 'none',
                    transition: 'all 0.3s cubic-bezier(0.16,1,0.3,1)',
                    boxShadow: `0 4px 12px ${project.accentColor}20`,
                  }}
                  onMouseEnter={(e) => {
                    const el = e.currentTarget as HTMLElement;
                    el.style.transform = 'translateY(-2px)';
                    el.style.boxShadow = `0 8px 24px ${project.accentColor}35`;
                    el.style.filter = 'brightness(1.05)';
                  }}
                  onMouseLeave={(e) => {
                    const el = e.currentTarget as HTMLElement;
                    el.style.transform = 'translateY(0)';
                    el.style.boxShadow = `0 4px 12px ${project.accentColor}20`;
                    el.style.filter = 'brightness(1)';
                  }}
                >
                  <span>Visit {project.name}</span>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6M15 3h6v6M10 14L21 3" />
                  </svg>
                </a>
              </div>

              {/* Product Screenshot */}
              <div
                style={{
                  position: 'relative',
                  borderRadius: '20px',
                  overflow: 'hidden',
                  border: '1px solid #e2e8f0',
                  boxShadow: `0 20px 40px rgba(0,0,0,0.06), 0 0 0 1px rgba(0,0,0,0.01)`,
                  aspectRatio: '16/10',
                  order: index % 2 === 1 ? -1 : 1,
                }}
                className="portfolio-project-image"
              >
                <Image
                  src={project.image}
                  alt={project.name}
                  fill
                  style={{ objectFit: 'cover', objectPosition: 'top' }}
                  sizes="(max-width: 900px) 100vw, 50vw"
                />
                {/* Gradient overlay */}
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background: `linear-gradient(to bottom right, transparent 60%, ${project.accentColor}10)`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <style>{`
        @keyframes pulseGreen {
          0%, 100% { transform: scale(0.9); opacity: 0.7; }
          50% { transform: scale(1.2); opacity: 1; }
        }
        @media (max-width: 900px) {
          .portfolio-project-card {
            grid-template-columns: 1fr !important;
            padding: 32px !important;
            gap: 32px !important;
          }
          .portfolio-project-image {
            order: -1 !important;
          }
        }
      `}</style>
    </section>
  );
}
