import {
  TradeRole,
  WageCalculationMode,
  KERALA_MIN_DAILY_WAGES,
  WorkerPayCalculationInput,
  WorkerPayBreakdown,
  GstInvoiceCalculationInput,
  GstInvoiceBreakdown,
} from '../types';

export class PayrollEngine {
  // Constant Caps & Rates (2026 Rules)
  public static readonly EPFO_MONTHLY_CEILING = 25000; // Sept 17, 2026 hike
  public static readonly ESIC_MONTHLY_CEILING = 21000;
  public static readonly STANDARD_MONTHLY_DAYS = 26;

  // 1. Section 31(3) Compliant Reverse CTC Calculation
  // Employer PF (6.5% of Gross via 13% of 50% Basic) + Employer ESIC (3.25% of Gross) = 9.75% of Gross
  public static reverseCalculateGrossFromCTC(dailyCtc: number): number {
    return Math.floor(dailyCtc / 1.0975);
  }

  // 2. Minimum Wage Enforcement for Kerala
  public static checkMinimumWage(tradeRole: TradeRole, dailyGross: number) {
    let required: number = KERALA_MIN_DAILY_WAGES.unskilled;
    if (tradeRole === 'SKILLED_PAINTER' || tradeRole === 'SUPERVISOR') {
      required = KERALA_MIN_DAILY_WAGES.skilled;
    } else if (tradeRole === 'SHOP_STAFF') {
      required = KERALA_MIN_DAILY_WAGES.semiSkilled;
    }

    const isViolated = dailyGross < required;
    return {
      requiredRate: required,
      declaredRate: dailyGross,
      isViolated,
      message: isViolated
        ? `Declared daily gross (₹${dailyGross}) is below Kerala notified minimum wage (₹${required}) for ${tradeRole}.`
        : `Wage complies with Kerala statutory minimum wage (₹${required}).`,
    };
  }

  // 3. Kerala Professional Tax Slab Calculation (6-Month Cumulative)
  public static calculateKeralaPt(halfYearGross: number, cumulativeDays: number): number {
    // 60-day rule: ₹0 if < 60 days worked in the half-year
    if (cumulativeDays < 60) {
      return 0;
    }

    if (halfYearGross < 12000) return 0;
    if (halfYearGross <= 17999) return 320;
    if (halfYearGross <= 29999) return 450;
    if (halfYearGross <= 44999) return 600;
    if (halfYearGross <= 99999) return 750;
    if (halfYearGross <= 124999) return 1000;
    return 1250;
  }

  // 4. Full Worker Pay Breakdown
  public static calculateWorkerPay(input: WorkerPayCalculationInput): WorkerPayBreakdown {
    const {
      workerId,
      tradeRole,
      wageMode,
      declaredDailyRate,
      daysWorked,
      overtimeHours = 0,
      approvedReimbursements = 0,
      cumulativeWorkingDaysInHalfYear = 0,
    } = input;

    // Determine Effective Daily Gross
    const effectiveGrossDailyRate =
      wageMode === 'DAILY_CTC'
        ? this.reverseCalculateGrossFromCTC(declaredDailyRate)
        : declaredDailyRate;

    // Overtime: 2x hourly rate (assuming 8-hour workday)
    const hourlyRate = effectiveGrossDailyRate / 8;
    const overtimeEarnings = overtimeHours * (hourlyRate * 2);

    // Gross Earned
    const baseGross = effectiveGrossDailyRate * daysWorked;
    const grossEarned = baseGross + overtimeEarnings;

    // 50% Wage Rule under Section 2(y) Code on Wages
    const basicEarned = grossEarned * 0.5;
    const siteAllowanceEarned = grossEarned * 0.5;

    // EPFO Calculations (Capped at ₹25,000 monthly / pro-rated daily)
    const epfoDailyCap = this.EPFO_MONTHLY_CEILING / this.STANDARD_MONTHLY_DAYS;
    const epfoApplicableWage = Math.min(basicEarned, epfoDailyCap * daysWorked);

    const employeePf = Math.round(epfoApplicableWage * 0.12);
    const employerEps = Math.round(epfoApplicableWage * 0.0833);
    const employerEpf = Math.round(epfoApplicableWage * 0.0367);
    const employerEdliAdmin = Math.round(epfoApplicableWage * 0.01);

    // ESIC Calculations (Wage ceiling ₹21,000 / month; rounded UP to next rupee)
    const isEsicApplicable = effectiveGrossDailyRate * this.STANDARD_MONTHLY_DAYS <= this.ESIC_MONTHLY_CEILING;
    let employeeEsic = 0;
    let employerEsic = 0;

    if (isEsicApplicable) {
      employeeEsic = Math.ceil(grossEarned * 0.0075);
      employerEsic = Math.ceil(grossEarned * 0.0325);
    }

    // Kerala State Deductions
    // Kerala LWF: ₹50 / month (~₹1.92/day)
    const keralaLwfDaily = 50 / this.STANDARD_MONTHLY_DAYS;
    const keralaLwfEmployee = Number((keralaLwfDaily * daysWorked).toFixed(2));
    const keralaLwfEmployer = Number((keralaLwfDaily * daysWorked).toFixed(2));

    // Kerala Professional Tax Reserve
    const estimatedHalfYearGross = effectiveGrossDailyRate * Math.max(cumulativeWorkingDaysInHalfYear, 65);
    const ptTotal = this.calculateKeralaPt(estimatedHalfYearGross, cumulativeWorkingDaysInHalfYear);
    const keralaPtReserveDaily = Number((ptTotal / (this.STANDARD_MONTHLY_DAYS * 6)).toFixed(2));
    const keralaPtDeduction = Number((keralaPtReserveDaily * daysWorked).toFixed(2));

    // Totals
    const totalDeductions = employeePf + employeeEsic + keralaLwfEmployee + keralaPtDeduction;
    const netPayable = grossEarned - totalDeductions + approvedReimbursements;

    const totalEmployerStatutory =
      employerEps + employerEpf + employerEdliAdmin + employerEsic + keralaLwfEmployer;

    const minimumWageAlert = this.checkMinimumWage(tradeRole, effectiveGrossDailyRate);

    return {
      workerId,
      tradeRole,
      wageMode,
      declaredDailyRate,
      effectiveGrossDailyRate,
      daysWorked,
      overtimeHours,
      overtimeEarnings,
      basicEarned,
      siteAllowanceEarned,
      grossEarned,
      approvedReimbursements,
      totalEarningsWithReimbursement: grossEarned + approvedReimbursements,
      employeePf,
      employeeEsic,
      keralaLwfEmployee,
      keralaPtDeduction,
      totalDeductions,
      netPayable,
      employerEps,
      employerEpf,
      employerEdliAdmin,
      employerEsic,
      keralaLwfEmployer,
      totalEmployerStatutory,
      keralaPtReserveDaily,
      minimumWageAlert,
    };
  }

