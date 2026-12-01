import { Router } from 'express';
import {
  getContractorDashboard,
  getSites,
  createSite,
  getMappedWorkers,
  mapWorker,
  getPendingAttendance,
  approveAttendance,
  getLeaveRequests,
  approveLeaveRequest,
  getReimbursements,
  approveReimbursement,
  getPayouts,
  createPayoutBatch,
  exportNeftCsv,
  topupEscrow,
  getVoluntaryConsentPdf,
  getInvoices,
} from '../controllers/contractor.controller';
import { authenticate, authorizeRoles } from '../middleware/auth';

const router = Router();

router.use(authenticate, authorizeRoles('CONTRACTOR', 'SUPER_ADMIN'));

router.get('/dashboard', getContractorDashboard);
router.get('/sites', getSites);
router.post('/sites', createSite);
router.get('/workers', getMappedWorkers);
router.post('/workers/map', mapWorker);
router.get('/attendance/pending', getPendingAttendance);
router.post('/attendance/approve', approveAttendance);
router.get('/leaves', getLeaveRequests);
router.post('/leaves/:id/approve', approveLeaveRequest);
router.get('/reimbursements', getReimbursements);
router.post('/reimbursements/:id/approve', approveReimbursement);
router.get('/payouts', getPayouts);
router.post('/payouts/create-batch', createPayoutBatch);
router.get('/payouts/export-neft/:batchId', exportNeftCsv);
router.get('/payouts/:batchId/export-neft', exportNeftCsv);
router.post('/escrow/topup', topupEscrow);
router.get('/voluntary-consent-pdf', getVoluntaryConsentPdf);
router.get('/invoices', getInvoices);

export default router;
