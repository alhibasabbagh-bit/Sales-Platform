export type ProjectId = string;

export type FilterCategory = 'all' | string;

export type MainView = 'showcase' | 'portal';

export type ModalTab = 'overview' | 'demos' | 'pricing';

export type DemoIconKey =
  | 'shirt'
  | 'dumbbell'
  | 'qr-code'
  | 'zap'
  | 'building'
  | 'presentation'
  | 'link';

export type ProjectIconKey =
  | 'shopping-bag'
  | 'utensils'
  | 'rocket'
  | 'globe'
  | 'graduation-cap'
  | 'megaphone'
  | 'video'
  | 'trending-up'
  | 'bot'
  | 'palette'
  | 'code'
  | 'briefcase'
  | 'package';

export interface ProjectDemo {
  id: string;
  title: string;
  desc: string;
  url: string;
  icon: DemoIconKey;
}

export type CurrencyCode = 'JOD' | 'USD';

export type BillingCycle = 'monthly' | 'annual' | 'lifetime';

export interface ProjectPackage {
  id: string;
  name: string;
  subtitle?: string;
  price: number;
  priceUsd?: number;
  currency?: CurrencyCode;
  billing: string;
  billingCycle?: BillingCycle;
  renewalNote?: string;
  renewalNoteUsd?: string;
  annualPaymentLabel?: string;
  commissionAmount: number;
  commissionNote?: string;
  annualRenewalCommission?: number;
  popular: boolean;
  perks: string[];
}

export interface Project {
  id: ProjectId;
  title: string;
  categoryLabel: string;
  currency?: CurrencyCode;
  icon: ProjectIconKey;
  gradient: string;
  shortDesc: string;
  problemSolution: string;
  pricingNote?: string;
  features: string[];
  demos: ProjectDemo[];
  packages: ProjectPackage[];
}

export type LeadStatus = 'قيد المتابعة' | 'تم الإغلاق';

export interface Lead {
  id: string;
  ownerUid?: string;
  marketerEmail?: string;
  name: string;
  phone: string;
  project: string;
  notes: string;
  status: LeadStatus;
  date: string;
  createdAtMs?: number;
}

export type PortalTab = 'overview' | 'calendar';

export type ReminderTaskType =
  | 'follow_up'
  | 'meeting'
  | 'closing'
  | 'renewal';

export type ReminderStatus = 'قيد الانتظار' | 'تم التواصل' | 'مؤجل';

export interface Reminder {
  id: string;
  marketerUid: string;
  marketerEmail: string;
  clientName: string;
  clientPhone: string;
  clientEmail: string;
  project: string;
  taskType: ReminderTaskType;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  notes: string;
  status: ReminderStatus;
  createdAtMs?: number;
}

export interface ToastItem {
  id: number;
  message: string;
  type: 'success' | 'info';
}
