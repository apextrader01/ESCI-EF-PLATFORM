import { Router } from 'express';
import {
  getAdminDashboard,
  getContractors,
  updateContractorKyc,
  getWorkers,
  verifyWorkerBank,
  getPendingReimbursements,
  approveReimbursement,
  getEscalatedGrievances,
  resolveGrievance,
  getBillingAndCommissions,
  getStatutoryFilings,
  downloadEpfoEcr,
  downloadEsicMonthly,
} from '../controllers/admin.controller';
import { authenticate, requireRole } from '../middleware/auth';

const router = Router();

// Super Admin Only Guard
router.use(authenticate, requireRole('SUPER_ADMIN'));

router.get('/dashboard', getAdminDashboard);
router.get('/contractors', getContractors);
router.patch('/contractors/:id/kyc', updateContractorKyc);
router.get('/workers', getWorkers);
router.post('/workers/:workerId/verify-bank', verifyWorkerBank);
router.get('/reimbursements/pending', getPendingReimbursements);
router.post('/reimbursements/:id/approve', approveReimbursement);
router.get('/grievances/escalated', getEscalatedGrievances);
router.post('/grievances/:id/resolve', resolveGrievance);
router.get('/billing', getBillingAndCommissions);
router.get('/statutory/filings', getStatutoryFilings);
router.get('/statutory/epfo-ecr', downloadEpfoEcr);
router.get('/statutory/esic-monthly', downloadEsicMonthly);

export default router;
