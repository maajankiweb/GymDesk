export type PlanTier = 'basic' | 'pro';
export type GymStatus = 'trial' | 'active' | 'expired' | 'suspended';
export type MembershipPlanName = '1 Month' | '3 Months' | '6 Months' | '12 Months';
export type PaymentMode = 'Cash' | 'UPI' | 'Card';

export type PlanPrices = Record<MembershipPlanName, number>;

export const DEFAULT_PLAN_PRICES: PlanPrices = {
  '1 Month': 1000,
  '3 Months': 2700,
  '6 Months': 5000,
  '12 Months': 9000,
};

export const PLAN_DURATION_MONTHS: Record<MembershipPlanName, number> = {
  '1 Month': 1,
  '3 Months': 3,
  '6 Months': 6,
  '12 Months': 12,
};

export const MEMBERSHIP_PLANS: MembershipPlanName[] = [
  '1 Month',
  '3 Months',
  '6 Months',
  '12 Months',
];

export interface Gym {
  id: string;
  owner_id: string;
  owner_name: string;
  gym_name: string;
  city: string;
  phone: string;
  email: string;
  plan: PlanTier;
  status: GymStatus;
  trial_ends_at: string;
  plan_ends_at: string | null;
  gym_code: string;
  logo_url: string | null;
  plan_prices: PlanPrices;
  upi_id?: string | null;
  qr_code_url?: string | null;
  payment_note?: string | null;
  created_at: string;
}

export interface Trainer {
  id: string;
  gym_id: string;
  name: string;
  phone: string;
  speciality: string;
  is_demo?: boolean;
  created_at: string;
}

export interface WorkoutSchedule {
  Monday: string;
  Tuesday: string;
  Wednesday: string;
  Thursday: string;
  Friday: string;
  Saturday: string;
}

export interface WorkoutPlan {
  id: string;
  gym_id: string;
  name: string;
  description: string;
  schedule: WorkoutSchedule;
  created_at: string;
}

export interface Member {
  id: string;
  gym_id: string;
  name: string;
  phone: string;
  gender: 'Male' | 'Female' | 'Other';
  age: number;
  plan: string;
  fee: number;
  start_date: string; // YYYY-MM-DD
  expiry_date: string; // YYYY-MM-DD
  trainer_id: string | null;
  workout_plan_id: string | null;
  photo_url: string | null;
  is_demo?: boolean;
  created_at: string;
}

export interface Payment {
  id: string;
  gym_id: string;
  member_id: string;
  receipt_no: string;
  plan: string;
  amount: number;
  mode: PaymentMode;
  paid_at: string;
  valid_till: string; // YYYY-MM-DD
  is_demo?: boolean;
}

export interface Attendance {
  id: string;
  gym_id: string;
  member_id: string;
  checked_in_at: string;
  is_demo?: boolean;
}

export interface PaymentRequest {
  id: string;
  gym_id: string;
  plan: PlanTier;
  amount: number;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
}

export interface PlatformSettings {
  id: number;
  razorpay_link_499: string;
  razorpay_link_999: string;
  updated_at?: string;
}

export interface MemberPortalData {
  error?: string;
  member?: {
    id: string;
    name: string;
    phone: string;
    gender: string;
    age: number;
    plan: string;
    fee: number;
    start_date: string;
    expiry_date: string;
    photo_url: string | null;
  };
  gym?: {
    id: string;
    gym_name: string;
    gym_code: string;
    city: string;
    owner_name: string;
    phone: string;
    logo_url: string | null;
    plan_prices: PlanPrices;
    upi_id?: string | null;
    qr_code_url?: string | null;
    payment_note?: string | null;
  };
  trainer?: {
    id: string;
    name: string;
    phone: string;
    speciality: string;
  } | null;
  workout_plan?: {
    id: string;
    name: string;
    description: string;
    schedule: WorkoutSchedule;
  } | null;
  payments?: Array<{
    id: string;
    receipt_no: string;
    plan: string;
    amount: number;
    mode: PaymentMode;
    paid_at: string;
    valid_till: string;
  }>;
  attendance?: Array<{
    id: string;
    checked_in_at: string;
  }>;
}

export type OwnerRoute =
  | 'dashboard'
  | 'members'
  | 'fees'
  | 'checkin'
  | 'trainers'
  | 'workouts'
  | 'payment_system'
  | 'reports'
  | 'subscription'
  | 'settings';
