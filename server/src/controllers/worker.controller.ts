import { Response } from 'express';
import prisma from '../config/prisma';
import { AuthRequest } from '../middleware/auth';
import { PdfService } from '../services/pdf.service';

export const getWorkerDashboard = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ success: false, message: 'Unauthorized' });

    const worker = await prisma.worker.findUnique({
      where: { userId: req.user.id },
      include: {
        user: true,
        contractorMappings: {
          where: { isActive: true },
          include: {
            contractor: true,
            workSite: true,
          },
        },
      },
    });

    if (!worker) {
      return res.status(404).json({ success: false, message: 'Worker profile not found' });
    }

    const activeMapping = worker.contractorMappings[0];

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const todayLog = await prisma.attendanceLog.findFirst({
      where: {
        workerId: worker.id,
        date: {
          gte: today,
        },
      },
      include: { workSite: true },
    });

    const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const monthLogs = await prisma.attendanceLog.findMany({
      where: {
        workerId: worker.id,
        date: { gte: firstDayOfMonth },
      },
    });

    const monthEarnedNet = monthLogs.reduce((acc, l) => acc + l.netPayable, 0);
    const totalPfDeducted = monthLogs.reduce((acc, l) => acc + l.employeePf, 0);
    const totalEmployerStatutory = monthLogs.reduce((acc, l) => acc + l.totalEmployerStatutory, 0);

    const accumulatedPfCorpus = 14200.0 + totalPfDeducted + totalEmployerStatutory;

    const verifiedMonthsCount = 3;
    const loanEligibility = {
      verifiedMonths: verifiedMonthsCount,
      targetMonths: 3,
      readinessPercent: Math.min(100, Math.round((verifiedMonthsCount / 3) * 100)),
      isReady: verifiedMonthsCount >= 3,
      eligibleLoanTypes: [
        'Two-Wheeler Loan (TVS / Hero / Bajaj)',
        'Worker Personal Micro-Credit (₹25,000 - ₹50,000)',
        'Emergency Medical Appliance Loan',
      ],
      averageMonthlySalary: 21540.0,
      bankNameMatchVerified: worker.isBankVerified,
    };

    return res.json({
      success: true,
      dashboard: {
        worker: {
          id: worker.id,
          name: worker.user.name,
          tradeRole: worker.tradeRole,
          phone: worker.user.phone,
          language: worker.user.language,
          bankAccountNo: worker.bankAccountNo,
          bankIfsc: worker.bankIfsc,
          bankName: worker.bankName,
          isBankVerified: worker.isBankVerified,
          uanNumber: worker.uanNumber,
          esicNumber: worker.esicNumber,
        },
        activeContractor: activeMapping?.contractor
          ? {
              id: activeMapping.contractor.id,
              businessName: activeMapping.contractor.businessName,
              tradeCategory: activeMapping.contractor.tradeCategory,
              udyamNumber: activeMapping.contractor.udyamNumber,
              mode: activeMapping.contractor.mode,
            }
          : null,
        activeSite: activeMapping?.workSite
          ? {
              id: activeMapping.workSite.id,
              name: activeMapping.workSite.name,
              location: activeMapping.workSite.location,
            }
          : null,
        todayAttendance: todayLog
          ? {
              id: todayLog.id,
              status: todayLog.status,
              hoursWorked: todayLog.hoursWorked,
              declaredDailyRate: todayLog.declaredDailyRate,
              netPayable: todayLog.netPayable,
              contractorApprovalStatus: todayLog.contractorApprovalStatus,
              payoutStatus: todayLog.payoutStatus,
              siteName: todayLog.workSite?.name || 'Assigned Site',
            }
          : null,
        monthStats: {
          daysWorked: monthLogs.length,
          monthEarnedNet,
          accumulatedPfCorpus,
        },
        loanEligibility,
      },
    });
  } catch (error: any) {
    console.error('getWorkerDashboard error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch dashboard' });
  }
};

