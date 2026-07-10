'use client';

import { useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import { Factory, Cog, GitBranch, Route, ClipboardList, FlaskConical, Receipt, Truck, Calculator, BarChart3, ShieldCheck, PackageSearch, FileCheck, Cpu } from 'lucide-react';

const manufacturingModules = [
  {
    title: 'Work Centers',
    description: 'Manage machines, workstations, and production lines with capacity tracking. Assign shifts, monitor utilization, and optimize production flow.',
    icon: Cog,
    color: 'bg-blue-100 text-blue-600 group-hover:bg-blue-500 group-hover:text-white',
  },
  {
    title: 'Bill of Materials (BOM)',
    description: 'Multi-level BOM with version control, revision tracking, where-used reports, and cost roll-ups from raw materials to finished goods.',
    icon: GitBranch,
    color: 'bg-emerald-100 text-emerald-600 group-hover:bg-emerald-500 group-hover:text-white',
  },
  {
    title: 'Routings',
    description: 'Define sequenced operations with setup, run, and queue times per work center. Attach standard labor and machine time estimates.',
    icon: Route,
    color: 'bg-purple-100 text-purple-600 group-hover:bg-purple-500 group-hover:text-white',
  },
  {
    title: 'Work Orders',
    description: 'Create and track production orders with scheduling, priorities, status tracking, and operation-level progress monitoring.',
    icon: ClipboardList,
    color: 'bg-amber-100 text-amber-600 group-hover:bg-amber-500 group-hover:text-white',
  },
  {
    title: 'Batch Records (BMR)',
    description: 'Digital batch manufacturing records with raw material traceability, operator sign-offs, IPC controls, and QA release workflows.',
    icon: FlaskConical,
    color: 'bg-rose-100 text-rose-600 group-hover:bg-rose-500 group-hover:text-white',
  },
  {
    title: 'Standard Cost Cards',
    description: 'Standard costing with direct materials, labor, variable and fixed overhead breakdown. Track PPV and landed costs per product.',
    icon: Calculator,
    color: 'bg-cyan-100 text-cyan-600 group-hover:bg-cyan-500 group-hover:text-white',
  },
  {
    title: 'Goods Receipt Notes (GRN)',
    description: 'GRN with inspection workflow, quality checks, and 3-way matching against purchase orders for accurate inventory tracking.',
    icon: Receipt,
    color: 'bg-teal-100 text-teal-600 group-hover:bg-teal-500 group-hover:text-white',
  },
  {
    title: 'Goods Dispatch Notes (GDN)',
    description: 'GDN for customer dispatch and production material issue with batch traceability, serial tracking, and delivery verification.',
    icon: Truck,
    color: 'bg-orange-100 text-orange-600 group-hover:bg-orange-500 group-hover:text-white',
  },
  {
    title: 'MRP Planning',
    description: 'Time-phased netting engine, capacity planning, purchase requisition generation, and multi-level BOM explosion for supply chain optimization.',
    icon: BarChart3,
    color: 'bg-indigo-100 text-indigo-600 group-hover:bg-indigo-500 group-hover:text-white',
  },
  {
    title: 'OEE & KPI Dashboard',
    description: 'Overall Equipment Effectiveness tracking, yield analysis, downtime logging, shift records, and production KPIs for data-driven decisions.',
    icon: Factory,
    color: 'bg-sky-100 text-sky-600 group-hover:bg-sky-500 group-hover:text-white',
  },
  {
    title: 'Quality Management (QMS)',
    description: 'NCR management, CAPA workflows, inspection plans, audit trails, and compliance dashboards for ISO/GMP standards.',
    icon: ShieldCheck,
    color: 'bg-green-100 text-green-600 group-hover:bg-green-500 group-hover:text-white',
  },
  {
    title: 'Procurement',
    description: 'Purchase orders, supplier evaluation, procurement analytics, and automated PO generation from MRP requisitions.',
    icon: PackageSearch,
    color: 'bg-violet-100 text-violet-600 group-hover:bg-violet-500 group-hover:text-white',
  },
  {
    title: 'ISO/GMP Compliance',
    description: 'Document control, e-signatures, compliance checklists, audit management, SOPs, and regulatory documentation for certification readiness.',
    icon: FileCheck,
    color: 'bg-pink-100 text-pink-600 group-hover:bg-pink-500 group-hover:text-white',
  },
  {
    title: 'IoT & Machine Monitoring',
    description: 'Machine registration, sensor integration, production counters, real-time monitoring dashboard, and OEE data collection from connected equipment.',
    icon: Cpu,
    color: 'bg-slate-100 text-slate-600 group-hover:bg-slate-500 group-hover:text-white',
  },
];

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.06 },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] as const },
  },
};

export function ManufacturingFeaturesSection() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(sectionRef, { once: true, margin: '-60px' });

  return (
    <section className="bg-gradient-to-b from-white to-brand-green-50/30 py-24">
      <div className="max-w-7xl mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 40 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          className="flex flex-col items-center mb-16"
        >
          <span className="inline-flex items-center px-4 py-1.5 rounded-full text-sm font-semibold bg-brand-green-100 text-brand-green-900 border border-brand-green-100/60 mb-6">
            Manufacturing ERP
          </span>
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold text-gray-950 text-center mb-6 max-w-4xl mx-auto tracking-[-0.5px]">
            Full-spectrum manufacturing control
          </h2>
          <p className="text-gray-800 text-lg text-center max-w-3xl mx-auto">
            From production planning and batch execution to quality compliance and IoT monitoring —
            RhinoKhata&apos;s Manufacturing ERP module covers every phase of the production lifecycle.
          </p>
        </motion.div>

        <motion.div
          ref={sectionRef}
          variants={containerVariants}
          initial="hidden"
          animate={isInView ? 'visible' : 'hidden'}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5"
        >
          {manufacturingModules.map((module) => (
            <motion.div
              key={module.title}
              variants={cardVariants}
              className="group bg-white rounded-[1.25rem] p-5 border border-gray-100/80 shadow-[0_2px_12px_rgba(11,70,53,0.02)] hover:shadow-[0_12px_32px_rgba(11,70,53,0.06)] hover:-translate-y-1 transition-all duration-300 flex flex-col"
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 transition-all duration-300 ${module.color}`}>
                <module.icon size={20} />
              </div>
              <h3 className="text-sm font-semibold text-gray-950 mb-2">
                {module.title}
              </h3>
              <p className="text-xs text-gray-600 leading-relaxed flex-grow">
                {module.description}
              </p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}