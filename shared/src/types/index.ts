export type UserRole = 'WORKER' | 'CONTRACTOR' | 'SUPER_ADMIN';

export type ContractorMode = 'NON_GST_SAAS' | 'GST_EOR';

export type TradeRole =
  | 'SKILLED_PAINTER'
  | 'HELPER'
  | 'SUPERVISOR'
  | 'SHOP_STAFF'
  | 'CLEANER';

export type WageCalculationMode = 'STANDARD_GROSS' | 'DAILY_CTC';

export type AttendanceStatus =
  | 'PRESENT'
  | 'HALF_DAY'
  | 'ABSENT'
  | 'APPROVED_LEAVE'
  | 'OVERTIME';

export type ApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export type LeaveType = 'SICK_LEAVE' | 'CASUAL_LEAVE' | 'RAIN_SITE_OFF';

export type ReimbursementCategory = 'TRAVEL' | 'SITE_TOOLS' | 'FOOD_OVERTIME';

export type ReimbursementStatus =
  | 'PENDING_CONTRACTOR'
  | 'PENDING_ADMIN'
  | 'APPROVED'
  | 'REJECTED'
  | 'PAID';

export type GrievanceCategory =
  | 'SALARY_MISMATCH'
  | 'PF_ESIC_NOT_CREDITED'
  | 'SITE_SAFETY'
  | 'LOAN_DOC_HELP';

export type GrievanceStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'ESCALATED';

export type LedgerType = 'NET_PAYOUT' | 'STATUTORY_RESERVE';

export type PayoutType = 'DAILY_EVENING_UPI' | 'WEEKLY_NEFT' | 'MONTHLY_SETTLEMENT';

export type ChallanType = 'EPFO_ECR' | 'ESIC_MONTHLY' | 'KERALA_LWF' | 'KERALA_PT';

// Kerala Notified Minimum Daily Wages (2026 Reference)
export const KERALA_MIN_DAILY_WAGES = {
  unskilled: 700.0,
  semiSkilled: 770.0,
  skilled: 847.0,
} as const;

export interface WorkerPayCalculationInput {
  workerId: string;
  tradeRole: TradeRole;
  wageMode: WageCalculationMode;
  declaredDailyRate: number; // e.g. 950 CTC or 865 Gross
  daysWorked: number;        // e.g. 1.0 or 0.5 for half day, or monthly 26
  overtimeHours?: number;
  approvedReimbursements?: number;
  cumulativeWorkingDaysInHalfYear?: number;
}

export interface WorkerPayBreakdown {
  workerId: string;
  tradeRole: TradeRole;
  wageMode: WageCalculationMode;
  declaredDailyRate: number;
  effectiveGrossDailyRate: number;
  daysWorked: number;
  overtimeHours: number;
  overtimeEarnings: number;
  // Wage Split (50% Rule)
  basicEarned: number;
  siteAllowanceEarned: number;
  grossEarned: number;
  approvedReimbursements: number;
  totalEarningsWithReimbursement: number;
  // Block A: Employee Deductions
  employeePf: number;
  employeeEsic: number;
  keralaLwfEmployee: number;
  keralaPtDeduction: number;
  totalDeductions: number;
  netPayable: number;
  // Block B: Employer Statutory (Section 31(3) Protection)
  employerEps: number;
  employerEpf: number;
  employerEdliAdmin: number;
  employerEsic: number;
  keralaLwfEmployer: number;
  totalEmployerStatutory: number;
  // Daily Reserves Accrued
  keralaPtReserveDaily: number;
  // Compliance Alerts
  minimumWageAlert?: {
    requiredRate: number;
    declaredRate: number;
    isViolated: boolean;
    message: string;
  };
}

export interface GstInvoiceCalculationInput {
  contractorId: string;
  mode: ContractorMode;
  month: number;
  year: number;
  workerCount: number;
  grossWages: number;
  employerStatutory: number;
  approvedReimbursements: number;
  customFeePerWorker?: number;
}

export interface GstInvoiceBreakdown {
  sacCode: string;
  mode: ContractorMode;
  workerCount: number;
  feePerWorker: number;
  platformServiceFee: number;
  grossWages: number;
  employerStatutory: number;
  reimbursements: number;
  taxableValue: number;
  cgst: number;
  sgst: number;
  igst: number;
  totalGst: number;
  totalInvoiceAmount: number;
  tdsDeduction: number; // Section 194C 1% (Proprietor)
  netPayable: number;
}
