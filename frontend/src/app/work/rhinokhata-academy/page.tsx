'use client';

import { PortfolioNavbar } from '@/components/landing/PortfolioNavbar';
import { PortfolioFooter } from '@/components/landing/PortfolioFooter';
import Image from 'next/image';

export default function RhinoKhataAcademyCaseStudy() {
  return (
    <div style={{ background: '#ffffff', color: '#0f172a', minHeight: '100vh', fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
      <PortfolioNavbar />
      
      {/* Hero Section */}
      <section style={{ paddingTop: '160px', paddingBottom: '80px', background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
        <div style={{ maxWidth: '1240px', margin: '0 auto', padding: '0 24px' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontFamily: "'JetBrains Mono', monospace", fontSize: '0.75rem', fontWeight: '700', color: '#4f46e5', textTransform: 'uppercase', letterSpacing: '2px', marginBottom: '20px' }}>
            Case Study
          </div>
          <h1 style={{ fontSize: 'clamp(2.5rem, 5vw, 4rem)', fontWeight: '800', lineHeight: '1.1', color: '#0f172a', letterSpacing: '-2px', marginBottom: '24px' }}>
            RhinoKhata: Building a modern LMS for tech careers
          </h1>
          <p style={{ fontSize: '1.2rem', color: '#475569', lineHeight: '1.8', maxWidth: '800px', marginBottom: '40px' }}>
            How we built an interactive online learning ecosystem connecting Nepalese students with world-class instructors, live mentorship channels, and automated certification workflows.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '24px', borderTop: '1px solid #e2e8f0', paddingTop: '32px' }} className="case-study-meta-grid">
            <div>
              <div style={{ fontSize: '0.75rem', color: '#64748b', fontFamily: 'monospace', textTransform: 'uppercase', marginBottom: '4px' }}>Client</div>
              <div style={{ fontSize: '#0f172a', fontWeight: '700' }}>Peak Learning Labs</div>
            </div>
            <div>
              <div style={{ fontSize: '0.75rem', color: '#64748b', fontFamily: 'monospace', textTransform: 'uppercase', marginBottom: '4px' }}>Services</div>
              <div style={{ fontSize: '#0f172a', fontWeight: '700' }}>React, WebRTC, Node.js, UX Design</div>
            </div>
            <div>
              <div style={{ fontSize: '0.75rem', color: '#64748b', fontFamily: 'monospace', textTransform: 'uppercase', marginBottom: '4px' }}>Industries</div>
              <div style={{ fontSize: '#0f172a', fontWeight: '700' }}>EdTech, E-Learning</div>
            </div>
            <div>
              <div style={{ fontSize: '0.75rem', color: '#64748b', fontFamily: 'monospace', textTransform: 'uppercase', marginBottom: '4px' }}>Launch Date</div>
              <div style={{ fontSize: '#0f172a', fontWeight: '700' }}>November 2025</div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Image */}
      <section style={{ padding: '60px 0' }}>
        <div style={{ maxWidth: '1240px', margin: '0 auto', padding: '0 24px' }}>
          <div style={{ position: 'relative', width: '100%', height: '500px', borderRadius: '24px', overflow: 'hidden', border: '1px solid #e2e8f0', boxShadow: '0 20px 40px rgba(0,0,0,0.03)' }}>
            <Image src="/rhinokhata_academy_mockup.png" alt="RhinoKhata Learning Management System Showcase" fill style={{ objectFit: 'cover' }} priority />
          </div>
        </div>
      </section>

      {/* Narrative Section */}
      <section style={{ padding: '80px 0' }}>
        <div style={{ maxWidth: '900px', margin: '0 auto', padding: '0 24px' }}>
          <h2 style={{ fontSize: '2rem', fontWeight: '800', color: '#0f172a', letterSpacing: '-1px', marginBottom: '20px' }}>
            The Challenge
          </h2>
          <p style={{ fontSize: '1rem', color: '#475569', lineHeight: '1.8', marginBottom: '32px' }}>
            Although many platforms offer online IT courses, they lack structured localized mentorship, active peer learning spaces, and local job matching pipelines specifically for Nepal. Students often struggle to finish self-paced courses. Peak Learning Labs wanted to launch a platform that resolves this by offering cohort-based, live interactive courses with real-time video classrooms, instant assignment submission feedback, and career counseling options.
          </p>

          <h2 style={{ fontSize: '2rem', fontWeight: '800', color: '#0f172a', letterSpacing: '-1px', marginBottom: '20px' }}>
            Our Solution
          </h2>
          <p style={{ fontSize: '1rem', color: '#475569', lineHeight: '1.8', marginBottom: '32px' }}>
            We created a bespoke Learning Management System (LMS) with high-performance WebRTC integrations for live classroom streams. The platform includes interactive dashboards for student progress tracking, live chat and forum boards for cohort communication, an assignment grading interface for instructors, and automated certificate generation using secure PDF encryption templates.
          </p>

          <blockquote style={{ borderLeft: '4px solid #6366f1', paddingLeft: '24px', margin: '40px 0', fontStyle: 'italic', fontSize: '1.1rem', color: '#4f46e5', fontWeight: '500' }}>
            &ldquo;Building a high-concurrency video platform that is light enough to run cleanly on standard 4G mobile connections in Nepal was our biggest engineering achievement.&rdquo;
          </blockquote>

          <h2 style={{ fontSize: '2rem', fontWeight: '800', color: '#0f172a', letterSpacing: '-1px', marginBottom: '20px' }}>
            The Results
          </h2>
          <p style={{ fontSize: '1rem', color: '#475569', lineHeight: '1.8', marginBottom: '40px' }}>
            Since deploying, RhinoKhata has registered over 500 active learners, hosted dozens of live technical cohorts, and successfully placed 40+ software developers and design specialists in active engineering roles.
          </p>

          <a href="https://rhinokhata.academy/" target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: '#0f172a', color: 'white', padding: '14px 28px', borderRadius: '100px', fontWeight: '700', textDecoration: 'none', transition: 'background 0.2s' }}>
            Visit Academy Platform
          </a>
        </div>
      </section>

      <PortfolioFooter />

      <style>{`
        @media (max-width: 768px) {
          .case-study-meta-grid {
            grid-template-columns: 1fr 1fr !important;
            gap: 20px !important;
          }
        }
      `}</style>
    </div>
  );
}
