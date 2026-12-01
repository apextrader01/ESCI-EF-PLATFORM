-- Production PostgreSQL DDL Schema for Kerala Blue-Collar Statutory Payroll & Loan Readiness Platform

CREATE TYPE user_role AS ENUM ('WORKER', 'CONTRACTOR', 'SUPER_ADMIN');
CREATE TYPE contractor_mode AS ENUM ('NON_GST_SAAS', 'GST_EOR');
CREATE TYPE trade_role AS ENUM ('SKILLED_PAINTER', 'HELPER', 'SUPERVISOR', 'SHOP_STAFF', 'CLEANER');
CREATE TYPE wage_mode AS ENUM ('STANDARD_GROSS', 'DAILY_CTC');
CREATE TYPE attendance_status AS ENUM ('PRESENT', 'HALF_DAY', 'ABSENT', 'APPROVED_LEAVE', 'OVERTIME');
CREATE TYPE approval_status AS ENUM ('PENDING', 'APPROVED', 'REJECTED');
CREATE TYPE leave_type AS ENUM ('SICK_LEAVE', 'CASUAL_LEAVE', 'RAIN_SITE_OFF');
CREATE TYPE reimbursement_category AS ENUM ('TRAVEL', 'SITE_TOOLS', 'FOOD_OVERTIME');
CREATE TYPE reimbursement_status AS ENUM ('PENDING_CONTRACTOR', 'PENDING_ADMIN', 'APPROVED', 'REJECTED', 'PAID');
CREATE TYPE grievance_category AS ENUM ('SALARY_MISMATCH', 'PF_ESIC_NOT_CREDITED', 'SITE_SAFETY', 'LOAN_DOC_HELP');
CREATE TYPE grievance_status AS ENUM ('OPEN', 'IN_PROGRESS', 'RESOLVED', 'ESCALATED');
CREATE TYPE ledger_type AS ENUM ('NET_PAYOUT', 'STATUTORY_RESERVE');
CREATE TYPE payout_type AS ENUM ('DAILY_EVENING_UPI', 'WEEKLY_NEFT', 'MONTHLY_SETTLEMENT');
CREATE TYPE challan_type AS ENUM ('EPFO_ECR', 'ESIC_MONTHLY', 'KERALA_LWF', 'KERALA_PT');

-- 1. Users Table
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    phone VARCHAR(15) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE,
    name VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role user_role DEFAULT 'WORKER' NOT NULL,
    preferred_lang VARCHAR(5) DEFAULT 'en' NOT NULL,
    avatar_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- 2. Contractors Table
CREATE TABLE contractors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    business_name VARCHAR(255) NOT NULL,
    proprietor_name VARCHAR(255) NOT NULL,
    proprietor_pan VARCHAR(10) NOT NULL,
    udyam_number VARCHAR(50) NOT NULL,
    business_account_no VARCHAR(34) NOT NULL,
    business_ifsc VARCHAR(11) NOT NULL,
    business_bank_name VARCHAR(100) NOT NULL,
    mode contractor_mode DEFAULT 'NON_GST_SAAS' NOT NULL,
    gstin VARCHAR(15),
    epfo_code VARCHAR(30),
    esic_code VARCHAR(30),
    escrow_balance NUMERIC(14, 2) DEFAULT 0.00 NOT NULL,
    daily_wage_burn_rate NUMERIC(12, 2) DEFAULT 0.00 NOT NULL,
    annual_turnover NUMERIC(14, 2) DEFAULT 0.00 NOT NULL,
    kyc_approved BOOLEAN DEFAULT FALSE NOT NULL,
    safety_agreement_signed BOOLEAN DEFAULT FALSE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- 3. Work Sites Table
