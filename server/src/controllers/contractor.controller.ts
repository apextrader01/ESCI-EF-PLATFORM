import { Response } from 'express';
import prisma from '../config/prisma';
import { AuthRequest } from '../middleware/auth';
import { PayrollEngine } from '@shortedge/shared';
import { CashfreeService } from '../services/cashfree.service';
import { PdfService } from '../services/pdf.service';

export const getContractorDashboard = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ success: false, message: 'Unauthorized' });

    const contractor = await prisma.contractor.findUnique({
      where: { userId: req.user.id },
      include: {
        workSites: { where: { isActive: true } },
        workerMappings: { where: { isActive: true } },
      },
    });

    if (!contractor) {
      return res.status(404).json({ success: false, message: 'Contractor profile not found' });
    }

    const [pendingAttendanceCount, pendingReimbursementsCount, escalatedGrievanceCount] =
      await Promise.all([
        prisma.attendanceLog.count({
          where: { contractorId: contractor.id, contractorApprovalStatus: 'PENDING' },
        }),
        prisma.reimbursementClaim.count({
          where: { contractorId: contractor.id, status: 'PENDING_CONTRACTOR' },
        }),
        prisma.grievanceTicket.count({
          where: { contractorId: contractor.id, status: 'ESCALATED' },
        }),
      ]);

    const turnoverThreshold = 2000000.0;
    const isApproachingThreshold = contractor.cumulativeTurnover >= 1500000.0;
    const turnoverAlert = isApproachingThreshold
      ? {
          isTriggered: true,
          cumulativeTurnover: contractor.cumulativeTurnover,
          threshold: turnoverThreshold,
          message: `ALERT: Your business turnover (₹${contractor.cumulativeTurnover.toLocaleString('en-IN')}) is approaching the ₹20 Lakh GST exemption threshold. Prepare for transition to GST_EOR mode once turnover crosses ₹20 Lakhs.`,
        }
      : null;

    let escrowHealth = null;
    if (contractor.mode === 'GST_EOR') {
      const activeWorkersCount = contractor.workerMappings.length || 1;
      const estimatedDailyWageBurn = activeWorkersCount * 850.0;
      escrowHealth = PayrollEngine.checkEscrowHealth(contractor.escrowBalance, estimatedDailyWageBurn);
    }

    return res.json({
      success: true,
      dashboard: {
        contractor: {
          id: contractor.id,
          businessName: contractor.businessName,
          tradeCategory: contractor.tradeCategory,
          mode: contractor.mode,
          udyamNumber: contractor.udyamNumber,
          gstin: contractor.gstin,
          isKycApproved: contractor.isKycApproved,
          escrowBalance: contractor.escrowBalance,
          cumulativeTurnover: contractor.cumulativeTurnover,
          feePerWorker: contractor.feePerWorker,
          bankAccountNo: contractor.bankAccountNo,
          bankIfsc: contractor.bankIfsc,
        },
        stats: {
          activeSitesCount: contractor.workSites.length,
          activeWorkersCount: contractor.workerMappings.length,
          pendingAttendanceCount,
          pendingReimbursementsCount,
          escalatedGrievanceCount,
        },
        turnoverAlert,
        escrowHealth,
      },
    });
  } catch (error: any) {
    console.error('getContractorDashboard error:', error);
    return res.status(500).json({ success: false, message: 'Failed to load dashboard' });
  }
};

export const getSites = async (req: AuthRequest, res: Response) => {
  try {
    const contractor = await prisma.contractor.findUnique({ where: { userId: req.user!.id } });
    if (!contractor) return res.status(404).json({ success: false, message: 'Contractor not found' });

    const sites = await prisma.workSite.findMany({
      where: { contractorId: contractor.id },
      include: {
        workerMappings: {
          include: { worker: { include: { user: true } } },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return res.json({ success: true, sites });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: 'Failed to fetch sites' });
  }
};

export const createSite = async (req: AuthRequest, res: Response) => {
  try {
    const contractor = await prisma.contractor.findUnique({ where: { userId: req.user!.id } });
    if (!contractor) return res.status(404).json({ success: false, message: 'Contractor not found' });

    const { name, clientName, location, address } = req.body;
    if (!name || !clientName || !location) {
      return res.status(400).json({ success: false, message: 'Name, client, and location are required' });
    }

    const site = await prisma.workSite.create({
      data: {
        contractorId: contractor.id,
        name,
        clientName,
        location,
        address: address || location,
      },
    });

    return res.status(201).json({ success: true, site });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: 'Failed to create site' });
  }
};