  // 5. Monthly GST Tax Invoice Engine (Mode A SaaS vs Mode B EOR)
  public static calculateGstInvoice(input: GstInvoiceCalculationInput): GstInvoiceBreakdown {
    const {
      mode,
      workerCount,
      grossWages,
      employerStatutory,
      approvedReimbursements,
      customFeePerWorker,
    } = input;

    const sacCode = '9985'; // Support Services / Manpower Supply

    if (mode === 'NON_GST_SAAS') {
      // Mode A: Flat ₹250 / active worker / month SaaS fee.
      // Wages never touch platform. 0% GST until platform crosses ₹20 Lakhs.
      const feePerWorker = customFeePerWorker || 250.0;
      const platformServiceFee = feePerWorker * workerCount;
      const taxableValue = platformServiceFee;

      return {
        sacCode,
        mode,
        workerCount,
        feePerWorker,
        platformServiceFee,
        grossWages: 0,
        employerStatutory: 0,
        reimbursements: 0,
        taxableValue,
        cgst: 0,
        sgst: 0,
        igst: 0,
        totalGst: 0,
        totalInvoiceAmount: taxableValue,
        tdsDeduction: 0,
        netPayable: taxableValue,
      };
    } else {
      // Mode B: GST_EOR (₹500 to ₹600 fee + 18% GST on entire bill for 100% ITC)
      const feePerWorker = customFeePerWorker || 500.0;
      const platformServiceFee = feePerWorker * workerCount;

      const taxableValue =
        grossWages + employerStatutory + approvedReimbursements + platformServiceFee;

      const cgst = Number((taxableValue * 0.09).toFixed(2));
      const sgst = Number((taxableValue * 0.09).toFixed(2));
      const totalGst = cgst + sgst;
      const totalInvoiceAmount = taxableValue + totalGst;

      // 1% TDS u/s 194C on taxable value for Proprietorship/Firm
      const tdsDeduction = Number((taxableValue * 0.01).toFixed(2));
      const netPayable = Number((totalInvoiceAmount - tdsDeduction).toFixed(2));

      return {
        sacCode,
        mode,
        workerCount,
        feePerWorker,
        platformServiceFee,
        grossWages,
        employerStatutory,
        reimbursements: approvedReimbursements,
        taxableValue,
        cgst,
        sgst,
        igst: 0,
        totalGst,
        totalInvoiceAmount,
        tdsDeduction,
        netPayable,
      };
    }
  }

  // 6. Escrow 5-Day Buffer & Auto-Pause Rules (Mode B)
  public static checkEscrowHealth(escrowBalance: number, dailyWageBurnRate: number) {
    const daysBuffer = dailyWageBurnRate > 0 ? escrowBalance / dailyWageBurnRate : 0;
    const isPaused = daysBuffer < 2.0;
    const isLow = daysBuffer < 5.0;

    return {
      escrowBalance,
      dailyWageBurnRate,
      daysBuffer: Number(daysBuffer.toFixed(2)),
      isPaused,
      isLow,
      message: isPaused
        ? `CRITICAL ALERT: Escrow buffer (${daysBuffer.toFixed(1)} days) has dropped below 2 days. Evening UPI payouts are automatically paused until topped up.`
        : isLow
        ? `WARNING: Escrow balance is below the recommended 5-day rolling advance buffer.`
        : `HEALTHY: Escrow maintains ${daysBuffer.toFixed(1)} days of wage buffer.`,
    };
  }
}