CREATE TABLE work_sites (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    contractor_id UUID NOT NULL REFERENCES contractors(id) ON DELETE CASCADE,
    site_name VARCHAR(255) NOT NULL,
    client_name VARCHAR(255) NOT NULL,
    location VARCHAR(255) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE,
    active BOOLEAN DEFAULT TRUE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- 4. Workers Table
CREATE TABLE workers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    full_name VARCHAR(255) NOT NULL,
    phone VARCHAR(15) UNIQUE NOT NULL,
    trade_role trade_role NOT NULL,
    aadhaar_number VARCHAR(12) NOT NULL,
    aadhaar_verified BOOLEAN DEFAULT FALSE NOT NULL,
    uan VARCHAR(20),
    esic_ip_number VARCHAR(20),
    bank_account_no VARCHAR(34) NOT NULL,
    bank_ifsc VARCHAR(11) NOT NULL,
    bank_account_name VARCHAR(255) NOT NULL,
    upi_id VARCHAR(100),
    bank_penny_drop_verified BOOLEAN DEFAULT FALSE NOT NULL,
    nominee_name VARCHAR(255) NOT NULL,
    nominee_relation VARCHAR(50) NOT NULL,
    wage_mode wage_mode DEFAULT 'STANDARD_GROSS' NOT NULL,
    declared_daily_rate NUMERIC(10, 2) NOT NULL,
    half_year_working_days INT DEFAULT 0 NOT NULL,
    accrued_pt_reserve NUMERIC(10, 2) DEFAULT 0.00 NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- 5. Worker Contractor Mapping Table
CREATE TABLE worker_contractor_mappings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    worker_id UUID NOT NULL REFERENCES workers(id) ON DELETE CASCADE,
    contractor_id UUID NOT NULL REFERENCES contractors(id) ON DELETE CASCADE,
    work_site_id UUID NOT NULL REFERENCES work_sites(id) ON DELETE CASCADE,
    trade_role trade_role NOT NULL,
    wage_mode wage_mode DEFAULT 'STANDARD_GROSS' NOT NULL,
    declared_daily_rate NUMERIC(10, 2) NOT NULL,
    active BOOLEAN DEFAULT TRUE NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- 6. Attendance Logs Table
CREATE TABLE attendance_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    worker_id UUID NOT NULL REFERENCES workers(id) ON DELETE CASCADE,
    contractor_id UUID NOT NULL REFERENCES contractors(id) ON DELETE CASCADE,
    work_site_id UUID NOT NULL REFERENCES work_sites(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    status attendance_status DEFAULT 'PRESENT' NOT NULL,
    overtime_hours NUMERIC(4, 2) DEFAULT 0.00 NOT NULL,
    approval_status approval_status DEFAULT 'PENDING' NOT NULL,
    approved_by_contractor_id UUID,
    rejection_reason TEXT,
    daily_net_wage NUMERIC(10, 2) DEFAULT 0.00 NOT NULL,
    daily_statutory_reserve NUMERIC(10, 2) DEFAULT 0.00 NOT NULL,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT uq_worker_date UNIQUE (worker_id, date)
);

-- 7. Leave Requests Table
CREATE TABLE leave_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    worker_id UUID NOT NULL REFERENCES workers(id) ON DELETE CASCADE,
    contractor_id UUID NOT NULL REFERENCES contractors(id) ON DELETE CASCADE,
    leave_type leave_type NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    reason TEXT NOT NULL,
    status approval_status DEFAULT 'PENDING' NOT NULL,
    remarks TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- 8. Reimbursement Claims Table
CREATE TABLE reimbursement_claims (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    worker_id UUID NOT NULL REFERENCES workers(id) ON DELETE CASCADE,
    contractor_id UUID NOT NULL REFERENCES contractors(id) ON DELETE CASCADE,
    work_site_id UUID NOT NULL REFERENCES work_sites(id) ON DELETE CASCADE,
    category reimbursement_category NOT NULL,
    amount NUMERIC(10, 2) NOT NULL,
    date DATE NOT NULL,
    description TEXT NOT NULL,
    receipt_url TEXT,
    status reimbursement_status DEFAULT 'PENDING_CONTRACTOR' NOT NULL,
    contractor_approved BOOLEAN DEFAULT FALSE NOT NULL,
    admin_approved BOOLEAN DEFAULT FALSE NOT NULL,
    rejection_reason TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- 9. Grievance Tickets Table
CREATE TABLE grievance_tickets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    worker_id UUID NOT NULL REFERENCES workers(id) ON DELETE CASCADE,
    contractor_id UUID NOT NULL REFERENCES contractors(id) ON DELETE CASCADE,
    category grievance_category NOT NULL,
    subject VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    status grievance_status DEFAULT 'OPEN' NOT NULL,
    is_escalated BOOLEAN DEFAULT FALSE NOT NULL,
    escalated_at TIMESTAMP WITH TIME ZONE,
    resolved_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- 10. Grievance Messages Table
CREATE TABLE grievance_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ticket_id UUID NOT NULL REFERENCES grievance_tickets(id) ON DELETE CASCADE,
    sender_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    sender_role VARCHAR(20) NOT NULL,
    message TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- 11. Daily Ledger Entries Table
CREATE TABLE daily_ledger_entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    contractor_id UUID NOT NULL REFERENCES contractors(id) ON DELETE CASCADE,
    worker_id UUID NOT NULL REFERENCES workers(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    ledger_type ledger_type NOT NULL,
    amount NUMERIC(10, 2) NOT NULL,
    description TEXT NOT NULL,
    reference_id VARCHAR(100),
    uan VARCHAR(20),
    esic_ip VARCHAR(20),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- 12. Payout Batches Table
CREATE TABLE payout_batches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    contractor_id UUID NOT NULL REFERENCES contractors(id) ON DELETE CASCADE,
    batch_number VARCHAR(50) UNIQUE NOT NULL,
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    payout_type payout_type NOT NULL,
    total_gross NUMERIC(12, 2) NOT NULL,
    total_net NUMERIC(12, 2) NOT NULL,
    total_reimbursements NUMERIC(12, 2) DEFAULT 0.00 NOT NULL,
    total_deductions NUMERIC(12, 2) DEFAULT 0.00 NOT NULL,
    total_employer_statutory NUMERIC(12, 2) DEFAULT 0.00 NOT NULL,
    total_workers INT NOT NULL,
    status VARCHAR(20) DEFAULT 'PENDING' NOT NULL,
    bank_ref_utr VARCHAR(100),
    payment_mode VARCHAR(20) DEFAULT 'UPI' NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- 13. Monthly Challans Table
CREATE TABLE monthly_challans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    month INT NOT NULL,
    year INT NOT NULL,
    establishment_code VARCHAR(50) NOT NULL,
    employer_name VARCHAR(255) NOT NULL,
    challan_type challan_type NOT NULL,
    total_amount NUMERIC(12, 2) NOT NULL,
    total_workers INT NOT NULL,
    status VARCHAR(20) DEFAULT 'GENERATED' NOT NULL,
    file_url TEXT,
    ecr_content TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- 14. Invoices Table
CREATE TABLE invoices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    invoice_number VARCHAR(50) UNIQUE NOT NULL,
    contractor_id UUID NOT NULL REFERENCES contractors(id) ON DELETE CASCADE,
    month INT NOT NULL,
    year INT NOT NULL,
    mode contractor_mode NOT NULL,
    sac_code VARCHAR(10) NOT NULL,
    worker_count INT NOT NULL,
    fee_per_worker NUMERIC(10, 2) NOT NULL,
    platform_service_fee NUMERIC(10, 2) NOT NULL,
    gross_wages NUMERIC(12, 2) DEFAULT 0.00 NOT NULL,
    employer_statutory NUMERIC(12, 2) DEFAULT 0.00 NOT NULL,
    reimbursements NUMERIC(12, 2) DEFAULT 0.00 NOT NULL,
    taxable_value NUMERIC(12, 2) NOT NULL,
    cgst NUMERIC(10, 2) DEFAULT 0.00 NOT NULL,
    sgst NUMERIC(10, 2) DEFAULT 0.00 NOT NULL,
    igst NUMERIC(10, 2) DEFAULT 0.00 NOT NULL,
    total_gst NUMERIC(10, 2) DEFAULT 0.00 NOT NULL,
    total_invoice_amount NUMERIC(12, 2) NOT NULL,
    tds_deduction NUMERIC(10, 2) DEFAULT 0.00 NOT NULL,
    net_payable NUMERIC(12, 2) NOT NULL,
    status VARCHAR(20) DEFAULT 'UNPAID' NOT NULL,
    due_date DATE NOT NULL,
    paid_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- 15. Loan Kit Requests Table
CREATE TABLE loan_kit_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    worker_id UUID NOT NULL REFERENCES workers(id) ON DELETE CASCADE,
    partner_nbfc VARCHAR(100) NOT NULL,
    status VARCHAR(30) DEFAULT 'GENERATED' NOT NULL,
    kit_file_url TEXT,
    eligibility_score INT DEFAULT 85 NOT NULL,
    verified_months_count INT DEFAULT 3 NOT NULL,
    referral_commission_earned NUMERIC(10, 2) DEFAULT 0.00 NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- Production Indexes
CREATE INDEX idx_contractors_user ON contractors(user_id);
CREATE INDEX idx_workers_user ON workers(user_id);
CREATE INDEX idx_attendance_worker_date ON attendance_logs(worker_id, date);
CREATE INDEX idx_attendance_contractor_date ON attendance_logs(contractor_id, date);
CREATE INDEX idx_ledger_contractor_date ON daily_ledger_entries(contractor_id, date);
CREATE INDEX idx_invoices_contractor ON invoices(contractor_id);
CREATE INDEX idx_grievances_contractor_status ON grievance_tickets(contractor_id, status);