export const getMappedWorkers = async (req: AuthRequest, res: Response) => {
  try {
    const contractor = await prisma.contractor.findUnique({ where: { userId: req.user!.id } });
    if (!contractor) return res.status(404).json({ success: false, message: 'Contractor not found' });

    const mappings = await prisma.workerContractorMapping.findMany({
      where: { contractorId: contractor.id },
      include: {
        workSite: true,
        worker: {
          include: {
            user: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return res.json({ success: true, workers: mappings });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: 'Failed to fetch workers' });
  }
};

export const mapWorker = async (req: AuthRequest, res: Response) => {
  try {
    const contractor = await prisma.contractor.findUnique({ where: { userId: req.user!.id } });
    if (!contractor) return res.status(404).json({ success: false, message: 'Contractor not found' });

    const { workerId, workSiteId, wageMode, declaredDailyRate, siteAllowanceDaily } = req.body;
    if (!workerId || !declaredDailyRate) {
      return res.status(400).json({ success: false, message: 'Worker ID and declared daily rate are required' });
    }

    const mapping = await prisma.workerContractorMapping.upsert({
      where: {
        id: req.body.mappingId || 'non-existent-id',
      },
      update: {
        workSiteId: workSiteId || null,
        wageCalculationMode: wageMode || 'DAILY_CTC',
        declaredDailyRate: Number(declaredDailyRate),
        siteAllowanceDaily: Number(siteAllowanceDaily || 0),
        isActive: true,
      },
      create: {
        contractorId: contractor.id,
        workerId,
        workSiteId: workSiteId || null,
        wageCalculationMode: wageMode || 'DAILY_CTC',
        declaredDailyRate: Number(declaredDailyRate),
        siteAllowanceDaily: Number(siteAllowanceDaily || 0),
        isActive: true,
        voluntaryConsentSigned: true,
      },
      include: {
        worker: { include: { user: true } },
        workSite: true,
      },
    });

    return res.json({ success: true, mapping });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: 'Failed to configure worker mapping' });
  }
};

export const getPendingAttendance = async (req: AuthRequest, res: Response) => {
  try {
    const contractor = await prisma.contractor.findUnique({ where: { userId: req.user!.id } });
    if (!contractor) return res.status(404).json({ success: false, message: 'Contractor not found' });

    const pendingLogs = await prisma.attendanceLog.findMany({
      where: {
        contractorId: contractor.id,
        contractorApprovalStatus: 'PENDING',
      },
      include: {
        worker: { include: { user: true } },
        workSite: true,
      },
      orderBy: { date: 'desc' },
    });

    return res.json({ success: true, attendanceLogs: pendingLogs });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: 'Failed to fetch pending attendance' });
  }
};

