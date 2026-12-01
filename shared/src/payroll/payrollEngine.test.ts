import test from 'node:test';
import assert from 'node:assert/strict';
import { PayrollEngine } from './payrollEngine';

test('PayrollEngine - Reverse CTC Calculation under Section 31(3)', () => {
  // Skilled Painter daily budget ₹950 -> should reverse to ₹865 gross
  const skilledGross = PayrollEngine.reverseCalculateGrossFromCTC(950);
  assert.equal(skilledGross, 865);

  // Helper daily budget ₹800 -> should reverse to ₹728 gross
  const helperGross = PayrollEngine.reverseCalculateGrossFromCTC(800);
  assert.equal(helperGross, 728);
});

test('PayrollEngine - 50% Wage Split & Kerala Minimum Wage Check', () => {
  // Check skilled painter at ₹865 gross (Min wage is ₹847)
  const skilledCheck = PayrollEngine.checkMinimumWage('SKILLED_PAINTER', 865);
  assert.equal(skilledCheck.isViolated, false);
  assert.equal(skilledCheck.requiredRate, 847);

  // Check helper at ₹650 gross (Min wage is ₹700)
  const helperCheck = PayrollEngine.checkMinimumWage('HELPER', 650);
  assert.equal(helperCheck.isViolated, true);
  assert.equal(helperCheck.requiredRate, 700);
});

test('PayrollEngine - Kerala Professional Tax 60-Day Rule', () => {
  // Under 60 days worked in half-year -> ₹0 PT
  const ptUnder60 = PayrollEngine.calculateKeralaPt(50000, 45);
  assert.equal(ptUnder60, 0);

  // 75 days worked with ₹50,000 half-year gross -> ₹750 slab
  const ptOver60 = PayrollEngine.calculateKeralaPt(50000, 75);
  assert.equal(ptOver60, 750);
});

test('PayrollEngine - Full Worker Pay Calculation & Section 31(3) Protection', () => {
  // 1. Helper at ₹800 CTC -> ₹728 Gross (728 * 26 = ₹18,928 <= ₹21,000, so ESIC applies!)
  const helperPay = PayrollEngine.calculateWorkerPay({
    workerId: 'w-helper',
    tradeRole: 'HELPER',
    wageMode: 'DAILY_CTC',
    declaredDailyRate: 800,
    daysWorked: 24,
    cumulativeWorkingDaysInHalfYear: 75,
  });

  assert.equal(helperPay.effectiveGrossDailyRate, 728);
  assert.equal(helperPay.grossEarned, 728 * 24);
  assert.equal(helperPay.basicEarned, helperPay.grossEarned * 0.5);
  assert.equal(helperPay.siteAllowanceEarned, helperPay.grossEarned * 0.5);
  assert.ok(helperPay.employeePf > 0);
  assert.ok(helperPay.employeeEsic > 0); // ESIC active because <= ₹21,000 monthly ceiling
  assert.ok(helperPay.employerEsic > 0);
  assert.ok(helperPay.totalEmployerStatutory > 0);
  assert.ok(helperPay.netPayable < helperPay.grossEarned);

  // 2. Skilled Painter at ₹950 CTC -> ₹865 Gross (865 * 26 = ₹22,490 > ₹21,000, so statutory ESIC exempt)
  const skilledPay = PayrollEngine.calculateWorkerPay({
    workerId: 'w-skilled',
    tradeRole: 'SKILLED_PAINTER',
    wageMode: 'DAILY_CTC',
    declaredDailyRate: 950,
    daysWorked: 24,
    cumulativeWorkingDaysInHalfYear: 75,
  });

  assert.equal(skilledPay.effectiveGrossDailyRate, 865);
  assert.equal(skilledPay.employeeEsic, 0); // ESIC wage ceiling > ₹21,000 exemption
});

test('PayrollEngine - Dual Mode GST Tax Invoice Calculation', () => {
  // Mode A: Non-GST SaaS (Flat ₹250 / worker / month, 0% GST)
  const modeAInvoice = PayrollEngine.calculateGstInvoice({
    contractorId: 'c-non-gst',
    mode: 'NON_GST_SAAS',
    month: 11,
    year: 2026,
    workerCount: 7,
    grossWages: 140000,
    employerStatutory: 13650,
    approvedReimbursements: 2000,
  });

  assert.equal(modeAInvoice.feePerWorker, 250);
  assert.equal(modeAInvoice.platformServiceFee, 1750);
  assert.equal(modeAInvoice.totalGst, 0);
  assert.equal(modeAInvoice.netPayable, 1750);

  // Mode B: GST EOR (₹500 / worker fee + 18% GST on entire billing + 1% TDS)
  const modeBInvoice = PayrollEngine.calculateGstInvoice({
    contractorId: 'c-gst',
    mode: 'GST_EOR',
    month: 11,
    year: 2026,
    workerCount: 4,
    grossWages: 80000,
    employerStatutory: 7800,
    approvedReimbursements: 1000,
    customFeePerWorker: 500,
  });

  assert.equal(modeBInvoice.platformServiceFee, 2000);
  assert.equal(modeBInvoice.taxableValue, 80000 + 7800 + 1000 + 2000); // 90800
  assert.equal(modeBInvoice.totalGst, 90800 * 0.18); // 16344
  assert.equal(modeBInvoice.tdsDeduction, 908); // 1%
  assert.equal(modeBInvoice.netPayable, 90800 + 16344 - 908); // 106236
});

test('PayrollEngine - Escrow Health & 5-Day Buffer Rules', () => {
  // Healthy escrow (10 days buffer)
  const healthy = PayrollEngine.checkEscrowHealth(85000, 8500);
  assert.equal(healthy.isPaused, false);
  assert.equal(healthy.isLow, false);

  // Low escrow (3.5 days buffer)
  const low = PayrollEngine.checkEscrowHealth(29750, 8500);
  assert.equal(low.isPaused, false);
  assert.equal(low.isLow, true);

  // Critical escrow (< 2 days buffer -> Auto Pause)
  const paused = PayrollEngine.checkEscrowHealth(12000, 8500);
  assert.equal(paused.isPaused, true);
});
