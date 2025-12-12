export enum UserRole {
  SUPER_ADMIN = 'SUPER_ADMIN',
  EMPLOYER = 'EMPLOYER',
  EMPLOYEE = 'EMPLOYEE'
}

export enum AppView {
  LANDING = 'LANDING',
  AUTH = 'AUTH',
  ONBOARDING = 'ONBOARDING',
  DASHBOARD = 'DASHBOARD',
  FIRST_LOGIN = 'FIRST_LOGIN'
}

export enum ProductType {
  CORE = 'CORE',
  CARE = 'CARE',
  BUNDLE = 'BUNDLE'
}

export enum PlanType {
  ESSENTIAL = 'ESSENTIAL',
  PROFESSIONAL = 'PROFESSIONAL',
  ENTERPRISE = 'ENTERPRISE'
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  tenantId?: string;
  isOnboarded: boolean;
  avatarUrl?: string;
}

export interface AttendanceRecord {
  id: string;
  date: string;
  clockIn: string;
  clockOut?: string;
  status: 'PRESENT' | 'LATE' | 'ABSENT';
}

export interface Shift {
  id: string;
  userId: string;
  userName: string;
  start: string;
  end: string;
  role: string;
}

export interface OnboardingData {
  role: UserRole;
  kycDocument: File | null;
  documentsAcknowledged: boolean;
  tenantName?: string; 
}

export interface RegistrationData {
  id: string;
  clinic_name: string;
  town: string;
  country: string;
  contact_person: string;
  email: string;
  phone: string;
  product: string;
  plan: string;
  status: string;
  payment_status: string;
  created_at: string;
}

export interface LeaveRequest {
  id: string;
  userId: string;
  userName: string;
  type: string;
  startDate: string;
  endDate: string;
  reason: string;
  status: 'Pending' | 'Approved' | 'Rejected';
}

export interface AuditLog {
  id: string;
  action: string;
  user_id: string; // Updated to match DB schema
  details: any;
  created_at: string; // Updated to match DB schema
}

export interface Transaction {
  id: string;
  tenantName: string;
  amount: string;
  date: string;
  status: 'Success' | 'Failed';
  method: 'M-Pesa' | 'Card';
}

export interface Subscription {
    id: string;
    tenant_id: string;
    plan_id: string;
    status: string;
    current_period_end: string;
    stripe_customer_id?: string;
}

export interface SiteContent {
  section: string;
  content: string;
  lastUpdated: string;
}

export interface ApiLog {
  id: string;
  endpoint: string;
  method: string;
  status: number;
  latency: string;
  timestamp: string;
}

export interface PromoCode {
    code: string;
    discount_percent: number;
    max_uses: number;
    used_count: number;
    expires_at: string;
}