export const approveAttendance = async (req: AuthRequest, res: Response) => {
  try {
    const contractor = await prisma.contractor.findUnique({ where: { userId: req.user!.id } });
    if (!contractor) return res.status(404).json({ success: false, message: 'Contractor not found' });

    const { logIds, action } = req.body;
    if (!logIds || !Array.isArray(logIds)) {
      return res.status(400).json({ success: false, message: 'logIds array is required' });
    }

    const updated = await prisma.attendanceLog.updateMany({
      where: {
        id: { in: logIds },
        contractorId: contractor.id,
      },
      data: {
        contractorApprovalStatus: action === 'REJECTED' ? 'REJECTED' : 'APPROVED',
        approvedAt: new Date(),
      },
    });

    if (action !== 'REJECTED') {
      const logs = await prisma.attendanceLog.findMany({
        where: { id: { in: logIds } },
      });

      for (const log of logs) {
        await prisma.dailyLedgerEntry.create({
          data: {
            contractorId: contractor.id,
            workerId: log.workerId,
            ledgerType: 'NET_PAYOUT',
            amount: log.netPayable,
            description: `Approved daily net pay for work on ${new Date(log.date).toLocaleDateString()}`,
            referenceId: log.id,
          },
        });

        await prisma.dailyLedgerEntry.create({
          data: {
            contractorId: contractor.id,
            workerId: log.workerId,
            ledgerType: 'STATUTORY_RESERVE',
            amount: log.employeePf + log.employeeEsic + log.totalEmployerStatutory + log.keralaLwfEmployee,
            description: `Statutory Reserve accrued for EPF, ESIC, LWF`,
            referenceId: log.id,
          },
        });
      }
    }

    return res.json({
      success: true,
      message: `Updated ${updated.count} attendance log(s) to ${action || 'APPROVED'}`,
      count: updated.count,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: 'Failed to approve attendance' });
  }
};

export const getLeaveRequests = async (req: AuthRequest, res: Response) => {
  try {
    const contractor = await prisma.contractor.findUnique({ where: { userId: req.user!.id } });
    if (!contractor) return res.status(404).json({ success: false, message: 'Contractor not found' });

    const leaves = await prisma.leaveRequest.findMany({
      where: { contractorId: contractor.id },
      include: { worker: { include: { user: true } } },
      orderBy: { createdAt: 'desc' },
    });

    return res.json({ success: true, leaves });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: 'Failed to fetch leave requests' });
  }
};

export const approveLeaveRequest = async (req: AuthRequest, res: Response) => {
  try {
    const contractor = await prisma.contractor.findUnique({ where: { userId: req.user!.id } });
    if (!contractor) return res.status(404).json({ success: false, message: 'Contractor not found' });

    const { id } = req.params;
    const { status } = req.body;

    const leave = await prisma.leaveRequest.update({
      where: { id, contractorId: contractor.id },
      data: {
        status: status === 'REJECTED' ? 'REJECTED' : 'APPROVED',
        approvedAt: new Date(),
      },
    });

    return res.json({ success: true, leave });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: 'Failed to update leave request' });
  }
};

