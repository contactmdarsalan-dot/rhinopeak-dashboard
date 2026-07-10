'use client';

import { PortfolioNavbar } from '@/components/landing/PortfolioNavbar';
import { PortfolioFooter } from '@/components/landing/PortfolioFooter';
import Image from 'next/image';

export default function RhinoKhataCaseStudy() {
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
            RhinoKhata: Reimagining business intelligence for Nepal
          </h1>
          <p style={{ fontSize: '1.2rem', color: '#475569', lineHeight: '1.8', maxWidth: '800px', marginBottom: '40px' }}>
            How we built a highly available, multi-tenant SaaS accounting & billing platform that replaces traditional paper ledgers and messy spreadsheets for SMEs across Nepal.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '24px', borderTop: '1px solid #e2e8f0', paddingTop: '32px' }} className="case-study-meta-grid">
            <div>
              <div style={{ fontSize: '0.75rem', color: '#64748b', fontFamily: 'monospace', textTransform: 'uppercase', marginBottom: '4px' }}>Client</div>
              <div style={{ fontSize: '#0f172a', fontWeight: '700' }}>RhinoKhata Cloud</div>
            </div>
            <div>
              <div style={{ fontSize: '0.75rem', color: '#64748b', fontFamily: 'monospace', textTransform: 'uppercase', marginBottom: '4px' }}>Services</div>
              <div style={{ fontSize: '#0f172a', fontWeight: '700' }}>Product Design, Full-Stack, PWA</div>
            </div>
            <div>
              <div style={{ fontSize: '0.75rem', color: '#64748b', fontFamily: 'monospace', textTransform: 'uppercase', marginBottom: '4px' }}>Industries</div>
              <div style={{ fontSize: '#0f172a', fontWeight: '700' }}>FinTech, SaaS, Retail</div>
            </div>
            <div>
              <div style={{ fontSize: '0.75rem', color: '#64748b', fontFamily: 'monospace', textTransform: 'uppercase', marginBottom: '4px' }}>Launch Date</div>
              <div style={{ fontSize: '#0f172a', fontWeight: '700' }}>January 2026</div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Image */}
      <section style={{ padding: '60px 0' }}>
        <div style={{ maxWidth: '1240px', margin: '0 auto', padding: '0 24px' }}>
          <div style={{ position: 'relative', width: '100%', height: '500px', borderRadius: '24px', overflow: 'hidden', border: '1px solid #e2e8f0', boxShadow: '0 20px 40px rgba(0,0,0,0.03)' }}>
            <Image src="/rhinokhata_mockup.png" alt="RhinoKhata Product Dashboard Case Study Showcase" fill style={{ objectFit: 'cover' }} priority />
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
            SMEs in Nepal have long relied on physical registers (Khatas) or standard spreadsheets to record business transactions, manage stock levels, and track outstanding vendor invoices. This manual approach results in stock discrepancies, lost transaction histories, and end-of-month reporting delays. Our goal was to create a modern, reliable, and localized digital system that works seamlessly across desktops and mobile devices — even on slow network connections.
          </p>

          <h2 style={{ fontSize: '2rem', fontWeight: '800', color: '#0f172a', letterSpacing: '-1px', marginBottom: '20px' }}>
            Our Solution
          </h2>
          <p style={{ fontSize: '1rem', color: '#475569', lineHeight: '1.8', marginBottom: '32px' }}>
            We engineered RhinoKhata from the ground up utilizing a modern, asynchronous Next.js frontend and a lightweight FastAPI Python backend. Key components of the system include a real-time sales ledger, smart inventory tracker with automated low-stock warnings, multi-currency support, and localized tax compliances (including VAT and IRD Annex formats).
          </p>

          <blockquote style={{ borderLeft: '4px solid #6366f1', paddingLeft: '24px', margin: '40px 0', fontStyle: 'italic', fontSize: '1.1rem', color: '#4f46e5', fontWeight: '500' }}>
            &ldquo;RhinoKhata has allowed our retail store branches to sync inventory levels automatically, saving us over 20 hours of manual catalog auditing every month.&rdquo;
          </blockquote>

          <h2 style={{ fontSize: '2rem', fontWeight: '800', color: '#0f172a', letterSpacing: '-1px', marginBottom: '20px' }}>
            The Results
          </h2>
          <p style={{ fontSize: '1rem', color: '#475569', lineHeight: '1.8', marginBottom: '40px' }}>
            Since launch, RhinoKhata has onboarded dozens of businesses across Kathmandu, Pokhara, and Lalitpur, managing thousands of active catalog SKU points and processing millions of Nepalese Rupees in monthly transaction values with 99.99% system uptime.
          </p>

          <a href="https://rhinokhata.cloud/" target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: '#0f172a', color: 'white', padding: '14px 28px', borderRadius: '100px', fontWeight: '700', textDecoration: 'none', transition: 'background 0.2s' }}>
            Visit Live Platform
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
