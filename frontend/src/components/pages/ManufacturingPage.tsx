'use client';
import { useAppStore } from '@/lib/store';
import { uiText } from '@/lib/i18n';
import { sp, br, fs } from '@/lib/layout';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import {
  Factory, Package, GitBranch, ClipboardList, FileSpreadsheet,
  DollarSign, Truck, PackageOpen, ArrowUpDown, Plus, BarChart3,
  FileText, Shield, Activity,
} from 'lucide-react';

interface ModuleCard {
  id: string;
  titleKey: string;
  descKey: string;
  icon: React.ElementType;
  href: string;
  color: string;
}

const modules: ModuleCard[] = [
  {
    id: 'work-centers',
    titleKey: 'Work Centers',
    descKey: 'Manage machines, workstations, and production lines with capacity tracking.',
    icon: Factory,
    href: '/manufacturing/work-centers',
    color: 'var(--accent)',
  },
  {
    id: 'boms',
    titleKey: 'Bill of Materials',
    descKey: 'Multi-level BOM with version control, revision tracking, and where-used reports.',
    icon: GitBranch,
    href: '/manufacturing/boms',
    color: 'var(--success)',
  },
  {
    id: 'routings',
    titleKey: 'Routings',
    descKey: 'Define sequenced operations with setup, run, and queue times per work center.',
    icon: ArrowUpDown,
    href: '/manufacturing/routings',
    color: 'var(--warning)',
  },
  {
    id: 'work-orders',
    titleKey: 'Work Orders',
    descKey: 'Create and track production orders with scheduling, priorities, and status.',
    icon: ClipboardList,
    href: '/manufacturing/work-orders',
    color: 'var(--danger)',
  },
  {
    id: 'batch-records',
    titleKey: 'Batch Records (BMR)',
    descKey: 'Digital batch manufacturing records with raw materials, sign-offs, IPCs, and QA release.',
    icon: FileSpreadsheet,
    href: '/manufacturing/batch-records',
    color: 'var(--accent)',
  },
  {
    id: 'standard-cost-cards',
    titleKey: 'Standard Cost Cards',
    descKey: 'Standard costing with direct materials, labor, variable, and fixed overhead breakdown.',
    icon: DollarSign,
    href: '/manufacturing/standard-cost-cards',
    color: 'var(--info)',
  },
  {
    id: 'grns',
    titleKey: 'Goods Receipt Notes',
    descKey: 'GRN with inspection workflow, quality checks, and 3-way matching against POs.',
    icon: PackageOpen,
    href: '/manufacturing/grns',
    color: 'var(--warning)',
  },
  {
    id: 'gdns',
    titleKey: 'Goods Dispatch Notes',
    descKey: 'GDN for customer dispatch and production material issue with tracking.',
    icon: Truck,
    href: '/manufacturing/gdns',
    color: 'var(--success)',
  },
  {
    id: 'costing-mrp',
    titleKey: 'Costing & MRP',
    descKey: 'Standard cost cards, PPV dashboard, MRP netting engine, and landed cost tracking.',
    icon: DollarSign,
    href: '/manufacturing/standard-cost-cards',
    color: 'var(--info)',
  },
  {
    id: 'oee-kpi',
    titleKey: 'OEE & KPI Dashboard',
    descKey: 'Overall Equipment Effectiveness, yield tracking, downtime analysis, and production KPIs.',
    icon: BarChart3,
    href: '/manufacturing/oee-kpi',
    color: 'var(--warning)',
  },
  {
    id: 'ird-compliance',
    titleKey: 'IRD Compliance',
    descKey: 'Nepal VAT, TDS, and tax compliance for manufacturing operations.',
    icon: FileText,
    href: '/manufacturing/ird-compliance',
    color: 'var(--success)',
  },
  {
    id: 'approval-workflow',
    titleKey: 'Approval Workflow',
    descKey: 'Multi-authorization approval system for manufacturing documents.',
    icon: Shield,
    href: '/manufacturing/approval-workflow',
    color: 'var(--accent)',
  },
  {
    id: 'costing-engine',
    titleKey: 'Costing Engine',
    descKey: 'Marginal costing, absorption costing, variance analysis, and break-even analysis.',
    icon: BarChart3,
    href: '/manufacturing/costing-engine',
    color: 'var(--warning)',
  },
  {
    id: 'mrp',
    titleKey: 'MRP Planning',
    descKey: 'Material requirements planning, capacity planning, and purchase requisition generation.',
    icon: GitBranch,
    href: '/manufacturing/mrp',
    color: 'var(--success)',
  },
  {
    id: 'production-bi',
    titleKey: 'Production BI',
    descKey: 'Production KPIs, trend analysis, capacity utilization, and performance dashboards.',
    icon: BarChart3,
    href: '/manufacturing/production-bi',
    color: 'var(--info)',
  },
  {
    id: 'qms',
    titleKey: 'Quality Management',
    descKey: 'Non-conformance reports, CAPA, inspection plans, and quality dashboards.',
    icon: Shield,
    href: '/manufacturing/qms',
    color: 'var(--danger)',
  },
  {
    id: 'procurement',
    titleKey: 'Procurement',
    descKey: 'Purchase orders, supplier management, and procurement analytics.',
    icon: Truck,
    href: '/manufacturing/procurement',
    color: 'var(--info)',
  },
  {
    id: 'iso-compliance',
    titleKey: 'ISO/GMP Compliance',
    descKey: 'Document control, e-signatures, compliance checklists, and audit management.',
    icon: Shield,
    href: '/manufacturing/iso-compliance',
    color: 'var(--accent)',
  },
  {
    id: 'iot-dashboard',
    titleKey: 'IoT & Machines',
    descKey: 'Machine monitoring, sensor data, production counters, and real-time dashboards.',
    icon: Activity,
    href: '/manufacturing/iot-dashboard',
    color: 'var(--warning)',
  },
];