export const getAttendanceHistory = async (req: AuthRequest, res: Response) => {
  try {
    const worker = await prisma.worker.findUnique({ where: { userId: req.user!.id } });
    if (!worker) return res.status(404).json({ success: false, message: 'Worker not found' });

    const logs = await prisma.attendanceLog.findMany({
      where: { workerId: worker.id },
      include: {
        workSite: true,
        contractor: true,
      },
      orderBy: { date: 'desc' },
      take: 60,
    });

    return res.json({ success: true, logs });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: 'Failed to fetch attendance history' });
  }
};

export const getPayslips = async (req: AuthRequest, res: Response) => {
  try {
    const worker = await prisma.worker.findUnique({
      where: { userId: req.user!.id },
      include: {
        contractorMappings: {
          where: { isActive: true },
          include: { contractor: true },
        },
      },
    });

    if (!worker) return res.status(404).json({ success: false, message: 'Worker not found' });

    const logs = await prisma.attendanceLog.findMany({
      where: { workerId: worker.id },
      include: { contractor: true },
      orderBy: { date: 'desc' },
    });

    const monthlySummary: Record<string, any> = {};

    for (const log of logs) {
      const d = new Date(log.date);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      if (!monthlySummary[key]) {
        monthlySummary[key] = {
          monthKey: key,
          monthName: d.toLocaleString('en-US', { month: 'long' }),
          year: d.getFullYear(),
          daysWorked: 0,
          grossEarned: 0,
          employeeDeductions: 0,
          netPaid: 0,
          contractorName: log.contractor.businessName,
          contractorUdyam: log.contractor.udyamNumber,
          bankUtrRef: 'SBIN000123891024',
        };
      }
      monthlySummary[key].daysWorked += 1;
      monthlySummary[key].grossEarned += log.grossEarned;
      monthlySummary[key].employeeDeductions +=
        log.employeePf + log.employeeEsic + log.keralaLwfEmployee + log.keralaPtDeduction;
      monthlySummary[key].netPaid += log.netPayable;
    }

    return res.json({
      success: true,
      payslips: Object.values(monthlySummary),
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: 'Failed to fetch payslips' });
  }
};