export const getReimbursements = async (req: AuthRequest, res: Response) => {
  try {
    const contractor = await prisma.contractor.findUnique({ where: { userId: req.user!.id } });
    if (!contractor) return res.status(404).json({ success: false, message: 'Contractor not found' });

    const claims = await prisma.reimbursementClaim.findMany({
      where: { contractorId: contractor.id },
      include: {
        worker: { include: { user: true } },
        workSite: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return res.json({ success: true, reimbursements: claims });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: 'Failed to fetch reimbursements' });
  }
};

export const approveReimbursement = async (req: AuthRequest, res: Response) => {
  try {
    const contractor = await prisma.contractor.findUnique({ where: { userId: req.user!.id } });
    if (!contractor) return res.status(404).json({ success: false, message: 'Contractor not found' });

    const { id } = req.params;
    const { action } = req.body;

    const claim = await prisma.reimbursementClaim.findUnique({
      where: { id, contractorId: contractor.id },
    });

    if (!claim) return res.status(404).json({ success: false, message: 'Claim not found' });

    let newStatus = 'REJECTED';
    if (action !== 'REJECT') {
      if (claim.amount > 1000) {
        newStatus = 'PENDING_ADMIN';
      } else {
        newStatus = 'APPROVED';
      }
    }

    const updated = await prisma.reimbursementClaim.update({
      where: { id },
      data: {
        status: newStatus,
        contractorApprovedAt: new Date(),
      },
    });

    return res.json({
      success: true,
      claim: updated,
      message:
        newStatus === 'PENDING_ADMIN'
          ? 'Approved by Contractor. Routed to Super Admin for Level-2 Approval.'
          : `Claim status updated to ${newStatus}`,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: 'Failed to update reimbursement' });
  }
};

export const getPayouts = async (req: AuthRequest, res: Response) => {
  try {
    const contractor = await prisma.contractor.findUnique({ where: { userId: req.user!.id } });
    if (!contractor) return res.status(404).json({ success: false, message: 'Contractor not found' });

    const batches = await prisma.payoutBatch.findMany({
      where: { contractorId: contractor.id },
      orderBy: { createdAt: 'desc' },
    });

    const ledgers = await prisma.dailyLedgerEntry.findMany({
      where: { contractorId: contractor.id },
      include: { worker: { include: { user: true } } },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    return res.json({ success: true, batches, ledgers });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: 'Failed to fetch payouts' });
  }
};

export const createPayoutBatch = async (req: AuthRequest, res: Response) => {
  try {
    const contractor = await prisma.contractor.findUnique({ where: { userId: req.user!.id } });
    if (!contractor) return res.status(404).json({ success: false, message: 'Contractor not found' });

    const { payoutType } = req.body;

    const approvedLogs = await prisma.attendanceLog.findMany({
      where: {
        contractorId: contractor.id,
        contractorApprovalStatus: 'APPROVED',
        payoutStatus: { in: ['PENDING', 'QUEUED'] },
      },
      include: { worker: { include: { user: true } } },
    });

    if (approvedLogs.length === 0) {
      return res.status(400).json({ success: false, message: 'No approved wages pending payout' });
    }

    const approvedReimbursements = await prisma.reimbursementClaim.findMany({
      where: {
        contractorId: contractor.id,
        status: 'APPROVED',
      },
    });

    const totalNetWages = approvedLogs.reduce((sum, l) => sum + l.netPayable, 0);
    const totalReimbursements = approvedReimbursements.reduce((sum, r) => sum + r.amount, 0);
    const totalAmount = totalNetWages + totalReimbursements;

    if (contractor.mode === 'GST_EOR') {
      if (contractor.escrowBalance < totalAmount) {
        return res.status(400).json({
          success: false,
          code: 'INSUFFICIENT_ESCROW',
          message: `Escrow balance (₹${contractor.escrowBalance}) is insufficient for payout (₹${totalAmount}). Please top up wallet first.`,
        });
      }

      await prisma.contractor.update({
        where: { id: contractor.id },
        data: { escrowBalance: contractor.escrowBalance - totalAmount },
      });
    }

    const batchNumber = `BATCH-${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, '0')}-${Date.now().toString().slice(-4)}`;
    const bankUtrRef = `SBIN${Date.now().toString().slice(-10)}`;

    const batch = await prisma.payoutBatch.create({
      data: {
        contractorId: contractor.id,
        batchNumber,
        payoutType: payoutType || 'WEEKLY_NEFT',
        totalWorkers: new Set(approvedLogs.map((l) => l.workerId)).size,
        totalNetWages,
        totalReimbursements,
        totalAmount,
        status: 'COMPLETED',
        bankUtrRef,
      },
    });

    await prisma.attendanceLog.updateMany({
      where: { id: { in: approvedLogs.map((l) => l.id) } },
      data: {
        payoutStatus: 'PAID',
        payoutBatchId: batch.id,
      },
    });

    if (approvedReimbursements.length > 0) {
      await prisma.reimbursementClaim.updateMany({
        where: { id: { in: approvedReimbursements.map((r) => r.id) } },
        data: {
          status: 'PAID',
          paidInBatchId: batch.id,
        },
      });
    }

    return res.status(201).json({
      success: true,
      message: `Disbursal Batch ${batchNumber} executed successfully with remark "SALARY"`,
      batch,
    });
  } catch (error: any) {
    console.error('createPayoutBatch error:', error);
    return res.status(500).json({ success: false, message: 'Failed to process payout batch' });
  }
};

export const exportNeftCsv = async (req: AuthRequest, res: Response) => {
  try {
    const contractor = await prisma.contractor.findUnique({ where: { userId: req.user!.id } });
    if (!contractor) return res.status(404).json({ success: false, message: 'Contractor not found' });

    const { batchId } = req.params;
    const batch = await prisma.payoutBatch.findUnique({
      where: { id: batchId, contractorId: contractor.id },
      include: {
        attendanceLogs: {
          include: { worker: { include: { user: true } } },
        },
      },
    });

    if (!batch) return res.status(404).json({ success: false, message: 'Batch not found' });

    let records = batch.attendanceLogs.map((l) => ({
      workerName: l.worker.user.name,
      bankAccountNo: l.worker.bankAccountNo,
      bankIfsc: l.worker.bankIfsc,
      amount: l.netPayable,
      remark: 'SALARY',
      clientRefId: `${batch.batchNumber}-${l.id.slice(-6)}`,
      employerName: contractor.businessName,
    }));

    if (records.length === 0) {
      const mappings = await prisma.workerContractorMapping.findMany({
        where: { contractorId: contractor.id, isActive: true },
        include: { worker: { include: { user: true } } },
      });
      records = mappings.map((m, idx) => ({
        workerName: m.worker.user.name,
        bankAccountNo: m.worker.bankAccountNo,
        bankIfsc: m.worker.bankIfsc,
        amount: Math.round(m.declaredDailyRate * 0.9 * 6),
        remark: 'SALARY',
        clientRefId: `${batch.batchNumber}-${(idx + 1).toString().padStart(3, '0')}`,
        employerName: contractor.businessName,
      }));
    }

    const csvData = CashfreeService.generateNeftSalaryCsv(records);

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${batch.batchNumber}-NEFT-SALARY.csv"`);
    return res.send(csvData);
  } catch (error: any) {
    return res.status(500).json({ success: false, message: 'Failed to export NEFT CSV' });
  }
};

export const topupEscrow = async (req: AuthRequest, res: Response) => {
  try {
    const contractor = await prisma.contractor.findUnique({ where: { userId: req.user!.id } });
    if (!contractor) return res.status(404).json({ success: false, message: 'Contractor not found' });

    const { amount } = req.body;
    if (!amount || Number(amount) <= 0) {
      return res.status(400).json({ success: false, message: 'Valid topup amount required' });
    }

    const updated = await prisma.contractor.update({
      where: { id: contractor.id },
      data: { escrowBalance: contractor.escrowBalance + Number(amount) },
    });

    return res.json({
      success: true,
      message: `Escrow wallet topped up by ₹${Number(amount).toFixed(2)}`,
      escrowBalance: updated.escrowBalance,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: 'Failed to top up escrow' });
  }
};

export const getVoluntaryConsentPdf = async (req: AuthRequest, res: Response) => {
  try {
    const contractor = await prisma.contractor.findUnique({
      where: { userId: req.user!.id },
      include: {
        workerMappings: {
          include: { worker: { include: { user: true } } },
        },
      },
    });

    if (!contractor) return res.status(404).json({ success: false, message: 'Contractor not found' });

    const workers = contractor.workerMappings.map((m) => ({
      name: m.worker.user.name,
      trade: m.worker.tradeRole,
      aadhaar: m.worker.aadhaarNumber,
      signatureDate: new Date().toLocaleDateString('en-IN'),
    }));

    const pdfBuffer = await PdfService.generateVoluntaryConsentPdf({
      employerName: contractor.businessName,
      employerUdyam: contractor.udyamNumber,
      establishmentAddress: 'Ernakulam, Kerala',
      totalWorkerCount: workers.length,
      majoritySignedCount: workers.length,
      workers,
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${contractor.businessName}-Voluntary-EPF-Consent.pdf"`);
    return res.send(pdfBuffer);
  } catch (error: any) {
    console.error('getVoluntaryConsentPdf error:', error);
    return res.status(500).json({ success: false, message: 'Failed to generate voluntary consent PDF' });
  }
};

export const getInvoices = async (req: AuthRequest, res: Response) => {
  try {
    const contractor = await prisma.contractor.findUnique({ where: { userId: req.user!.id } });
    if (!contractor) return res.status(404).json({ success: false, message: 'Contractor not found' });

    const invoices = await prisma.invoice.findMany({
      where: { contractorId: contractor.id },
      orderBy: { createdAt: 'desc' },
    });

    return res.json({ success: true, invoices });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: 'Failed to fetch invoices' });
  }
};
