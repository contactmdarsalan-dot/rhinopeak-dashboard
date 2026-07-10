'use client';

import { Navbar } from './Navbar';
import { HeroSection } from './HeroSection';
import { BenefitsHeading } from './BenefitsHeading';
import { BenefitsGrid } from './BenefitsGrid';
import { ShowcaseSection } from './ShowcaseSection';
import { IndustriesSection } from './IndustriesSection';
import { FeaturesHeading } from './FeaturesHeading';
import { FeatureSection } from './FeatureSection';
import { ManufacturingFeaturesSection } from './ManufacturingFeaturesSection';
import { FAQSection } from './FAQSection';
import { PricingSection } from './PricingSection';
import { CTASection } from './CTASection';
import { DownloadAppsSection } from './DownloadAppsSection';
import { Footer } from './Footer';

const features = [
  {
    title: 'Real-Time Analytics',
    subtitle:
      'No more guessing — see exactly how your business is performing right now',
    description:
      'Track revenue, sales trends, and key metrics as they happen. RhinoKhata gives you a live overview of your business health so you can make informed decisions without waiting for end-of-month reports.',
    imageSrc: '/landing/images/feature-analytics.png',
    imageAlt:
      'Real-time analytics dashboard showing charts and performance metrics',
    className: 'pb-24 pt-16',
  },
  {
    title: 'Smart Sales Dashboard',
    subtitle:
      "See your team's performance at a glance and track every sale in seconds — no clutter, no confusion",
    description:
      'View your sales by day, week, or month, and manage transactions with ease. Monitor top products, track revenue by category, and keep your entire team in sync — without missing a single sale.',
    imageSrc: '/landing/images/feature-sales.png',
    imageAlt:
      'Smart sales dashboard showing calendar view and recent transactions',
    className: 'pb-24',
  },
  {
    title: 'Customer & Vendor Management',
    subtitle:
      'Deliver a consistent, personalised experience to every customer',
    description:
      'Keep detailed records of every customer and vendor. Track purchase history, contact details, outstanding balances, and preferences. Build stronger relationships by remembering what matters most.',
    imageSrc: '/landing/images/feature-customers.png',
    imageAlt:
      'Customer management interface showing profiles and purchase history',
  },
  {
    title: 'Automated Alerts & Reports',
    subtitle: 'Cut down surprises with helpful, automatic notifications',
    description:
      "RhinoKhata sends automated alerts for low stock, overdue payments, and key milestones straight to your dashboard — so you don't have to manually check everything. Reduce risk, save time on admin, and stay on top of your operations.",
    imageSrc: '/landing/images/feature-alerts.png',
    imageAlt:
      'Automated alerts system showing notifications and report previews',
    className: 'py-24',
  },
  {
    title: 'Inventory & Billing Management',
    subtitle: 'Flexible tracking that fits every product, category, and size',
    description:
      'RhinoKhata makes it easy to track stock levels, set reorder points, and manage pricing across your entire catalog. Create invoices, track payments, and generate billing reports — all from one place. Need to adjust pricing? Update it instantly with no fuss.',
    imageSrc: '/landing/images/feature-inventory.png',
    imageAlt:
      'Inventory management interface showing stock levels and billing',
    className: 'pb-24',
  },
];

export function LandingPage() {
  return (
    <div className="min-h-screen bg-white" style={{ colorScheme: 'only light' as unknown as React.CSSProperties['colorScheme'] }}>
      <Navbar />
      <HeroSection />
      <BenefitsHeading />
      <BenefitsGrid />
      <ShowcaseSection />
      <IndustriesSection />
      <div id="features">
        <FeaturesHeading />
        {features.map((feature) => (
          <FeatureSection key={feature.title} {...feature} />
        ))}
      </div>
      <ManufacturingFeaturesSection />
      <div id="faq">
        <FAQSection />
      </div>
      <div id="pricing">
        <PricingSection />
      </div>
      <DownloadAppsSection />
      <CTASection />
      <Footer className="!pt-64" />
    </div>
  );
}