export const downloadPayslipPdf = async (req: AuthRequest, res: Response) => {
  try {
    const worker = await prisma.worker.findUnique({
      where: { userId: req.user!.id },
      include: {
        user: true,
        contractorMappings: {
          where: { isActive: true },
          include: { contractor: true },
        },
      },
    });

    if (!worker) return res.status(404).json({ success: false, message: 'Worker not found' });

    const contractor = worker.contractorMappings[0]?.contractor;
    const employerName = contractor?.businessName || 'Anoop Menon Painting & Decorators';
    const employerUdyam = contractor?.udyamNumber || 'UDYAM-KL-07-0023451';

    const logs = await prisma.attendanceLog.findMany({
      where: { workerId: worker.id },
      take: 26,
    });

    const daysWorked = logs.length || 24;
    const grossEarned = logs.reduce((acc, l) => acc + l.grossEarned, 0) || 20760.0;
    const basicEarned = grossEarned * 0.5;
    const siteAllowanceEarned = grossEarned * 0.5;
    const employeePf = logs.reduce((acc, l) => acc + l.employeePf, 0) || 1245.0;
    const employeeEsic = logs.reduce((acc, l) => acc + l.employeeEsic, 0) || 156.0;
    const keralaLwfEmployee = 50.0;
    const keralaPtDeduction = 75.0;
    const totalDeductions = employeePf + employeeEsic + keralaLwfEmployee + keralaPtDeduction;
    const netPayable = grossEarned - totalDeductions;

    const employerEps = Math.round(basicEarned * 0.0833);
    const employerEpf = Math.round(basicEarned * 0.0367);
    const employerEdliAdmin = Math.round(basicEarned * 0.01);
    const employerEsic = Math.ceil(grossEarned * 0.0325);
    const keralaLwfEmployer = 50.0;
    const totalEmployerStatutory =
      employerEps + employerEpf + employerEdliAdmin + employerEsic + keralaLwfEmployer;

    const pdfBuffer = await PdfService.generatePayslipPdf({
      employerName,
      employerUdyam,
      month: 'November',
      year: 2026,
      workerName: worker.user.name,
      tradeRole: worker.tradeRole,
      workerAadhaar: worker.aadhaarNumber,
      bankAccountNo: worker.bankAccountNo,
      bankIfsc: worker.bankIfsc,
      uanNumber: worker.uanNumber || undefined,
      esicNumber: worker.esicNumber || undefined,
      daysWorked,
      declaredDailyRate: 950.0,
      effectiveGrossDailyRate: 865.0,
      basicEarned,
      siteAllowanceEarned,
      grossEarned,
      employeePf,
      employeeEsic,
      keralaLwfEmployee,
      keralaPtDeduction,
      totalDeductions,
      approvedReimbursements: 0.0,
      netPayable,
      employerEps,
      employerEpf,
      employerEdliAdmin,
      employerEsic,
      keralaLwfEmployer,
      totalEmployerStatutory,
      bankUtrRef: 'SBIN000123891024',
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${worker.user.name.replace(/\s+/g, '_')}_Payslip_Nov2026.pdf"`);
    return res.send(pdfBuffer);
  } catch (error: any) {
    console.error('downloadPayslipPdf error:', error);
    return res.status(500).json({ success: false, message: 'Failed to generate payslip PDF' });
  }
};

export const getProfile = async (req: AuthRequest, res: Response) => {
  try {
    const worker = await prisma.worker.findUnique({
      where: { userId: req.user!.id },
      include: {
        user: true,
        contractorMappings: {
          include: {
            contractor: true,
            workSite: true,
          },
        },
      },
    });

    if (!worker) return res.status(404).json({ success: false, message: 'Worker not found' });

    return res.json({
      success: true,
      profile: {
        id: worker.id,
        name: worker.user.name,
        phone: worker.user.phone,
        email: worker.user.email,
        language: worker.user.language,
        tradeRole: worker.tradeRole,
        aadhaarNumber: worker.aadhaarNumber,
        panNumber: worker.panNumber,
        bankAccountNo: worker.bankAccountNo,
        bankIfsc: worker.bankIfsc,
        bankName: worker.bankName,
        upiId: worker.upiId,
        isBankVerified: worker.isBankVerified,
        pennyDropStatus: worker.pennyDropStatus,
        uanNumber: worker.uanNumber,
        esicNumber: worker.esicNumber,
        edliLifeCover: '₹7,00,000 (Govt of India EPFO Statutory EDLI)',
        nomineeName: worker.nomineeName,
        nomineeRelation: worker.nomineeRelation,
        contractors: worker.contractorMappings.map((m) => ({
          contractorId: m.contractor.id,
          businessName: m.contractor.businessName,
          siteName: m.workSite?.name,
          wageMode: m.wageCalculationMode,
          declaredDailyRate: m.declaredDailyRate,
          isActive: m.isActive,
        })),
      },
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: 'Failed to fetch profile' });
  }
};

export const downloadAppointmentLetterPdf = async (req: AuthRequest, res: Response) => {
  try {
    const worker = await prisma.worker.findUnique({
      where: { userId: req.user!.id },
      include: {
        user: true,
        contractorMappings: {
          where: { isActive: true },
          include: { contractor: true, workSite: true },
        },
      },
    });

    if (!worker) return res.status(404).json({ success: false, message: 'Worker not found' });

    const mapping = worker.contractorMappings[0];
    const contractor = mapping?.contractor;

    const pdfBuffer = await PdfService.generateBilingualAppointmentLetterPdf({
      employerName: contractor?.businessName || 'Anoop Menon Painting & Decorators',
      employerUdyam: contractor?.udyamNumber || 'UDYAM-KL-07-0023451',
      employerPan: contractor?.proprietorPan || 'AAAPM1234F',
      workerName: worker.user.name,
      workerAadhaar: worker.aadhaarNumber,
      workerPhone: worker.user.phone,
      tradeRole: worker.tradeRole,
      wageMode: mapping?.wageCalculationMode || 'DAILY_CTC',
      dailyRate: mapping?.declaredDailyRate || 950.0,
      siteName: mapping?.workSite?.name || 'Marine Drive Waterfront Villas',
      dateOfJoining: '01 Nov 2026',
      uanNumber: worker.uanNumber || undefined,
      esicNumber: worker.esicNumber || undefined,
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${worker.user.name.replace(/\s+/g, '_')}_Appointment_Letter.pdf"`);
    return res.send(pdfBuffer);
  } catch (error: any) {
    console.error('downloadAppointmentLetterPdf error:', error);
    return res.status(500).json({ success: false, message: 'Failed to generate appointment letter PDF' });
  }
};

export const getReimbursements = async (req: AuthRequest, res: Response) => {
  try {
    const worker = await prisma.worker.findUnique({ where: { userId: req.user!.id } });
    if (!worker) return res.status(404).json({ success: false, message: 'Worker not found' });

    const claims = await prisma.reimbursementClaim.findMany({
      where: { workerId: worker.id },
      include: {
        workSite: true,
        contractor: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return res.json({ success: true, reimbursements: claims });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: 'Failed to fetch claims' });
  }
};

export const submitReimbursement = async (req: AuthRequest, res: Response) => {
  try {
    const worker = await prisma.worker.findUnique({
      where: { userId: req.user!.id },
      include: { contractorMappings: { where: { isActive: true } } },
    });

    if (!worker) return res.status(404).json({ success: false, message: 'Worker not found' });

    const { category, amount, description, receiptUrl, workSiteId } = req.body;
    if (!category || !amount || !description) {
      return res.status(400).json({ success: false, message: 'Category, amount, and description are required' });
    }

    const mapping = worker.contractorMappings[0];
    if (!mapping) {
      return res.status(400).json({ success: false, message: 'Worker is not mapped to an active contractor' });
    }

    const claim = await prisma.reimbursementClaim.create({
      data: {
        workerId: worker.id,
        contractorId: mapping.contractorId,
        workSiteId: workSiteId || mapping.workSiteId,
        category,
        amount: Number(amount),
        description,
        receiptUrl: receiptUrl || null,
        status: 'PENDING_CONTRACTOR',
      },
    });

    return res.status(201).json({ success: true, claim });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: 'Failed to submit claim' });
  }
};

export const getLeaves = async (req: AuthRequest, res: Response) => {
  try {
    const worker = await prisma.worker.findUnique({ where: { userId: req.user!.id } });
    if (!worker) return res.status(404).json({ success: false, message: 'Worker not found' });

    const leaves = await prisma.leaveRequest.findMany({
      where: { workerId: worker.id },
      orderBy: { createdAt: 'desc' },
    });

    return res.json({ success: true, leaves });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: 'Failed to fetch leaves' });
  }
};

export const applyLeave = async (req: AuthRequest, res: Response) => {
  try {
    const worker = await prisma.worker.findUnique({
      where: { userId: req.user!.id },
      include: { contractorMappings: { where: { isActive: true } } },
    });

    if (!worker) return res.status(404).json({ success: false, message: 'Worker not found' });

    const { leaveType, startDate, endDate, daysCount, reason } = req.body;
    if (!leaveType || !startDate || !endDate || !reason) {
      return res.status(400).json({ success: false, message: 'All leave fields are required' });
    }

    const mapping = worker.contractorMappings[0];
    if (!mapping) {
      return res.status(400).json({ success: false, message: 'Worker not mapped to any active contractor' });
    }

    const leave = await prisma.leaveRequest.create({
      data: {
        workerId: worker.id,
        contractorId: mapping.contractorId,
        leaveType,
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        daysCount: Number(daysCount || 1),
        reason,
        status: 'PENDING',
      },
    });

    return res.status(201).json({ success: true, leave });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: 'Failed to apply leave' });
  }
};