export function ManufacturingPage() {
  const { settings, hasPermission } = useAppStore();
  const t = (k: string) => uiText(settings.language, k);
  const canManage = hasPermission('manufacturing.view');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: sp.xl, flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ color: 'var(--text-primary)', fontSize: fs['4xl'], fontWeight: 700, margin: 0 }}>
            {t('Manufacturing ERP')}
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: fs.lg, margin: '4px 0 0' }}>
            {t('Production planning, execution, and costing for manufacturers outgrowing Tally')}
          </p>
        </div>
        {}
      </div>

      {/* Phase badge */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: sp.md,
        padding: `${sp.xl}px ${sp['2xl']}px`,
        background: 'var(--accent-glow)',
        border: '1px solid color-mix(in srgb, var(--accent) 20%, transparent)',
        borderRadius: br['2xl'],
      }}>
        <Package size={20} style={{ color: 'var(--accent)' }} />
        <div>
          <p style={{ color: 'var(--text-primary)', fontSize: fs.lg, fontWeight: 700, margin: 0 }}>
            {t('Phases 1–9: Production, Costing, Quality & Analytics')}
          </p>
          <p style={{ color: 'var(--text-secondary)', fontSize: fs.sm, margin: '2px 0 0' }}>
            {t('All modules active: Work Centers, BOM, Routings, Work Orders, BMR, Standard Cost Cards, GRN/GDN, MRP, OEE/KPI, IRD Compliance')}
          </p>
        </div>
      </div>

      {/* Module Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
        gap: sp.xl,
      }}>
        {modules.map((mod) => {
          const Icon = mod.icon;
          return (
            <Link
              key={mod.id}
              href={mod.href}
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: sp.lg,
                padding: `${sp['2xl']}px`,
                background: 'var(--bg-card)',
                border: '1px solid var(--border)',
                borderRadius: br['2xl'],
                textDecoration: 'none',
                transition: 'all 0.2s ease',
                boxShadow: 'var(--shadow-soft)',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = mod.color;
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 8px 24px rgba(0,0,0,0.08)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = 'var(--border)';
                e.currentTarget.style.transform = 'none';
                e.currentTarget.style.boxShadow = 'var(--shadow-soft)';
              }}
            >
              <div style={{
                width: 44,
                height: 44,
                borderRadius: br.xl,
                background: `color-mix(in srgb, ${mod.color} 12%, transparent)`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: mod.color,
              }}>
                <Icon size={22} />
              </div>
              <div>
                <h3 style={{ color: 'var(--text-primary)', fontSize: fs.xl, fontWeight: 700, margin: 0 }}>
                  {t(mod.titleKey)}
                </h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: fs.sm, margin: '4px 0 0', lineHeight: 1.5 }}>
                  {t(mod.descKey)}
                </p>
              </div>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: sp.sm,
                color: mod.color,
                fontSize: fs.sm,
                fontWeight: 600,
                marginTop: 'auto',
              }}>
                <Plus size={14} />
                <span>{t('Open Module')}</span>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Info footer */}
      <div style={{
        padding: `${sp.xl}px ${sp['2xl']}px`,
        background: 'var(--bg-card)',
        border: '1px solid var(--border)',
        borderRadius: br['2xl'],
        display: 'flex',
        flexDirection: 'column',
        gap: sp.md,
      }}>
        <p style={{ color: 'var(--text-primary)', fontSize: fs.xl, fontWeight: 700, margin: 0 }}>
          {t('What is Manufacturing ERP?')}
        </p>
        <p style={{ color: 'var(--text-secondary)', fontSize: fs.lg, margin: 0, lineHeight: 1.6 }}>
          {t('This module extends RhinoKhata with full manufacturing capabilities. Use it to manage production planning, material requirements, batch manufacturing records, standard costing (marginal & absorption), goods receipt/dispatch with inspection, and quality management. Built for Nepali manufacturers outgrowing Tally Prime.')}
        </p>
        <div style={{ display: 'flex', gap: sp.xl, flexWrap: 'wrap', marginTop: sp.sm }}>
          {['Multi-level BOM', 'Work Orders', 'Batch Cards (BMR)', 'Standard Cost Cards', 'Marginal & Absorption Costing', 'GRN with Inspection', 'GDN for Dispatch', 'IRD Compliance'].map(label => (
            <span key={label} style={{ fontSize: fs.md, fontWeight: 600, color: 'var(--accent)', padding: '4px 12px', borderRadius: 8, background: 'color-mix(in srgb, var(--accent) 8%, transparent)', border: '1px solid color-mix(in srgb, var(--accent) 20%, transparent)' }}>
              {t(label)}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
