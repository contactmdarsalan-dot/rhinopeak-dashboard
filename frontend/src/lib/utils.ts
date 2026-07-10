import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { Supplier, Party } from './domain';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(value: number, currency = 'NPR'): string {
  return new Intl.NumberFormat('en-NP', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-US').format(value);
}

export function formatPercent(value: number): string {
  return `${value >= 0 ? '+' : ''}${value.toFixed(1)}%`;
}

export function formatCompactCurrency(value: number): string {
  if (Math.abs(value) >= 1000000) return `NPR ${(value / 1000000).toFixed(1)}M`;
  if (Math.abs(value) >= 1000) return `NPR ${(value / 1000).toFixed(0)}K`;
  return formatCurrency(value);
}

export function toTitleCase(value: string): string {
  return value.replace(/\w\S*/g, (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase());
}

export function toCsv<T extends Record<string, unknown>>(rows: T[], headers?: Record<string, string>): string {
  if (!rows.length) return '';
  const keys = Object.keys(rows[0]);
  const headerNames = headers ? keys.map((key) => headers[key] ?? key) : keys;
  const escape = (value: unknown) => {
    const text = String(value ?? '');
    if (/[",\n]/.test(text)) return `"${text.replaceAll('"', '""')}"`;
    return text;
  };

  return [
    headerNames.join(','),
    ...rows.map((row) => keys.map((key) => escape(row[key])).join(',')),
  ].join('\n');
}

export function downloadTextFile(filename: string, content: string, type = 'text/plain;charset=utf-8'): void {
  if (typeof window === 'undefined') return;
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function downloadCsv<T extends Record<string, unknown>>(filename: string, rows: T[], headers?: Record<string, string>): void {
  downloadTextFile(filename, toCsv(rows, headers), 'text/csv;charset=utf-8');
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(email: string): string | null {
  if (!email.trim()) return 'Email is required';
  if (!EMAIL_RE.test(email.trim())) return 'Enter a valid email address';
  return null;
}

export function safeDate(value: string): Date {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? new Date() : date;
}

export function daysBetween(start: string, end: string): number {
  const ms = safeDate(end).getTime() - safeDate(start).getTime();
  return Math.max(1, Math.ceil(ms / (1000 * 60 * 60 * 24)));
}

export interface MergedSupplier {
  id: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  pan: string;
  contactPerson: string;
  payableBalance: number;
  notes: string;
  createdAt: string;
  isParty: boolean;
}

export function mergeSuppliers(suppliers: Supplier[], parties: Party[]): MergedSupplier[] {
  const supNames = new Set(suppliers.map((s) => s.name.toLowerCase()));
  const partySups = parties
    .filter((p) => (p.type === 'Supplier' || p.type === 'Both') && !supNames.has(p.name.toLowerCase()))
    .map((p) => ({
      id: p.id,
      name: p.name,
      phone: p.phone,
      email: p.email,
      address: p.address,
      pan: p.pan,
      contactPerson: '',
      payableBalance: 0,
      notes: p.notes,
      createdAt: p.createdAt || '',
      isParty: true,
    }));

  return [
    ...suppliers.map((s) => ({
      ...s,
      isParty: false as const,
    })),
    ...partySups,
  ];
}
