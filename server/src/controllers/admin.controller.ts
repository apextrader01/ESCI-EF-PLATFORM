import { Response } from 'express';
import prisma from '../config/prisma';
import { AuthRequest } from '../middleware/auth';
import { CashfreeService } from '../services/cashfree.service';
import { StatutoryFilingService } from '../services/statutoryFiling.service';

/**
 * Super Admin Executive Dashboard Overview
 */
export const getAdminDashboard = async (req: AuthRequest, res: Response) => {
  try {
    const [
      totalContractors,
      nonGstContractors,
      gstContractors,
      totalWorkers,
      verifiedWorkers,
      pendingKycContractors,
      pendingAdminReimbursements,
      escalatedGrievances,
      allContractors,
      challans,
    ] = await Promise.all([
      prisma.contractor.count(),
      prisma.contractor.count({ where: { mode: 'NON_GST_SAAS' } }),
      prisma.contractor.count({ where: { mode: 'GST_EOR' } }),
      prisma.worker.count(),
      prisma.worker.count({ where: { isBankVerified: true } }),
      prisma.contractor.count({ where: { isKycApproved: false } }),
      prisma.reimbursementClaim.count({
        where: {
          OR: [
            { status: 'PENDING_ADMIN' },
            { amount: { gte: 1000 }, status: 'PENDING_CONTRACTOR' },
          ],
        },
      }),
      prisma.grievanceTicket.count({ where: { status: 'ESCALATED' } }),
      prisma.contractor.findMany({
        where: { mode: 'NON_GST_SAAS' },
        select: { id: true, businessName: true, cumulativeTurnover: true, proprietorPan: true },
      }),
      prisma.monthlyChallan.findMany(),
    ]);

    // Turnover threshold alert for Non-GST contractors (Alert at ₹15 Lakhs, Mandatory at ₹20 Lakhs)
    const turnoverAlertContractors = allContractors
      .filter((c) => c.cumulativeTurnover >= 1500000)
      .map((c) => ({
        id: c.id,
        businessName: c.businessName,
        turnoverYtd: c.cumulativeTurnover,
        thresholdPercent: Math.min(100, Math.round((c.cumulativeTurnover / 2000000) * 100)),
        status: c.cumulativeTurnover >= 2000000 ? 'MANDATORY_GST_BREACH' : 'NEARING_LIMIT',
      }));

    // Statutory reserve sums
    const totalEpfoReserve = challans
      .filter((c) => c.challanType === 'EPFO_ECR')
      .reduce((sum, c) => sum + c.totalChallanAmount, 0);
    const totalEsicReserve = challans
      .filter((c) => c.challanType === 'ESIC_MONTHLY')
      .reduce((sum, c) => sum + c.totalChallanAmount, 0);
    const totalLwfReserve = challans
      .filter((c) => c.challanType === 'KERALA_LWF')
      .reduce((sum, c) => sum + c.totalChallanAmount, 0);
    const totalPtReserve = challans
      .filter((c) => c.challanType === 'KERALA_PT')
      .reduce((sum, c) => sum + c.totalChallanAmount, 0);

    return res.status(200).json({
      success: true,
      stats: {
        contractors: {
          total: totalContractors,
          nonGstSaas: nonGstContractors,
          gstEor: gstContractors,
          pendingKyc: pendingKycContractors,
        },
        workers: {
          total: totalWorkers,
          verified: verifiedWorkers,
          pendingVerification: totalWorkers - verifiedWorkers,
        },
        turnoverAlertContractors,
        statutoryReserves: {
          epfo: totalEpfoReserve,
          esic: totalEsicReserve,
          keralaLwf: totalLwfReserve,
          keralaPt: totalPtReserve,
          total: totalEpfoReserve + totalEsicReserve + totalLwfReserve + totalPtReserve,
        },
        pendingApprovals: {
          kyc: pendingKycContractors,
          reimbursements: pendingAdminReimbursements,
          escalatedGrievances: escalatedGrievances,
        },
      },
    });
  } catch (error: any) {
    console.error('getAdminDashboard error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * List all contractors with compliance details
 */
export const getContractors = async (req: AuthRequest, res: Response) => {
  try {
    const contractors = await prisma.contractor.findMany({
      include: {
        user: { select: { phone: true, email: true, name: true, createdAt: true } },
        workerMappings: { where: { isActive: true } },
        workSites: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    const result = contractors.map((c) => ({
      id: c.id,
      businessName: c.businessName,
      tradeCategory: c.tradeCategory,
      mode: c.mode,
      proprietorPan: c.proprietorPan,
      udyamNumber: c.udyamNumber,
      gstin: c.gstin,
      isKycApproved: c.isKycApproved,
      escrowBalance: c.escrowBalance,
      turnoverYtd: c.cumulativeTurnover,
      activeWorkersCount: c.workerMappings.length,
      sitesCount: c.workSites.length,
      phone: c.user.phone,
      contactName: c.user.name,
      createdAt: c.createdAt,
    }));

    return res.status(200).json({ success: true, contractors: result });
  } catch (error: any) {
    console.error('getContractors error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Update Contractor KYC Status
 */
export const updateContractorKyc = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { isKycApproved } = req.body;

    const contractor = await prisma.contractor.update({
      where: { id },
      data: { isKycApproved: Boolean(isKycApproved) },
    });

    return res.status(200).json({
      success: true,
      message: `Contractor KYC ${contractor.isKycApproved ? 'Approved' : 'Pending'}`,
      contractor,
    });
  } catch (error: any) {
    console.error('updateContractorKyc error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * List all workers with bank verification status
 */
export const getWorkers = async (req: AuthRequest, res: Response) => {
  try {
    const workers = await prisma.worker.findMany({
      include: {
        user: { select: { phone: true, name: true, createdAt: true } },
        contractorMappings: {
          where: { isActive: true },
          include: { contractor: { select: { businessName: true, mode: true } } },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const result = workers.map((w) => ({
      id: w.id,
      name: w.user.name,
      phone: w.user.phone,
      tradeRole: w.tradeRole,
      uanNumber: w.uanNumber,
      esicNumber: w.esicNumber,
      bankName: w.bankName,
      bankAccountNo: w.bankAccountNo,
      bankIfsc: w.bankIfsc,
      isBankVerified: w.isBankVerified,
      pennyDropStatus: w.pennyDropStatus,
      activeEmployer: w.contractorMappings[0]?.contractor?.businessName || 'Unassigned',
      employerMode: w.contractorMappings[0]?.contractor?.mode || 'N/A',
      createdAt: w.createdAt,
    }));

    return res.status(200).json({ success: true, workers: result });
  } catch (error: any) {
    console.error('getWorkers error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Verify Worker Bank Account via Penny Drop
 */
export const verifyWorkerBank = async (req: AuthRequest, res: Response) => {
  try {
    const { workerId } = req.params;

    const worker = await prisma.worker.findUnique({
      where: { id: workerId },
      include: { user: true },
    });

    if (!worker) {
      return res.status(404).json({ success: false, message: 'Worker not found' });
    }

    if (!worker.bankAccountNo || !worker.bankIfsc) {
      return res.status(400).json({
        success: false,
        message: 'Worker bank account number or IFSC is missing',
      });
    }

    const verification = await CashfreeService.verifyBankAccount(
      worker.bankAccountNo,
      worker.bankIfsc,
      worker.user.name
    );

    if (verification.success && verification.status === 'VALID') {
      const updated = await prisma.worker.update({
        where: { id: workerId },
        data: {
          isBankVerified: true,
          pennyDropStatus: 'SUCCESS',
        },
      });

      return res.status(200).json({
        success: true,
        message: 'Bank account successfully verified via Penny Drop',
        verification,
        worker: updated,
      });
    } else {
      return res.status(400).json({
        success: false,
        message: verification.message || 'Penny drop verification failed',
        verification,
      });
    }
  } catch (error: any) {
    console.error('verifyWorkerBank error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Get Level-2 Reimbursement Claims pending Super Admin approval
 */
export const getPendingReimbursements = async (req: AuthRequest, res: Response) => {
  try {
    const claims = await prisma.reimbursementClaim.findMany({
      where: {
        OR: [
          { status: 'PENDING_ADMIN' },
          { amount: { gte: 1000 }, status: 'PENDING_CONTRACTOR' },
        ],
      },
      include: {
        worker: { include: { user: { select: { name: true, phone: true } } } },
        contractor: { select: { businessName: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    const result = claims.map((c) => ({
      id: c.id,
      workerName: c.worker.user.name,
      contractorName: c.contractor.businessName,
      category: c.category,
      amount: c.amount,
      expenseDate: c.createdAt,
      receiptUrl: c.receiptUrl,
      notes: c.description,
      status: c.status,
      createdAt: c.createdAt,
    }));

    return res.status(200).json({ success: true, reimbursements: result });
  } catch (error: any) {
    console.error('getPendingReimbursements error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Super Admin Approval / Rejection of Level-2 Reimbursement Claim
 */
export const approveReimbursement = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { action } = req.body;

    const claim = await prisma.reimbursementClaim.findUnique({ where: { id } });
    if (!claim) {
      return res.status(404).json({ success: false, message: 'Claim not found' });
    }

    const updated = await prisma.reimbursementClaim.update({
      where: { id },
      data: {
        status: action === 'APPROVE' ? 'APPROVED' : 'REJECTED',
        adminApprovedAt: action === 'APPROVE' ? new Date() : null,
      },
    });

    return res.status(200).json({
      success: true,
      message: `Reimbursement claim ${action === 'APPROVE' ? 'Approved' : 'Rejected'} by Super Admin`,
      claim: updated,
    });
  } catch (error: any) {
    console.error('approveReimbursement error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Get Escalated Grievance Tickets (48h unresolved)
 */
export const getEscalatedGrievances = async (req: AuthRequest, res: Response) => {
  try {
    const grievances = await prisma.grievanceTicket.findMany({
      where: {
        OR: [
          { status: 'ESCALATED' },
          { isEscalated: true },
        ],
      },
      include: {
        worker: { include: { user: { select: { name: true, phone: true } } } },
        contractor: { select: { businessName: true } },
        messages: { orderBy: { createdAt: 'asc' } },
      },
      orderBy: { escalatedAt: 'desc' },
    });

    const result = grievances.map((g) => ({
      id: g.id,
      ticketNumber: `TKT-${g.id.slice(-6).toUpperCase()}`,
      workerName: g.worker.user.name,
      contractorName: g.contractor.businessName,
      category: g.category,
      subject: g.subject,
      description: g.description,
      status: g.status,
      isEscalated: g.isEscalated,
      escalatedAt: g.escalatedAt,
      createdAt: g.createdAt,
      messagesCount: g.messages.length,
    }));

    return res.status(200).json({ success: true, grievances: result });
  } catch (error: any) {
    console.error('getEscalatedGrievances error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Super Admin Resolve Grievance Ticket
 */
export const resolveGrievance = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { resolutionNotes } = req.body;

    const grievance = await prisma.grievanceTicket.findUnique({ where: { id } });
    if (!grievance) {
      return res.status(404).json({ success: false, message: 'Grievance ticket not found' });
    }

    const updated = await prisma.grievanceTicket.update({
      where: { id },
      data: {
        status: 'RESOLVED',
        resolutionNotes: resolutionNotes || 'Resolved by Super Admin Operations Desk',
      },
    });

    return res.status(200).json({
      success: true,
      message: 'Grievance ticket marked resolved',
      grievance: updated,
    });
  } catch (error: any) {
    console.error('resolveGrievance error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Billing, SaaS Invoicing & Bank-Loan Referral Commissions
 */
export const getBillingAndCommissions = async (req: AuthRequest, res: Response) => {
  try {
    const [invoices, loanKits] = await Promise.all([
      prisma.invoice.findMany({
        include: { contractor: { select: { businessName: true, mode: true } } },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.loanKitRequest.findMany({
        include: {
          worker: { include: { user: { select: { name: true, phone: true } } } },
        },
        orderBy: { generatedAt: 'desc' },
      }),
    ]);

    const totalSaasRevenue = invoices.reduce((sum, inv) => sum + inv.totalInvoiceAmount, 0);
    const totalGstCollected = invoices.reduce((sum, inv) => sum + inv.totalGst, 0);
    // 1.75% avg commission on loan kit referrals (₹75k avg loan = ₹1,312 per loan)
    const totalLoanCommission = loanKits.length * 1312.5;

    return res.status(200).json({
      success: true,
      summary: {
        totalSaasRevenue,
        totalGstCollected,
        totalLoanCommission,
        activeInvoicesCount: invoices.length,
        disbursedLoansCount: loanKits.length,
      },
      invoices,
      loanKits,
    });
  } catch (error: any) {
    console.error('getBillingAndCommissions error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Statutory Filings & Monthly Challans Summary
 */
export const getStatutoryFilings = async (req: AuthRequest, res: Response) => {
  try {
    const challans = await prisma.monthlyChallan.findMany({
      include: { contractor: { select: { businessName: true, mode: true } } },
      orderBy: { createdAt: 'desc' },
    });

    return res.status(200).json({
      success: true,
      challans,
    });
  } catch (error: any) {
    console.error('getStatutoryFilings error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Download EPFO ECR Text File with `#~#` Delimiter
 */
export const downloadEpfoEcr = async (req: AuthRequest, res: Response) => {
  try {
    const workers = await prisma.worker.findMany({
      include: {
        user: true,
        attendanceLogs: {
          where: { contractorApprovalStatus: 'APPROVED' },
        },
      },
    });

    const records = workers.map((w) => {
      const daysWorked = w.attendanceLogs.length || 24;
      const earnedBasic = Math.min(25000, Math.round(daysWorked * 432.5));
      const eePf = Math.round(earnedBasic * 0.12);
      const eps = Math.round(earnedBasic * 0.0833);
      const erDiff = eePf - eps;

      return {
        uan: w.uanNumber || '101987654321',
        memberName: w.user.name,
        grossWages: Math.round(daysWorked * 865),
        epfWages: earnedBasic,
        epsWages: earnedBasic,
        edliWages: earnedBasic,
        eeShare: eePf,
        epsShare: eps,
        erEpfDiff: erDiff,
        ncpDays: Math.max(0, 26 - daysWorked),
      };
    });

    const ecrText = StatutoryFilingService.generateEpfoEcrText(records);

    res.setHeader('Content-Type', 'text/plain');
    res.setHeader('Content-Disposition', 'attachment; filename="EPFO_ECR_Nov2026.txt"');
    return res.status(200).send(ecrText);
  } catch (error: any) {
    console.error('downloadEpfoEcr error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Download ESIC Monthly Return CSV
 */
export const downloadEsicMonthly = async (req: AuthRequest, res: Response) => {
  try {
    const workers = await prisma.worker.findMany({
      include: {
        user: true,
        attendanceLogs: {
          where: { contractorApprovalStatus: 'APPROVED' },
        },
      },
    });

    // ESIC ceiling rule: only workers with monthly gross wages <= ₹21,000
    const records = workers
      .map((w) => {
        const daysWorked = w.attendanceLogs.length || 24;
        const totalGross = Math.round(daysWorked * (w.tradeRole.includes('Helper') ? 728 : 865));
        const ipShare = Math.ceil(totalGross * 0.0075);
        const erShare = Math.ceil(totalGross * 0.0325);

        return {
          ipNumber: w.esicNumber || '5401234567',
          ipName: w.user.name,
          daysWorked,
          totalMonthlyWages: totalGross,
          ipContribution: ipShare,
          employerContribution: erShare,
        };
      })
      .filter((r) => r.totalMonthlyWages <= 21000);

    const csvData = StatutoryFilingService.generateEsicMonthlyCsv(records);

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="ESIC_Monthly_Nov2026.csv"');
    return res.status(200).send(csvData);
  } catch (error: any) {
    console.error('downloadEsicMonthly error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};
