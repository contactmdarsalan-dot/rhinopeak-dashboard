'use client';

import { useEffect, useRef } from 'react';
import Image from 'next/image';

export function PortfolioHero() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resizeCanvas = () => {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
    };
    resizeCanvas();

    const particles: { x: number; y: number; vx: number; vy: number; r: number; alpha: number }[] = [];
    for (let i = 0; i < 50; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        vx: (Math.random() - 0.5) * 0.25,
        vy: (Math.random() - 0.5) * 0.25,
        r: Math.random() * 1.5 + 0.8,
        alpha: Math.random() * 0.25 + 0.15,
      });
    }

    let animId: number;
    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0) p.x = canvas.width;
        if (p.x > canvas.width) p.x = 0;
        if (p.y < 0) p.y = canvas.height;
        if (p.y > canvas.height) p.y = 0;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(99,102,241,${p.alpha})`;
        ctx.fill();
      });

      // Draw connections
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 120) {
            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.strokeStyle = `rgba(99,102,241,${0.08 * (1 - dist / 120)})`;
            ctx.lineWidth = 0.6;
            ctx.stroke();
          }
        }
      }

      animId = requestAnimationFrame(animate);
    };
    animate();

    window.addEventListener('resize', resizeCanvas);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resizeCanvas);
    };
  }, []);

  return (
    <section
      style={{
        position: 'relative',
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        paddingTop: '120px',
        paddingBottom: '100px',
        overflow: 'hidden',
        background: 'linear-gradient(to bottom, #f8fafc, #ffffff)',
      }}
    >
      {/* Particle canvas */}
      <canvas
        ref={canvasRef}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
        }}
      />

      {/* Background glows */}
      <div
        style={{
          position: 'absolute',
          top: '-20%',
          right: '-10%',
          width: '600px',
          height: '600px',
          background: 'radial-gradient(circle, rgba(99,102,241,0.06) 0%, transparent 70%)',
          pointerEvents: 'none',
        }}
      />
      <div
        style={{
          position: 'absolute',
          bottom: '-10%',
          left: '-10%',
          width: '500px',
          height: '500px',
          background: 'radial-gradient(circle, rgba(99,102,241,0.04) 0%, transparent 70%)',
          pointerEvents: 'none',
        }}
      />

      <div style={{ maxWidth: '1240px', margin: '0 auto', padding: '0 24px', width: '100%', position: 'relative', zIndex: 1 }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1.1fr 0.9fr',
            gap: '60px',
            alignItems: 'center',
          }}
          className="portfolio-hero-grid"
        >
          {/* Left Content */}
          <div>
            {/* Label */}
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
                marginBottom: '20px',
              }}
            >
              <span style={{ width: '24px', height: '1.5px', background: '#6366f1', display: 'inline-block' }} />
              Software Innovation Studio
            </div>

            {/* Main Headline */}
            <h1
              style={{
                fontSize: 'clamp(2.8rem, 5vw, 4rem)',
                fontWeight: '800',
                lineHeight: '1.1',
                letterSpacing: '-2px',
                color: '#0f172a',
                marginBottom: '28px',
              }}
            >
              We build digital products{' '}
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
                that matter
              </span>
            </h1>

            <p
              style={{
                fontSize: '1.1rem',
                color: '#475569',
                lineHeight: '1.8',
                maxWidth: '520px',
                marginBottom: '44px',
              }}
            >
              RhinoKhata is a Kathmandu-based software studio crafting modern, scalable digital solutions — from intelligent business platforms to AI-powered learning systems.
            </p>

            {/* CTA Group */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '24px',
                flexWrap: 'wrap',
              }}
            >
              <a
                href="#projects"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '10px',
                  background: 'linear-gradient(135deg, #6366f1, #4f46e5)',
                  color: 'white',
                  padding: '14px 32px',
                  borderRadius: '100px',
                  fontWeight: '700',
                  fontSize: '0.95rem',
                  textDecoration: 'none',
                  transition: 'all 0.3s cubic-bezier(0.16,1,0.3,1)',
                  boxShadow: '0 8px 24px rgba(99,102,241,0.25)',
                }}
                onMouseEnter={(e) => {
                  const el = e.currentTarget as HTMLElement;
                  el.style.transform = 'translateY(-2px)';
                  el.style.boxShadow = '0 12px 30px rgba(99,102,241,0.35)';
                }}
                onMouseLeave={(e) => {
                  const el = e.currentTarget as HTMLElement;
                  el.style.transform = 'translateY(0)';
                  el.style.boxShadow = '0 8px 24px rgba(99,102,241,0.25)';
                }}
              >
                <span>View Our Work</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12h14M12 5l7 7-7 7" />
                </svg>
              </a>

              <a
                href="#contact"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '10px',
                  background: 'transparent',
                  color: '#0f172a',
                  padding: '14px 32px',
                  borderRadius: '100px',
                  fontWeight: '600',
                  fontSize: '0.95rem',
                  textDecoration: 'none',
                  border: '1px solid #cbd5e1',
                  transition: 'all 0.3s ease',
                }}
                onMouseEnter={(e) => {
                  const el = e.currentTarget as HTMLElement;
                  el.style.background = '#f1f5f9';
                  el.style.borderColor = '#94a3b8';
                  el.style.transform = 'translateY(-2px)';
                }}
                onMouseLeave={(e) => {
                  const el = e.currentTarget as HTMLElement;
                  el.style.background = 'transparent';
                  el.style.borderColor = '#cbd5e1';
                  el.style.transform = 'translateY(0)';
                }}
              >
                Start a Project
              </a>
            </div>

            {/* Strengths */}
            <div
              style={{
                marginTop: '52px',
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: '20px',
                borderTop: '1px solid #e2e8f0',
                paddingTop: '32px',
              }}
            >
              {[
                { label: '4+ Years', desc: 'Building enterprise software' },
                { label: '2 Products', desc: 'Live in production today' },
                { label: 'Nepal-based', desc: 'Global delivery standards' },
              ].map((item) => (
                <div key={item.label}>
                  <div
                    style={{
                      fontFamily: "'JetBrains Mono', monospace",
                      color: '#4f46e5',
                      fontSize: '0.85rem',
                      marginBottom: '6px',
                      fontWeight: '700',
                    }}
                  >
                    {item.label}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#64748b', lineHeight: '1.5' }}>
                    {item.desc}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Visual */}
          <div
            style={{
              position: 'relative',
              display: 'flex',
              justifyContent: 'center',
            }}
          >
            {/* Main visual card */}
            <div
              style={{
                position: 'relative',
                width: '100%',
                maxWidth: '440px',
                borderRadius: '28px',
                border: '1px solid #e2e8f0',
                background: '#ffffff',
                overflow: 'hidden',
                boxShadow: '0 20px 40px rgba(0,0,0,0.06), 0 1px 3px rgba(0,0,0,0.02)',
                animation: 'heroFloat 6s ease-in-out infinite',
              }}
            >
              {/* Browser bar */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '14px 16px',
                  borderBottom: '1px solid #e2e8f0',
                  background: '#f8fafc',
                }}
              >
                <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#ef4444', display: 'block' }} />
                <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#f59e0b', display: 'block' }} />
                <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#10b981', display: 'block' }} />
                <div
                  style={{
                    marginLeft: '12px',
                    flex: 1,
                    height: '22px',
                    borderRadius: '6px',
                    background: '#e2e8f0',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <span style={{ fontSize: '0.65rem', color: '#64748b', fontFamily: 'monospace' }}>
                    rhinokhata.io
                  </span>
                </div>
              </div>

              {/* Dashboard preview image */}
              <div style={{ position: 'relative', aspectRatio: '4/3', overflow: 'hidden' }}>
                <Image
                  src="/rhinokhata_mockup.png"
                  alt="RhinoKhata Products Dashboard Mockup"
                  fill
                  style={{ objectFit: 'cover', objectPosition: 'top' }}
                  sizes="440px"
                />
                {/* Gradient overlay at bottom */}
                <div
                  style={{
                    position: 'absolute',
                    bottom: 0,
                    left: 0,
                    right: 0,
                    height: '80px',
                    background: 'linear-gradient(transparent, rgba(255,255,255,0.95))',
                  }}
                />
              </div>

              {/* Glow */}
              <div
                style={{
                  position: 'absolute',
                  top: '50%',
                  left: '50%',
                  transform: 'translate(-50%, -50%)',
                  width: '200px',
                  height: '200px',
                  background: '#6366f1',
                  filter: 'blur(120px)',
                  borderRadius: '50%',
                  opacity: '0.12',
                  pointerEvents: 'none',
                  zIndex: -1,
                }}
              />
            </div>

            {/* Floating status card */}
            <div
              style={{
                position: 'absolute',
                top: '12%',
                right: '-8%',
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '18px',
                padding: '14px 18px',
                animation: 'heroFloat 7s ease-in-out infinite alternate-reverse',
                boxShadow: '0 10px 25px rgba(0,0,0,0.05), 0 1px 3px rgba(0,0,0,0.01)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                <span
                  style={{
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    background: '#10b981',
                    display: 'inline-block',
                    boxShadow: '0 0 10px rgba(16,185,129,0.6)',
                    animation: 'pulseGreen 1.5s infinite',
                  }}
                />
                <span style={{ fontFamily: 'monospace', fontSize: '0.65rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '1px' }}>
                  Live Products
                </span>
              </div>
              <div style={{ fontSize: '1.3rem', fontWeight: '800', color: '#0f172a', lineHeight: 1.2 }}>2 Active</div>
              <div style={{ fontSize: '0.7rem', color: '#64748b', marginTop: '2px' }}>In production globally</div>
            </div>

            {/* Floating users card */}
            <div
              style={{
                position: 'absolute',
                bottom: '10%',
                left: '-6%',
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '18px',
                padding: '14px 18px',
                animation: 'heroFloat 5s ease-in-out infinite alternate',
                boxShadow: '0 10px 25px rgba(0,0,0,0.05), 0 1px 3px rgba(0,0,0,0.01)',
              }}
            >
              <div
                style={{
                  display: 'inline-block',
                  background: 'linear-gradient(135deg, #ef4444, #dc2626)',
                  color: '#fff',
                  fontFamily: 'monospace',
                  fontSize: '0.55rem',
                  fontWeight: '700',
                  padding: '3px 8px',
                  borderRadius: '4px',
                  marginBottom: '8px',
                  letterSpacing: '0.5px',
                }}
              >
                NEPAL-BASED
              </div>
              <div style={{ fontSize: '1.4rem', fontWeight: '800', color: '#0f172a' }}>4+ Years</div>
              <div style={{ fontSize: '0.7rem', color: '#64748b', marginTop: '2px' }}>Of innovation</div>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes heroFloat {
          0% { transform: translateY(0px); }
          50% { transform: translateY(-12px); }
          100% { transform: translateY(0px); }
        }
        @keyframes pulseGreen {
          0%, 100% { transform: scale(0.9); opacity: 0.7; }
          50% { transform: scale(1.15); opacity: 1; }
        }
        @media (max-width: 900px) {
          .portfolio-hero-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </section>
  );
}
