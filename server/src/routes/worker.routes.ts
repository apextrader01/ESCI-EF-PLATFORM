import { Router } from 'express';
import {
  getWorkerDashboard,
  getAttendanceHistory,
  getPayslips,
  downloadPayslipPdf,
  getProfile,
  downloadAppointmentLetterPdf,
  getReimbursements,
  submitReimbursement,
  getLeaves,
  applyLeave,
  getGrievances,
  createGrievance,
  sendGrievanceMessage,
  escalateGrievance,
  downloadLoanKitPdf,
} from '../controllers/worker.controller';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/dashboard', getWorkerDashboard);
router.get('/attendance', getAttendanceHistory);
router.get('/payslips', getPayslips);
router.get('/payslip/pdf', downloadPayslipPdf);
router.get('/profile', getProfile);
router.get('/appointment-letter/pdf', downloadAppointmentLetterPdf);
router.get('/reimbursements', getReimbursements);
router.post('/reimbursements', submitReimbursement);
router.get('/leaves', getLeaves);
router.post('/leaves', applyLeave);
router.get('/grievances', getGrievances);
router.post('/grievances', createGrievance);
router.post('/grievances/:id/message', sendGrievanceMessage);
router.post('/grievances/:id/escalate', escalateGrievance);
router.get('/loan-kit/pdf', downloadLoanKitPdf);

export default router;