export const getGrievances = async (req: AuthRequest, res: Response) => {
  try {
    const worker = await prisma.worker.findUnique({ where: { userId: req.user!.id } });
    if (!worker) return res.status(404).json({ success: false, message: 'Worker not found' });

    const tickets = await prisma.grievanceTicket.findMany({
      where: { workerId: worker.id },
      include: {
        messages: {
          include: { sender: true },
          orderBy: { createdAt: 'asc' },
        },
        contractor: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return res.json({ success: true, tickets });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: 'Failed to fetch grievances' });
  }
};

export const createGrievance = async (req: AuthRequest, res: Response) => {
  try {
    const worker = await prisma.worker.findUnique({
      where: { userId: req.user!.id },
      include: { user: true, contractorMappings: { where: { isActive: true } } },
    });

    if (!worker) return res.status(404).json({ success: false, message: 'Worker not found' });

    const { category, subject, description } = req.body;
    if (!category || !subject || !description) {
      return res.status(400).json({ success: false, message: 'Category, subject, and description are required' });
    }

    const mapping = worker.contractorMappings[0];
    if (!mapping) return res.status(400).json({ success: false, message: 'No active contractor' });

    const ticket = await prisma.grievanceTicket.create({
      data: {
        workerId: worker.id,
        contractorId: mapping.contractorId,
        category,
        subject,
        description,
        status: 'OPEN',
        messages: {
          create: {
            senderId: worker.user.id,
            senderRole: 'WORKER',
            message: description,
          },
        },
      },
      include: { messages: true },
    });

    return res.status(201).json({ success: true, ticket });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: 'Failed to create grievance ticket' });
  }
};

