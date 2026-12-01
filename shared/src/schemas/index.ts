import { z } from 'zod';

export const ContractorOnboardingSchema = z.object({
  businessName: z.string().min(3, 'Business name must be at least 3 characters'),
  proprietorName: z.string().min(3, 'Proprietor name is required'),
  proprietorPan: z
    .string()
    .regex(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/, 'Invalid PAN format (e.g. ABCDE1234F)'),
  udyamNumber: z
    .string()
    .regex(/^UDYAM-[A-Z]{2}-[0-9]{2}-[0-9]{7}$/, 'Invalid Udyam Number format (e.g. UDYAM-KL-07-0012345)'),
  businessAccountNo: z.string().min(9).max(18, 'Account number must be 9-18 digits'),
  businessIfsc: z
    .string()
    .regex(/^[A-Z]{4}0[A-Z0-9]{6}$/, 'Invalid IFSC code (e.g. SBIN0001234)'),
  businessBankName: z.string().min(3, 'Bank name is required'),
  gstin: z
    .string()
    .regex(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/, 'Invalid GSTIN format')
    .optional()
    .or(z.literal('')),
  epfoCode: z.string().optional(),
  esicCode: z.string().optional(),
  annualTurnover: z.number().nonnegative().default(0),
});

export const WorkerMappingSchema = z.object({
  workerId: z.string().uuid(),
  workSiteId: z.string().uuid(),
  tradeRole: z.enum(['SKILLED_PAINTER', 'HELPER', 'SUPERVISOR', 'SHOP_STAFF', 'CLEANER']),
  wageMode: z.enum(['STANDARD_GROSS', 'DAILY_CTC']).default('STANDARD_GROSS'),
  declaredDailyRate: z.number().positive('Daily rate must be greater than 0'),
  startDate: z.string().datetime().or(z.date()),
});

export const AttendanceApprovalSchema = z.object({
  attendanceLogId: z.string().uuid(),
  status: z.enum(['PRESENT', 'HALF_DAY', 'ABSENT', 'APPROVED_LEAVE', 'OVERTIME']),
  overtimeHours: z.number().min(0).max(8).default(0),
  action: z.enum(['APPROVE', 'REJECT']),
  rejectionReason: z.string().optional(),
});

export const ReimbursementClaimSchema = z.object({
  category: z.enum(['TRAVEL', 'SITE_TOOLS', 'FOOD_OVERTIME']),
  amount: z.number().positive('Amount must be positive'),
  date: z.string().datetime().or(z.date()),
  description: z.string().min(5, 'Description must be at least 5 characters'),
  receiptUrl: z.string().url().optional(),
  workSiteId: z.string().uuid(),
});

export const GrievanceTicketSchema = z.object({
  category: z.enum(['SALARY_MISMATCH', 'PF_ESIC_NOT_CREDITED', 'SITE_SAFETY', 'LOAN_DOC_HELP']),
  subject: z.string().min(5, 'Subject must be at least 5 characters'),
  description: z.string().min(10, 'Description must be at least 10 characters'),
  contractorId: z.string().uuid(),
});
