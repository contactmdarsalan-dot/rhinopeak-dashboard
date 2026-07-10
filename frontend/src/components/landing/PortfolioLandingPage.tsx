'use client';

import { PortfolioNavbar } from './PortfolioNavbar';
import { PortfolioHero } from './PortfolioHero';
import { PortfolioStats } from './PortfolioStats';
import { PortfolioProjects } from './PortfolioProjects';
import { PortfolioServices } from './PortfolioServices';
import { PortfolioTechStack } from './PortfolioTechStack';
import { PortfolioWorkflow } from './PortfolioWorkflow';
import { PortfolioProcess } from './PortfolioProcess';
import { PortfolioAbout } from './PortfolioAbout';
import { PortfolioTestimonials } from './PortfolioTestimonials';
import { PortfolioFAQ } from './PortfolioFAQ';
import { PortfolioContact } from './PortfolioContact';
import { PortfolioFooter } from './PortfolioFooter';

export function PortfolioLandingPage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Corporation',
    'name': 'RhinoKhata Pvt. Ltd.',
    'alternateName': 'RhinoKhata',
    'url': 'https://rhinokhata.com',
    'logo': 'https://rhinokhata.com/rhinokhata_white.png',
    'description': 'Kathmandu-based software engineering studio building modern digital platforms, custom SaaS applications, and e-learning platforms.',
    'address': {
      '@type': 'PostalAddress',
      'addressLocality': 'Kathmandu',
      'addressCountry': 'NP',
    },
    'sameAs': [
      'https://www.linkedin.com/company/rhinokhata',
      'https://github.com/rhinokhata',
    ],
  };

  return (
    <div
      style={{
        background: '#ffffff',
        color: '#0f172a',
        minHeight: '100vh',
        fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
        overflowX: 'hidden',
      }}
    >
      {/* Schema.org structured data for Google SEO */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <PortfolioNavbar />
      <PortfolioHero />
      <PortfolioStats />
      <PortfolioProjects />
      <PortfolioServices />
      <PortfolioTechStack />
      <PortfolioWorkflow />
      <PortfolioProcess />
      <PortfolioAbout />
      <PortfolioTestimonials />
      <PortfolioFAQ />
      <PortfolioContact />
      <PortfolioFooter />
    </div>
  );
}