export const sendGrievanceMessage = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { message } = req.body;
    if (!message) return res.status(400).json({ success: false, message: 'Message is required' });

    const msg = await prisma.grievanceMessage.create({
      data: {
        ticketId: id,
        senderId: req.user!.id,
        senderRole: req.user!.role,
        message,
      },
      include: { sender: true },
    });

    return res.status(201).json({ success: true, message: msg });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: 'Failed to send message' });
  }
};

export const escalateGrievance = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const ticket = await prisma.grievanceTicket.findUnique({ where: { id } });
    if (!ticket) return res.status(404).json({ success: false, message: 'Ticket not found' });

    const updated = await prisma.grievanceTicket.update({
      where: { id },
      data: {
        status: 'ESCALATED',
        isEscalated: true,
        escalatedAt: new Date(),
      },
    });

    return res.json({
      success: true,
      message: 'Ticket successfully escalated to Super Admin Operations desk. We will intervene within 4 hours.',
      ticket: updated,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: 'Failed to escalate ticket' });
  }
};

export const downloadLoanKitPdf = async (req: AuthRequest, res: Response) => {
  try {
    const worker = await prisma.worker.findUnique({
      where: { userId: req.user!.id },
      include: {
        user: true,
        contractorMappings: {
          where: { isActive: true },
          include: { contractor: true },
        },
      },
    });

    if (!worker) return res.status(404).json({ success: false, message: 'Worker not found' });

    const contractor = worker.contractorMappings[0]?.contractor;

    const pdfBuffer = await PdfService.generateMergedLoanKitPdf({
      workerName: worker.user.name,
      tradeRole: worker.tradeRole,
      workerAadhaar: worker.aadhaarNumber,
      employerName: contractor?.businessName || 'Anoop Menon Painting & Decorators',
      employerUdyam: contractor?.udyamNumber || 'UDYAM-KL-07-0023451',
      bankAccountNo: worker.bankAccountNo,
      bankIfsc: worker.bankIfsc,
      uanNumber: worker.uanNumber || undefined,
      esicNumber: worker.esicNumber || undefined,
      consecutiveMonthsVerified: 3,
      averageMonthlyNetSalary: 21540.0,
      totalPfCorpusAccumulated: 14200.0,
      targetLoanCategory: 'Two-Wheeler Loan (TVS/Hero) / Worker Micro Personal Loan',
      payslipMonths: ['September 2026', 'October 2026', 'November 2026'],
    });

    await prisma.loanKitRequest.create({
      data: {
        workerId: worker.id,
        status: 'DOWNLOADED',
      },
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${worker.user.name.replace(/\s+/g, '_')}_Bank_Loan_Ready_Kit.pdf"`);
    return res.send(pdfBuffer);
  } catch (error: any) {
    console.error('downloadLoanKitPdf error:', error);
    return res.status(500).json({ success: false, message: 'Failed to generate Loan Kit PDF' });
  }
};
