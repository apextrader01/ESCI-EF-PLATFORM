# ESCI-EF-PLATFORM (ShortEdge Blue-Collar Payroll & Kerala Statutory Compliance)

B2B Blue-Collar Payroll, Attendance, Kerala Statutory Compliance (EPFO, ESIC, Kerala LWF, Kerala Professional Tax), and Worker Bank-Loan Readiness platform for daily-wage teams in India.

## Monorepo Structure

- `shared/` — Shared TypeScript types, Zod schemas, and deterministic `PayrollEngine` (Code on Social Security §31(3) reverse CTC packaging, 2026 ₹25k EPFO ceiling, ₹21k ESIC ceiling, Kerala LWF & 60-day PT rules).
- `apps/worker-app/` — Worker Mobile PWA (React + Vite + Tailwind CSS, English + Malayalam bilingual toggle, payslips, digital IDs, reimbursements, leaves, 48h grievance escalation, 1-click loan-ready kit).
- `apps/contractor-app/` — Contractor Mobile PWA supporting Dual-Mode (`NON_GST_SAAS` ₹250/worker/mo & `GST_EOR` ₹500/worker/mo), site/worker mapping, 1-tap approvals, NEFT CSV export, and rolling escrow wallet.
- `apps/admin-web/` — Super Admin Operations Portal for KYC approvals, Cashfree penny-drop verification, Level-2 reimbursements (> ₹1,000), escalated grievances, EPFO ECR (`#~#`) & ESIC CSV filings, and billing.
- `server/` — Node.js + Express + TypeScript REST API with Prisma (SQLite local dev), Redis session locking (with in-memory fallback), Socket.IO, and PDFKit generators.

## Quick Setup

```bash
# 1. Install dependencies across workspaces
npm install

# 2. Configure environment
cp server/.env.example server/.env

# 3. Generate Prisma client, push schema, and seed sample Kerala workforce data
npm --prefix server run prisma:generate
npm run db:push
npm run db:seed

# 4. Build shared library & run PayrollEngine unit tests
npm run build:shared
npm run test:payroll

# 5. Start services (in separate terminals)
npm run server:dev        # Backend API on http://localhost:5000
npm run admin:dev         # Super Admin Portal on http://localhost:3000
npm run worker:dev        # Worker PWA on http://localhost:3001
npm run contractor:dev    # Contractor PWA on http://localhost:3002
```

## Seeded Test Accounts (Password: `password123`)

- **Super Admin:** `9847000001`
- **Contractor A (Mode A Non-GST):** `9847111222`
- **Contractor B (Mode B GST EOR):** `9847222333`
- **Worker (Skilled Painter):** `9847333001`
- **Worker (Helper):** `9847333003`
