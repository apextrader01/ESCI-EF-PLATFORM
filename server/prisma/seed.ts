import bcrypt from 'bcryptjs';
import { PrismaClient } from '../src/generated/client';
import { PayrollEngine, TradeRole, WageCalculationMode } from '../../shared/dist';

const prisma = new PrismaClient();

async function main() {
  console.log('--- Starting Blue-Collar Platform Database Seed ---');

  // Clean existing tables in correct order
  await prisma.grievanceMessage.deleteMany({});
  await prisma.grievanceTicket.deleteMany({});
  await prisma.reimbursementClaim.deleteMany({});
  await prisma.leaveRequest.deleteMany({});
  await prisma.attendanceLog.deleteMany({});
  await prisma.payoutBatch.deleteMany({});
  await prisma.dailyLedgerEntry.deleteMany({});
  await prisma.monthlyChallan.deleteMany({});
  await prisma.invoice.deleteMany({});
  await prisma.loanKitRequest.deleteMany({});
  await prisma.workerContractorMapping.deleteMany({});
  await prisma.workSite.deleteMany({});
  await prisma.worker.deleteMany({});
  await prisma.contractor.deleteMany({});
  await prisma.user.deleteMany({});

  const passwordHash = bcrypt.hashSync('password123', 10);

  // 1. Super Admin
  const adminUser = await prisma.user.create({
    data: {
      phone: '9847000001',
      name: 'Anjali Pillai',
      email: 'admin@shortedge.in',
      role: 'SUPER_ADMIN',
      language: 'en',
      passwordHash,
      isVerified: true,
    },
  });
  console.log('✓ Super Admin created:', adminUser.name);

  // 2. Contractor A (Mode A: Non-GST SaaS)
  const contractorAUser = await prisma.user.create({
    data: {
      phone: '9847111222',
      name: 'Anoop K. Menon',
      email: 'anoop.menon@painters.kerala.in',
      role: 'CONTRACTOR',
      language: 'ml',
      passwordHash,
      isVerified: true,
    },
  });

  const contractorA = await prisma.contractor.create({
    data: {
      userId: contractorAUser.id,
      businessName: 'Anoop Menon Painting & Decorators',
      tradeCategory: 'Painting & Surface Coating',
      proprietorPan: 'AAAPM1234F',
      aadhaarNumber: '9876-5432-1098',
      udyamNumber: 'UDYAM-KL-07-0023451',
      bankAccountNo: '918237465012',
      bankIfsc: 'SBIN0070142',
      bankName: 'State Bank of India, MG Road Kochi Branch',
      mode: 'NON_GST_SAAS',
      gstin: null,
      epfoEstCode: 'KR/KCH/0048123/000',
      esicEstCode: '47000123450000999',
      isKycApproved: true,
      escrowBalance: 0.0,
      feePerWorker: 250.0,
      cumulativeTurnover: 1640000.0, // Approaching ₹20 Lakhs warning threshold!
    },
  });
  console.log('✓ Contractor A (Non-GST SaaS):', contractorA.businessName);

  // 3. Contractor B (Mode B: GST EOR)
  const contractorBUser = await prisma.user.create({
    data: {
      phone: '9847222333',
      name: 'Reji Varghese',
      email: 'reji@smartfacility.co.in',
      role: 'CONTRACTOR',
      language: 'en',
      passwordHash,
      isVerified: true,
    },
  });

  const contractorB = await prisma.contractor.create({
    data: {
      userId: contractorBUser.id,
      businessName: 'Kochi Smart Facility Solutions Pvt Ltd',
      tradeCategory: 'Housekeeping & Facility Maintenance',
      proprietorPan: 'AABCK5678R',
      aadhaarNumber: '8765-4321-0987',
      udyamNumber: 'UDYAM-KL-07-0098712',
      bankAccountNo: '004405001298',
      bankIfsc: 'HDFC0000044',
      bankName: 'HDFC Bank, Ravipuram Branch Kochi',
      mode: 'GST_EOR',
      gstin: '32AABCK5678R1Z5',
      epfoEstCode: 'KR/KCH/0099231/000',
      esicEstCode: '47000998810000888',
      isKycApproved: true,
      escrowBalance: 82500.0, // Healthy 5-day rolling advance buffer
      feePerWorker: 500.0,
      cumulativeTurnover: 4850000.0,
    },
  });
  console.log('✓ Contractor B (GST EOR):', contractorB.businessName);

  // 4. Work Sites
  const siteA1 = await prisma.workSite.create({
    data: {
      contractorId: contractorA.id,
      name: 'Marine Drive Luxury Waterfront Villas',
      clientName: 'Skyline Builders & Developers',
      location: 'Marine Drive, Ernakulam',
      address: 'Plot 14-B, Rainbow Bridge Promenade, Marine Drive, Kochi - 682031',
      isActive: true,
    },
  });

  const siteA2 = await prisma.workSite.create({
    data: {
      contractorId: contractorA.id,
      name: 'Panampilly Nagar Boutique Commercial',
      clientName: 'Asset Homes Pvt Ltd',
      location: 'Panampilly Nagar, Kochi',
      address: 'Main Avenue, Panampilly Nagar, Ernakulam - 682036',
      isActive: true,
    },
  });

  const siteB1 = await prisma.workSite.create({
    data: {
      contractorId: contractorB.id,
      name: 'Kakkanad Infopark Phase II Campus',
      clientName: 'Infopark Kerala',
      location: 'Kakkanad, Kochi',
      address: 'Tower Beta, Infopark Phase II, Kakkanad, Kochi - 682042',
      isActive: true,
    },
  });

  // 5. 7 Mapped Workers for Contractor A (7-Worker Voluntary EPF/ESIC Setup)
  const workersData = [
    {
      phone: '9847333001',
      name: 'Suresh Kumar',
      email: 'suresh.painter@shortedge.test',
      language: 'ml',
      tradeRole: 'SKILLED_PAINTER' as TradeRole,
      aadhaar: '5432-8765-1234',
      pan: 'ABCPS1234P',
      bankAcc: '671239845012',
      ifsc: 'SBIN0070142',
      bankName: 'State Bank of India, MG Road',
      upiId: 'sureshkumar@okaxis',
      uan: '101829402911',
      esic: '4719283748',
      wageMode: 'DAILY_CTC' as WageCalculationMode,
      dailyRate: 950.0, // Section 31(3): reverse calculates to ~865 gross
      nomineeName: 'Lekha Suresh',
      nomineeRelation: 'Wife',
      siteId: siteA1.id,
    },
    {
      phone: '9847333002',
      name: 'Rajesh Nair',
      email: 'rajesh.nair@shortedge.test',
      language: 'ml',
      tradeRole: 'SKILLED_PAINTER' as TradeRole,
      aadhaar: '6543-9876-2345',
      pan: 'ABCPR2345N',
      bankAcc: '671239845013',
      ifsc: 'SBIN0070142',
      bankName: 'State Bank of India, MG Road',
      upiId: 'rajeshnair@sbi',
      uan: '101829402912',
      esic: '4719283749',
      wageMode: 'DAILY_CTC' as WageCalculationMode,
      dailyRate: 950.0,
      nomineeName: 'Geetha Nair',
      nomineeRelation: 'Wife',
      siteId: siteA1.id,
    },
    {
      phone: '9847333003',
      name: 'Maniyan P.',
      email: 'maniyan.p@shortedge.test',
      language: 'ml',
      tradeRole: 'HELPER' as TradeRole,
      aadhaar: '7654-0987-3456',
      pan: 'ABCYM3456M',
      bankAcc: '671239845014',
      ifsc: 'SBIN0070142',
      bankName: 'State Bank of India, MG Road',
      upiId: 'maniyan@upi',
      uan: '101829402913',
      esic: '4719283750',
      wageMode: 'DAILY_CTC' as WageCalculationMode,
      dailyRate: 800.0,
      nomineeName: 'Sarojini P.',
      nomineeRelation: 'Mother',
      siteId: siteA1.id,
    },
    {
      phone: '9847333004',
      name: 'Biju Varghese',
      email: 'biju.v@shortedge.test',
      language: 'ml',
      tradeRole: 'HELPER' as TradeRole,
      aadhaar: '8765-1098-4567',
      pan: 'ABCVB4567B',
      bankAcc: '671239845015',
      ifsc: 'SBIN0070142',
      bankName: 'State Bank of India, MG Road',
      upiId: 'bijuv@ybl',
      uan: '101829402914',
      esic: '4719283751',
      wageMode: 'DAILY_CTC' as WageCalculationMode,
      dailyRate: 800.0,
      nomineeName: 'Mariamma Varghese',
      nomineeRelation: 'Wife',
      siteId: siteA2.id,
    },
    {
      phone: '9847333005',
      name: 'Aneesh Thomas',
      email: 'aneesh.t@shortedge.test',
      language: 'en',
      tradeRole: 'SUPERVISOR' as TradeRole,
      aadhaar: '9876-2109-5678',
      pan: 'ABCTA5678A',
      bankAcc: '671239845016',
      ifsc: 'SBIN0070142',
      bankName: 'State Bank of India, MG Road',
      upiId: 'aneesh.supervisor@oksbi',
      uan: '101829402915',
      esic: '4719283752',
      wageMode: 'DAILY_CTC' as WageCalculationMode,
      dailyRate: 1200.0,
      nomineeName: 'Riya Thomas',
      nomineeRelation: 'Wife',
      siteId: siteA1.id,
    },
    {
      phone: '9847333006',
      name: 'Pradeep Kumar',
      email: 'pradeep.k@shortedge.test',
      language: 'ml',
      tradeRole: 'SKILLED_PAINTER' as TradeRole,
      aadhaar: '4321-7654-6789',
      pan: 'ABCPK6789K',
      bankAcc: '671239845017',
      ifsc: 'SBIN0070142',
      bankName: 'State Bank of India, MG Road',
      upiId: 'pradeep.paint@paytm',
      uan: '101829402916',
      esic: '4719283753',
      wageMode: 'DAILY_CTC' as WageCalculationMode,
      dailyRate: 950.0,
      nomineeName: 'Ambili P.',
      nomineeRelation: 'Wife',
      siteId: siteA2.id,
    },
    {
      phone: '9847333007',
      name: 'Santhosh K.',
      email: 'santhosh.k@shortedge.test',
      language: 'ml',
      tradeRole: 'HELPER' as TradeRole,
      aadhaar: '3210-6543-7890',
      pan: 'ABCKS7890S',
      bankAcc: '671239845018',
      ifsc: 'SBIN0070142',
      bankName: 'State Bank of India, MG Road',
      upiId: 'santhoshk@fbl',
      uan: '101829402917',
      esic: '4719283754',
      wageMode: 'DAILY_CTC' as WageCalculationMode,
      dailyRate: 800.0,
      nomineeName: 'Radha K.',
      nomineeRelation: 'Mother',
      siteId: siteA2.id,
    },
  ];

  const createdWorkers = [];

  for (const wData of workersData) {
    const user = await prisma.user.create({
      data: {
        phone: wData.phone,
        name: wData.name,
        email: wData.email,
        role: 'WORKER',
        language: wData.language,
        passwordHash,
        isVerified: true,
      },
    });

    const worker = await prisma.worker.create({
      data: {
        userId: user.id,
        tradeRole: wData.tradeRole,
        aadhaarNumber: wData.aadhaar,
        panNumber: wData.pan,
        bankAccountNo: wData.bankAcc,
        bankIfsc: wData.ifsc,
        bankName: wData.bankName,
        upiId: wData.upiId,
        isBankVerified: true,
        pennyDropStatus: 'SUCCESS',
        uanNumber: wData.uan,
        esicNumber: wData.esic,
        nomineeName: wData.nomineeName,
        nomineeRelation: wData.nomineeRelation,
      },
    });

    await prisma.workerContractorMapping.create({
      data: {
        workerId: worker.id,
        contractorId: contractorA.id,
        workSiteId: wData.siteId,
        wageCalculationMode: wData.wageMode,
        declaredDailyRate: wData.dailyRate,
        isActive: true,
        voluntaryConsentSigned: true,
      },
    });

    createdWorkers.push({ ...worker, user, mappingDailyRate: wData.dailyRate, wageMode: wData.wageMode, siteId: wData.siteId });
  }
  console.log(`✓ Created and mapped ${createdWorkers.length} workers for Contractor A`);

  // 6. Generate 26 Working Days of Attendance for November 2026 for Suresh Kumar (Lead Worker)
  const suresh = createdWorkers[0];

  for (let d = 1; d <= 24; d++) {
    const logDate = new Date(2026, 10, d);
    const dayOfWeek = logDate.getDay();
    if (dayOfWeek === 0) continue; // Skip Sundays

    const pay = PayrollEngine.calculateWorkerPay({
      workerId: suresh.id,
      tradeRole: 'SKILLED_PAINTER',
      wageMode: 'DAILY_CTC',
      declaredDailyRate: 950.0,
      daysWorked: 1.0,
      cumulativeWorkingDaysInHalfYear: 75,
    });

    const isToday = d === 24;
    const approvalStatus = isToday ? 'PENDING' : 'APPROVED';
    const payoutStatus = isToday ? 'PENDING' : 'PAID';

    await prisma.attendanceLog.create({
      data: {
        workerId: suresh.id,
        contractorId: contractorA.id,
        workSiteId: siteA1.id,
        date: logDate,
        status: 'PRESENT',
        hoursWorked: 8.0,
        overtimeHours: 0.0,
        declaredDailyRate: pay.declaredDailyRate,
        effectiveDailyGross: pay.effectiveGrossDailyRate,
        basicEarned: pay.basicEarned,
        siteAllowanceEarned: pay.siteAllowanceEarned,
        grossEarned: pay.grossEarned,
        employeePf: pay.employeePf,
        employeeEsic: pay.employeeEsic,
        keralaLwfEmployee: pay.keralaLwfEmployee,
        keralaPtDeduction: pay.keralaPtDeduction,
        netPayable: pay.netPayable,
        employerEps: pay.employerEps,
        employerEpf: pay.employerEpf,
        employerEdliAdmin: pay.employerEdliAdmin,
        employerEsic: pay.employerEsic,
        keralaLwfEmployer: pay.keralaLwfEmployer,
        totalEmployerStatutory: pay.totalEmployerStatutory,
        keralaPtReserveDaily: pay.keralaPtReserveDaily,
        contractorApprovalStatus: approvalStatus,
        approvedAt: isToday ? null : logDate,
        payoutStatus,
      },
    });
  }

  // Also create today's pending attendance for other workers so Contractor has a live approval queue
  for (let i = 1; i < createdWorkers.length; i++) {
    const w = createdWorkers[i];
    const pay = PayrollEngine.calculateWorkerPay({
      workerId: w.id,
      tradeRole: w.tradeRole as TradeRole,
      wageMode: w.wageMode,
      declaredDailyRate: w.mappingDailyRate,
      daysWorked: 1.0,
      cumulativeWorkingDaysInHalfYear: 70,
    });

    await prisma.attendanceLog.create({
      data: {
        workerId: w.id,
        contractorId: contractorA.id,
        workSiteId: w.siteId,
        date: new Date(2026, 10, 24),
        status: 'PRESENT',
        hoursWorked: 8.0,
        declaredDailyRate: pay.declaredDailyRate,
        effectiveDailyGross: pay.effectiveGrossDailyRate,
        basicEarned: pay.basicEarned,
        siteAllowanceEarned: pay.siteAllowanceEarned,
        grossEarned: pay.grossEarned,
        employeePf: pay.employeePf,
        employeeEsic: pay.employeeEsic,
        keralaLwfEmployee: pay.keralaLwfEmployee,
        keralaPtDeduction: pay.keralaPtDeduction,
        netPayable: pay.netPayable,
        employerEps: pay.employerEps,
        employerEpf: pay.employerEpf,
        employerEdliAdmin: pay.employerEdliAdmin,
        employerEsic: pay.employerEsic,
        keralaLwfEmployer: pay.keralaLwfEmployer,
        totalEmployerStatutory: pay.totalEmployerStatutory,
        keralaPtReserveDaily: pay.keralaPtReserveDaily,
        contractorApprovalStatus: 'PENDING',
        payoutStatus: 'PENDING',
      },
    });
  }
  console.log('✓ Seeded realistic attendance records and live pending approvals queue');

  // 7. Payout Batches
  const batch1 = await prisma.payoutBatch.create({
    data: {
      contractorId: contractorA.id,
      batchNumber: 'BATCH-202611-001',
      payoutType: 'WEEKLY_NEFT',
      totalWorkers: 7,
      totalNetWages: 32450.0,
      totalReimbursements: 450.0,
      totalAmount: 32900.0,
      status: 'COMPLETED',
      bankUtrRef: 'SBIN000123891024',
    },
  });

  // 8. Virtual Ledgers
  await prisma.dailyLedgerEntry.create({
    data: {
      contractorId: contractorA.id,
      workerId: suresh.id,
      date: new Date(2026, 10, 23),
      ledgerType: 'NET_PAYOUT',
      amount: 760.0,
      description: 'Daily Evening UPI Salary Disbursal (UTR: UPI-20261123-98214)',
      referenceId: 'UPI-20261123-98214',
    },
  });

  await prisma.dailyLedgerEntry.create({
    data: {
      contractorId: contractorA.id,
      workerId: suresh.id,
      date: new Date(2026, 10, 23),
      ledgerType: 'STATUTORY_RESERVE',
      amount: 154.0,
      description: 'Statutory Reserve Held for Suresh Kumar (EPF + ESIC + LWF)',
      referenceId: 'RES-20261123-01',
    },
  });

  // 9. Reimbursements (1 Contractor Approved, 1 High-Value Pending Admin Approval)
  await prisma.reimbursementClaim.create({
    data: {
      workerId: suresh.id,
      contractorId: contractorA.id,
      workSiteId: siteA1.id,
      category: 'TRAVEL',
      amount: 450.0,
      description: 'Site travel bus ticket and auto fare for exterior touchup materials',
      status: 'PAID',
      contractorApprovedAt: new Date(2026, 10, 20),
      paidInBatchId: batch1.id,
    },
  });

  await prisma.reimbursementClaim.create({
    data: {
      workerId: suresh.id,
      contractorId: contractorA.id,
      workSiteId: siteA1.id,
      category: 'SITE_TOOLS',
      amount: 1850.0, // > ₹1000 routes to Admin Level-2 Approval!
      description: 'Roller sets, masking tape 3M, waterproof sandpaper and safety gloves',
      status: 'PENDING_ADMIN',
      contractorApprovedAt: new Date(2026, 10, 23),
    },
  });

  // 10. Grievance Tickets (1 in progress, 1 escalated to Admin)
  const ticket1 = await prisma.grievanceTicket.create({
    data: {
      workerId: suresh.id,
      contractorId: contractorA.id,
      category: 'PF_ESIC_NOT_CREDITED',
      subject: 'Clarification regarding EPFO UAN passbook sync',
      description: 'Wanted to verify if October EPF contribution has been credited to UAN passbook.',
      status: 'IN_PROGRESS',
      isEscalated: false,
    },
  });

  await prisma.grievanceMessage.create({
    data: {
      ticketId: ticket1.id,
      senderId: suresh.user.id,
      senderRole: 'WORKER',
      message: 'Sir, I checked the EPFO member portal yesterday, passbook shows credit till September. When will October show?',
    },
  });

  await prisma.grievanceMessage.create({
    data: {
      ticketId: ticket1.id,
      senderId: contractorAUser.id,
      senderRole: 'CONTRACTOR',
      message: 'October challan was remitted on Nov 14th TRRN 101239849102. EPFO server takes 3-4 working days to reflect in passbook.',
    },
  });

  const ticket2 = await prisma.grievanceTicket.create({
    data: {
      workerId: createdWorkers[1].id,
      contractorId: contractorA.id,
      category: 'SITE_SAFETY',
      subject: 'Exterior Scaffolding Safety Harness requirement at Marine Drive',
      description: '14th floor exterior painting requires dual lanyard safety harnesses and safety nets.',
      status: 'ESCALATED',
      isEscalated: true,
      escalatedAt: new Date(2026, 10, 22),
    },
  });

  await prisma.grievanceMessage.create({
    data: {
      ticketId: ticket2.id,
      senderId: createdWorkers[1].user.id,
      senderRole: 'WORKER',
      message: '48 hours have passed and harnesses need to be certified before height work commences.',
    },
  });

  // 11. Platform Invoices
  await prisma.invoice.create({
    data: {
      contractorId: contractorA.id,
      invoiceNumber: 'INV-202610-001',
      month: 10,
      year: 2026,
      sacCode: '9985',
      mode: 'NON_GST_SAAS',
      workerCount: 7,
      feePerWorker: 250.0,
      platformServiceFee: 1750.0,
      taxableValue: 1750.0,
      cgst: 0.0,
      sgst: 0.0,
      totalGst: 0.0,
      totalInvoiceAmount: 1750.0,
      tdsDeduction: 0.0,
      netPayable: 1750.0,
      status: 'PAID',
      paidAt: new Date(2026, 10, 5),
    },
  });

  // Mode B invoice with 18% GST
  const gstBreakdown = PayrollEngine.calculateGstInvoice({
    contractorId: contractorB.id,
    mode: 'GST_EOR',
    month: 10,
    year: 2026,
    workerCount: 4,
    grossWages: 78000.0,
    employerStatutory: 7605.0,
    approvedReimbursements: 2500.0,
    customFeePerWorker: 500.0,
  });

  await prisma.invoice.create({
    data: {
      contractorId: contractorB.id,
      invoiceNumber: 'INV-202610-002',
      month: 10,
      year: 2026,
      sacCode: gstBreakdown.sacCode,
      mode: gstBreakdown.mode,
      workerCount: gstBreakdown.workerCount,
      feePerWorker: gstBreakdown.feePerWorker,
      platformServiceFee: gstBreakdown.platformServiceFee,
      grossWages: gstBreakdown.grossWages,
      employerStatutory: gstBreakdown.employerStatutory,
      reimbursements: gstBreakdown.reimbursements,
      taxableValue: gstBreakdown.taxableValue,
      cgst: gstBreakdown.cgst,
      sgst: gstBreakdown.sgst,
      totalGst: gstBreakdown.totalGst,
      totalInvoiceAmount: gstBreakdown.totalInvoiceAmount,
      tdsDeduction: gstBreakdown.tdsDeduction,
      netPayable: gstBreakdown.netPayable,
      status: 'PAID',
      paidAt: new Date(2026, 10, 6),
    },
  });

  // 12. Worker Loan Kit
  await prisma.loanKitRequest.create({
    data: {
      workerId: suresh.id,
      status: 'GENERATED',
    },
  });

  // 13. Monthly Statutory Challans (EPFO ECR, ESIC, LWF, PT)
  await prisma.monthlyChallan.create({
    data: {
      contractorId: contractorA.id,
      month: 10,
      year: 2026,
      challanType: 'EPFO_ECR',
      totalWorkers: 7,
      totalWages: 140000.0,
      employeeShare: 16800.0,
      employerShare: 18200.0,
      totalChallanAmount: 35000.0,
      challanReference: 'TRRN-101239849102',
      status: 'VERIFIED',
    },
  });

  await prisma.monthlyChallan.create({
    data: {
      contractorId: contractorA.id,
      month: 10,
      year: 2026,
      challanType: 'ESIC_MONTHLY',
      totalWorkers: 7,
      totalWages: 140000.0,
      employeeShare: 1050.0,
      employerShare: 4550.0,
      totalChallanAmount: 5600.0,
      challanReference: 'ESIC-CP-471209384',
      status: 'VERIFIED',
    },
  });

  console.log('--- Blue-Collar Platform Database Seed Completed Successfully ---');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
