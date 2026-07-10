import type { LucideIcon } from 'lucide-react';
import {
  Banknote,
  Building2,
  Flag,
  LayoutDashboard,
  LifeBuoy,
  Settings,
  UserCog,
  ContactRound,
} from 'lucide-react';
import type { FeatureFlag, PlatformOrgStatus, PlanType, SupportPriority, SupportTicket } from '@/lib/domain';
import type { SubscriptionInquiry } from '@/lib/api';

export type PortalSection = 'overview' | 'tenants' | 'subscriptions' | 'plans' | 'admins' | 'support' | 'features' | 'settings';
export type BadgeTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'accent';

export type InquiryStatus = SubscriptionInquiry['status'];

export const orgStatuses: Array<'All' | PlatformOrgStatus> = ['All', 'Active', 'Trial', 'At Risk', 'Suspended', 'Expired'];
export const planOptions: PlanType[] = ['free', 'professional', 'enterprise'];
export const inquiryStatuses: Array<'All' | InquiryStatus> = ['All', 'New', 'Contacted', 'Follow-up', 'Won', 'Paid', 'Active'];
export const adminRoleOptions: Array<'Super Admin' | 'Support Admin'> = ['Super Admin', 'Support Admin'];
export const adminStatusOptions: Array<'Active' | 'Invited' | 'Suspended'> = ['Active', 'Invited', 'Suspended'];
export const supportStatuses: Array<'All' | SupportTicket['status']> = ['All', 'Open', 'Watching', 'Resolved'];
export const supportPriorities: Array<'All' | SupportPriority> = ['All', 'Critical', 'High', 'Medium', 'Low'];
export const priorityOptions: SupportPriority[] = ['Critical', 'High', 'Medium', 'Low'];
export const featureAreaOptions: FeatureFlag['area'][] = ['Platform', 'Billing', 'Reports', 'Analytics', 'Security'];
export const featureRiskOptions: FeatureFlag['risk'][] = ['Low', 'Medium', 'High'];

export interface NavItem {
  id: PortalSection;
  label: string;
  icon: LucideIcon;
}

export const navItems: NavItem[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'tenants', label: 'Tenants', icon: Building2 },
  { id: 'subscriptions', label: 'Subscriptions', icon: ContactRound },
  { id: 'plans', label: 'Pricing Plans', icon: Banknote },
  { id: 'admins', label: 'Admins', icon: UserCog },
  { id: 'support', label: 'Support', icon: LifeBuoy },
  { id: 'features', label: 'Features', icon: Flag },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function inquiryTone(status: InquiryStatus): BadgeTone {
  if (status === 'New') return 'info';
  if (status === 'Contacted') return 'accent';
  if (status === 'Follow-up') return 'warning';
  if (status === 'Won') return 'success';
  if (status === 'Paid') return 'success';
  if (status === 'Active') return 'success';
  return 'neutral';
}

export function orgTone(status: PlatformOrgStatus): BadgeTone {
  if (status === 'Active') return 'success';
  if (status === 'Trial') return 'info';
  if (status === 'At Risk') return 'warning';
  return 'danger';
}

export function priorityTone(priority: SupportPriority): BadgeTone {
  if (priority === 'Critical') return 'danger';
  if (priority === 'High') return 'warning';
  if (priority === 'Medium') return 'info';
  return 'success';
}

export function ticketTone(status: SupportTicket['status']): BadgeTone {
  if (status === 'Resolved') return 'success';
  if (status === 'Watching') return 'warning';
  return 'info';
}

export function initials(value: string) {
  const parts = value.trim().split(/\s+/).filter(Boolean);
  return (parts[0]?.[0] ?? 'R') + (parts[1]?.[0] ?? 'P');
}

export function readableDate(value?: string) {
  if (!value) return 'Never';
  if (value === 'Never') return value;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}
