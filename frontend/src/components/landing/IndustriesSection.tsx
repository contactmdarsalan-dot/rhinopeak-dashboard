'use client';

import { useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import { Factory, Hotel, Pill, Rocket, ShoppingBag, Truck, UtensilsCrossed, Wheat } from 'lucide-react';

const iconMap: Record<string, React.ReactNode> = {
  'Manufacturing & Production': <Factory size={24} />,
  'Retail & Wholesale': <ShoppingBag size={24} />,
  'Dairy & Agriculture': <Wheat size={24} />,
  'Food & Beverage': <UtensilsCrossed size={24} />,
  'Pharmaceuticals': <Pill size={24} />,
  'Hospitality & Hotels': <Hotel size={24} />,
  'Trading & Distribution': <Truck size={24} />,
  'SMEs & Startups': <Rocket size={24} />,
};

const industries = [
  {
    title: 'Manufacturing & Production',
    description:
      'From BOM management and work orders to MRP netting and OEE dashboards — manufacturers get full production planning, execution, and costing in one system.',
    icon: null,
    tags: ['Work Centers', 'BOM', 'Work Orders', 'MRP', 'OEE', 'Batch Records'],
  },
  {
    title: 'Retail & Wholesale',
    description:
      'Track inventory, manage sales, oversee multiple store locations, and generate invoices — all from one real-time dashboard designed for busy shop floors.',
    icon: null,
    tags: ['Sales', 'Inventory', 'Invoicing', 'Multi-store', 'CRM'],
  },
  {
    title: 'Dairy & Agriculture',
    description:
      'Manage perishable stock with batch tracking, expiry monitoring, and FIFO valuation. Handle daily procurement from suppliers and distribution to customers.',
    icon: null,
    tags: ['Batch Tracking', 'Expiry Alerts', 'FIFO', 'Supplier Mgmt'],
  },
  {
    title: 'Food & Beverage',
    description:
      'Ensure quality compliance with batch manufacturing records, IPC checks, QA release workflows, and ISO/GMP-ready documentation for audits.',
    icon: null,
    tags: ['BMR', 'IPC', 'QA Release', 'COA', 'ISO/GMP'],
  },
  {
    title: 'Pharmaceuticals',
    description:
      'Stay compliant with IRD rules, manage batch genealogy, lot traceability, standard cost cards, and audit-ready quality management systems.',
    icon: null,
    tags: ['IRD Compliance', 'Batch Genealogy', 'Cost Cards', 'QMS'],
  },
  {
    title: 'Hospitality & Hotels',
    description:
      'Manage restaurant and hotel operations — track daily sales, vendor purchases, staff expenses, and generate bills with Nepal VAT compliance.',
    icon: null,
    tags: ['Sales Tracking', 'Purchases', 'VAT Billing', 'Staff Mgmt'],
  },
  {
    title: 'Trading & Distribution',
    description:
      'Track goods across warehouses, manage purchase orders, sales orders, stock transfers, and get real-time visibility into your supply chain.',
    icon: null,
    tags: ['PO/SO', 'Stock Transfer', 'Warehouse', 'Supply Chain'],
  },
  {
    title: 'SMEs & Startups',
    description:
      'One affordable platform that grows with you. Start with core accounting and sales, then unlock manufacturing, team roles, and advanced analytics as you scale.',
    icon: null,
    tags: ['Accounting', 'Sales', 'Inventory', 'Team Roles', 'Analytics'],
  },
];

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08 },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 30 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] as const },
  },
};

export function IndustriesSection() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(sectionRef, { once: true, margin: '-80px' });

  return (
    <section className="max-w-7xl mx-auto px-4 py-24">
      <motion.div
        ref={sectionRef}
        initial={{ opacity: 0, y: 40 }}
        animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 40 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
        className="flex flex-col items-center mb-16"
      >
        <span className="inline-flex items-center px-4 py-1.5 rounded-full text-sm font-semibold bg-brand-green-100 text-brand-green-900 border border-brand-green-100/60 mb-6">
          Industries
        </span>
        <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold text-gray-950 text-center mb-6 max-w-4xl mx-auto tracking-[-0.5px]">
          Built for the industries that power Nepal
        </h2>
        <p className="text-gray-800 text-lg text-center max-w-3xl mx-auto">
          RhinoKhata is designed for how Nepali businesses actually work — from
          small retail shops to full-scale manufacturing operations.
        </p>
      </motion.div>

      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate={isInView ? 'visible' : 'hidden'}
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
      >
        {industries.map((industry) => (
          <motion.div
            key={industry.title}
            variants={cardVariants}
            className="group bg-white rounded-[1.5rem] p-6 border border-gray-100/80 shadow-[0_4px_20px_rgba(11,70,53,0.02)] hover:shadow-[0_16px_40px_rgba(11,70,53,0.06)] hover:-translate-y-1.5 transition-all duration-300 flex flex-col"
          >
            <div className="w-12 h-12 rounded-xl bg-brand-green-100 text-brand-green-600 flex items-center justify-center mb-4 group-hover:bg-brand-green-500 group-hover:text-white transition-all duration-300">
              {iconMap[industry.title] || null}
            </div>
            <h3 className="text-lg font-semibold text-gray-950 mb-3">
              {industry.title}
            </h3>
            <p className="text-sm text-gray-600 leading-relaxed mb-4 flex-grow">
              {industry.description}
            </p>
            <div className="flex flex-wrap gap-2">
              {industry.tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-medium bg-gray-50 text-gray-600 border border-gray-100"
                >
                  {tag}
                </span>
              ))}
            </div>
          </motion.div>
        ))}
      </motion.div>
    </section>
  );
}
