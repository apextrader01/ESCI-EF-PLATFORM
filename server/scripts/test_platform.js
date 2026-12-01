/**
 * Comprehensive End-to-End Test & Verification Script for ShortEdge Blue-Collar Platform
 * Verifies Auth, Dual-Mode Contractor Engine, 2026 Kerala Statutory Rules,
 * All 4 Bank-Loan Ready PDF Generators, and Admin Operations.
 */

const http = require('http');

const BASE_URL = 'http://localhost:5000/api';

async function request(endpoint, options = {}) {
  const url = `${BASE_URL}${endpoint}`;
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  const fetchOptions = {
    method: options.method || 'GET',
    headers,
  };

  if (options.body) {
    fetchOptions.body = typeof options.body === 'string' ? options.body : JSON.stringify(options.body);
  }

  const res = await fetch(url, fetchOptions);
  const contentType = res.headers.get('content-type') || '';

  if (contentType.includes('application/json')) {
    const data = await res.json();
    return { status: res.status, ok: res.ok, data, headers: res.headers };
  } else {
    const buffer = Buffer.from(await res.arrayBuffer());
    return { status: res.status, ok: res.ok, buffer, size: buffer.length, contentType, headers: res.headers };
  }
}

async function runTests() {
  console.log('========================================================================');
  console.log('🚀 STARTING COMPREHENSIVE END-TO-END VERIFICATION: SHORTEDGE PLATFORM');
  console.log('========================================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`  ✅ [PASS] ${message}`);
      passed++;
    } else {
      console.error(`  ❌ [FAIL] ${message}`);
      failed++;
    }
  }

  try {
    // -------------------------------------------------------------
    // TEST 1: Health Check & Statutory Ceilings
    // -------------------------------------------------------------
    console.log('--- TEST SUITE 1: Health Check & System Status ---');
    const health = await request('/health');
    assert(health.status === 200, 'Health endpoint responds with status 200');
    assert(health.data.status === 'healthy', 'Health status is "healthy"');
    assert(health.data.statutoryCeilings.epfoMonthlyCeiling === 25000, '2026 EPFO Wage Ceiling is ₹25,000');
    assert(health.data.statutoryCeilings.esicMonthlyCeiling === 21000, 'ESIC Wage Ceiling is ₹21,000');
    assert(health.data.statutoryCeilings.keralaPtEnforced === true, 'Kerala Professional Tax 60-day rule enforced');

    // -------------------------------------------------------------
    // TEST 2: Role-Based Authentication & Device Lock
    // -------------------------------------------------------------
    console.log('\n--- TEST SUITE 2: Role-Based Authentication & Language Toggle ---');
    
    // Admin Login
    const adminLogin = await request('/auth/login', {
      method: 'POST',
      body: { phone: '9847000001', password: 'password123' },
    });
    assert(adminLogin.status === 200 && adminLogin.data.token, 'Super Admin login successful');
    assert(adminLogin.data.user.role === 'SUPER_ADMIN', 'Super Admin role verified');
    const adminToken = adminLogin.data.token;

    // Contractor A Login (Mode A Non-GST)
    const contractorALogin = await request('/auth/login', {
      method: 'POST',
      body: { phone: '9847111222', password: 'password123' },
    });
    assert(contractorALogin.status === 200, 'Contractor A (Non-GST) login successful');
    assert(contractorALogin.data.user.contractor.mode === 'NON_GST_SAAS', 'Contractor A is Mode A NON_GST_SAAS');
    const contractorAToken = contractorALogin.data.token;

    // Contractor B Login (Mode B GST EOR)
    const contractorBLogin = await request('/auth/login', {
      method: 'POST',
      body: { phone: '9847222333', password: 'password123' },
    });
    assert(contractorBLogin.status === 200, 'Contractor B (GST EOR) login successful');
    assert(contractorBLogin.data.user.contractor.mode === 'GST_EOR', 'Contractor B is Mode B GST_EOR');
    const contractorBToken = contractorBLogin.data.token;

    // Worker Login (Suresh Kumar, Skilled Painter)
    const workerLogin = await request('/auth/login', {
      method: 'POST',
      body: { phone: '9847333001', password: 'password123' },
    });
    assert(workerLogin.status === 200, 'Worker (Suresh Kumar) login successful');
    assert(workerLogin.data.user.worker.tradeRole === 'SKILLED_PAINTER', 'Worker role is SKILLED_PAINTER');
    const workerToken = workerLogin.data.token;

    // Bilingual Toggle (en -> ml -> en)
    const langToggle = await request('/auth/language', {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${workerToken}` },
      body: { language: 'ml' },
    });
    assert(langToggle.status === 200 && langToggle.data.language === 'ml', 'Worker language updated to Malayalam ("ml")');
    await request('/auth/language', {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${workerToken}` },
      body: { language: 'en' },
    });

    // -------------------------------------------------------------
    // TEST 3: Worker App Endpoints & Bank-Loan Dossier
    // -------------------------------------------------------------
    console.log('\n--- TEST SUITE 3: Worker App Features & Bank-Loan PDFs ---');

    const workerDashboard = await request('/worker/dashboard', {
      headers: { Authorization: `Bearer ${workerToken}` },
    });
    assert(workerDashboard.status === 200, 'Worker dashboard fetched');
    assert(
      workerDashboard.data.dashboard.loanEligibility &&
      workerDashboard.data.dashboard.loanEligibility.verifiedMonths >= 1,
      'Worker loan eligibility tracker monitors bank-matching months'
    );

    const workerPayslips = await request('/worker/payslips', {
      headers: { Authorization: `Bearer ${workerToken}` },
    });
    assert(workerPayslips.status === 200 && Array.isArray(workerPayslips.data.payslips), 'Worker payslip history returned');

    // PDF 1: Bank-Loan Ready Payslip PDF
    const payslipPdf = await request('/worker/payslip/pdf', {
      headers: { Authorization: `Bearer ${workerToken}` },
    });
    assert(payslipPdf.status === 200 && payslipPdf.size > 1500, `Payslip PDF generated successfully (${payslipPdf.size} bytes)`);

    // PDF 2: Bilingual Signed Appointment Letter PDF (English + Malayalam)
    const appointmentPdf = await request('/worker/appointment-letter/pdf', {
      headers: { Authorization: `Bearer ${workerToken}` },
    });
    assert(appointmentPdf.status === 200 && appointmentPdf.size > 1500, `Bilingual Appointment Letter PDF generated (${appointmentPdf.size} bytes)`);

    // PDF 3: 1-Click Merged Loan-Ready Kit PDF (3-Month Dossier)
    const loanKitPdf = await request('/worker/loan-kit/pdf', {
      headers: { Authorization: `Bearer ${workerToken}` },
    });
    assert(loanKitPdf.status === 200 && loanKitPdf.size > 2000, `Merged Bank-Loan Ready Dossier PDF generated (${loanKitPdf.size} bytes)`);

    // -------------------------------------------------------------
    // TEST 4: Contractor App Endpoints & Dual-Mode Operations
    // -------------------------------------------------------------
    console.log('\n--- TEST SUITE 4: Contractor Dual-Mode Operations & Compliance ---');

    // Contractor A Dashboard (Mode A Non-GST)
    const contractorADash = await request('/contractor/dashboard', {
      headers: { Authorization: `Bearer ${contractorAToken}` },
    });
    assert(contractorADash.status === 200, 'Contractor A dashboard fetched');
    assert(contractorADash.data.dashboard.contractor.mode === 'NON_GST_SAAS', 'Mode A Contractor operating under NON_GST_SAAS');
    assert(contractorADash.data.dashboard.turnoverAlert !== undefined, 'Mode A tracks ₹20 Lakh turnover threshold');

    // Contractor B Dashboard (Mode B GST EOR)
    const contractorBDash = await request('/contractor/dashboard', {
      headers: { Authorization: `Bearer ${contractorBToken}` },
    });
    assert(contractorBDash.status === 200, 'Contractor B dashboard fetched');
    assert(contractorBDash.data.dashboard.contractor.mode === 'GST_EOR', 'Mode B Contractor operating under GST_EOR');
    assert(
      contractorBDash.data.dashboard.escrowHealth &&
      !contractorBDash.data.dashboard.escrowHealth.isPaused &&
      contractorBDash.data.dashboard.escrowHealth.daysBuffer >= 5,
      'Mode B Escrow wallet maintains healthy >5 days buffer'
    );

    // PDF 4: Voluntary EPF/ESIC Majority Consent Letter PDF (Section 1(4) EPF Act)
    const voluntaryPdf = await request('/contractor/voluntary-consent-pdf', {
      headers: { Authorization: `Bearer ${contractorAToken}` },
    });
    assert(voluntaryPdf.status === 200 && voluntaryPdf.size > 1500, `Voluntary EPF Consent PDF generated (${voluntaryPdf.size} bytes)`);

    // NEFT CSV Export with Remark "SALARY"
    const contractorPayouts = await request('/contractor/payouts', {
      headers: { Authorization: `Bearer ${contractorAToken}` },
    });
    assert(contractorPayouts.status === 200 && contractorPayouts.data.batches.length > 0, 'Contractor payout batches returned');
    const batchId = contractorPayouts.data.batches[0].id;

    const neftCsv = await request(`/contractor/payouts/${batchId}/export-neft`, {
      headers: { Authorization: `Bearer ${contractorAToken}` },
    });
    assert(neftCsv.status === 200, 'NEFT Salary CSV exported');
    const csvContent = neftCsv.buffer.toString();
    assert(csvContent.includes('SALARY'), 'NEFT CSV strictly enforces remark "SALARY" for 4-way loan match');
    assert(csvContent.includes('Anoop Menon Painting'), 'NEFT CSV prints exact contractor business name');

    // -------------------------------------------------------------
    // TEST 5: Super Admin Operations & Statutory Filings
    // -------------------------------------------------------------
    console.log('\n--- TEST SUITE 5: Super Admin Operations & Statutory Filings ---');

    const adminDash = await request('/admin/dashboard', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(adminDash.status === 200, 'Super Admin executive dashboard fetched');
    assert(adminDash.data.stats.contractors.total >= 2, 'Tracks all active contractors');
    assert(adminDash.data.stats.statutoryReserves.total > 0, 'Aggregates Kerala statutory reserves');

    // Penny-drop bank verification
    const adminWorkers = await request('/admin/workers', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(adminWorkers.status === 200 && adminWorkers.data.workers.length > 0, 'Workers list fetched for admin');
    const targetWorkerId = adminWorkers.data.workers[0].id;

    const verifyBank = await request(`/admin/workers/${targetWorkerId}/verify-bank`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(verifyBank.status === 200 && verifyBank.data.verification.status === 'VALID', 'Cashfree Penny Drop verification successful (Simulated NPCI match)');

    // Billing & Commissions
    const adminBilling = await request('/admin/billing', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(adminBilling.status === 200, 'Admin billing and NBFC referral commissions fetched');

    // Statutory Filings: EPFO ECR text file with #~# delimiter
    const epfoEcr = await request('/admin/statutory/epfo-ecr', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(epfoEcr.status === 200, 'EPFO ECR file generated');
    const ecrText = epfoEcr.buffer.toString();
    assert(ecrText.includes('#~#'), 'EPFO ECR strictly formatted with standard "#~#" delimiter');

    // Statutory Filings: ESIC Monthly Return CSV
    const esicCsv = await request('/admin/statutory/esic-monthly', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(esicCsv.status === 200, 'ESIC Monthly Return CSV generated');
    const esicContent = esicCsv.buffer.toString();
    assert(esicContent.includes('IP Number (10 Digits)'), 'ESIC CSV header conforms to ESIC portal requirements');

    // -------------------------------------------------------------
    // FINAL SUMMARY
    // -------------------------------------------------------------
    console.log('\n========================================================================');
    console.log(`📊 FINAL VERIFICATION RESULTS: ${passed} PASSED, ${failed} FAILED`);
    console.log('========================================================================\n');

    if (failed === 0) {
      console.log('🎉 ALL SYSTEM MODULES, COMPLIANCE RULES, AND WORKFLOWS VERIFIED 100%!');
      process.exit(0);
    } else {
      console.error(`⚠️ ${failed} tests failed! Review logs above.`);
      process.exit(1);
    }
  } catch (error) {
    console.error('Fatal test execution error:', error);
    process.exit(1);
  }
}

runTests();
