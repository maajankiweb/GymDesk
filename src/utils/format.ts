import { MEMBERSHIP_PLANS, PLAN_DURATION_MONTHS, type MembershipPlanName, type PlanPrices, DEFAULT_PLAN_PRICES } from '../types';

export function formatINR(amount: number | string | null | undefined): string {
  const num = Number(amount || 0);
  return '₹' + num.toLocaleString('en-IN', { maximumFractionDigits: 0 });
}

export function formatDateDDMMYYYY(dateInput: string | Date | null | undefined): string {
  if (!dateInput) return '—';
  const d = typeof dateInput === 'string'
    ? new Date(dateInput.length === 10 ? `${dateInput}T00:00:00` : dateInput)
    : dateInput;
  if (Number.isNaN(d.getTime())) return '—';
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

export function formatTime12h(dateInput: string | Date): string {
  const d = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
}

export function toISODateLocal(date: Date = new Date()): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function calculateExpiryDate(startDateISO: string, plan: string): string {
  const months = PLAN_DURATION_MONTHS[plan as MembershipPlanName] ?? 1;
  const d = new Date(startDateISO.length === 10 ? `${startDateISO}T00:00:00` : startDateISO);
  if (Number.isNaN(d.getTime())) return toISODateLocal();
  d.setMonth(d.getMonth() + months);
  return toISODateLocal(d);
}

export function getDaysRemaining(expiryDateISO: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const expiry = new Date(expiryDateISO.length === 10 ? `${expiryDateISO}T00:00:00` : expiryDateISO);
  expiry.setHours(0, 0, 0, 0);
  return Math.ceil((expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function getMemberStatus(expiryDateISO: string): 'active' | 'due_soon' | 'expired' {
  const days = getDaysRemaining(expiryDateISO);
  if (days < 0) return 'expired';
  if (days <= 3) return 'due_soon';
  return 'active';
}

export function cleanIndianPhone(phone: string): string {
  const digits = (phone || '').replace(/\D/g, '');
  if (digits.length >= 10) return digits.slice(-10);
  return digits;
}

export function formatIndianPhone(phone: string): string {
  const clean = cleanIndianPhone(phone);
  if (clean.length === 10) return `+91 ${clean.slice(0, 5)} ${clean.slice(5)}`;
  return phone || '—';
}

export function buildWhatsAppUrl(phone: string, message: string): string {
  const clean = cleanIndianPhone(phone);
  return `https://wa.me/91${clean}?text=${encodeURIComponent(message)}`;
}

export function generateGymCode(gymName?: string): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const letters = (gymName || '').replace(/[^a-zA-Z]/g, '').toUpperCase();
  const prefix = letters.length >= 3 ? letters.slice(0, 3) : letters;
  let code = prefix;
  while (code.length < 6) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code.slice(0, 6);
}

export function generateReceiptNo(): string {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `GD-${yy}${mm}-${rand}`;
}

export function getSafePlanPrices(prices?: Partial<PlanPrices> | null): PlanPrices {
  return {
    '1 Month': Number(prices?.['1 Month'] ?? DEFAULT_PLAN_PRICES['1 Month']),
    '3 Months': Number(prices?.['3 Months'] ?? DEFAULT_PLAN_PRICES['3 Months']),
    '6 Months': Number(prices?.['6 Months'] ?? DEFAULT_PLAN_PRICES['6 Months']),
    '12 Months': Number(prices?.['12 Months'] ?? DEFAULT_PLAN_PRICES['12 Months']),
  };
}

export function getPlanPrice(plan: string, prices?: Partial<PlanPrices> | null): number {
  const safe = getSafePlanPrices(prices);
  return safe[plan as MembershipPlanName] ?? safe['1 Month'];
}

export function getDaysFromNow(dateISO: string | null | undefined): number {
  if (!dateISO) return 0;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const target = new Date(dateISO);
  target.setHours(0, 0, 0, 0);
  return Math.max(0, Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));
}

export function getTodayWeekday(): keyof import('../types').WorkoutSchedule {
  const day = new Date().getDay();
  const map: Array<keyof import('../types').WorkoutSchedule> = [
    'Saturday', // Sunday fallback shown cleanly as Rest/Active Recovery or Saturday preview
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
  ];
  return map[day] || 'Monday';
}

export function isValidPlanName(name: string): name is MembershipPlanName {
  return MEMBERSHIP_PLANS.includes(name as MembershipPlanName);
}

export function getInitials(name: string): string {
  return (name || '?')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}
