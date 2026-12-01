import { Router } from 'express';
import {
  login,
  getCurrentUser,
  logout,
  updateLanguagePreference,
} from '../controllers/auth.controller';
import { authenticate } from '../middleware/auth';

const router = Router();

router.post('/login', login);
router.get('/me', authenticate, getCurrentUser);
router.post('/logout', authenticate, logout);
router.patch('/language', authenticate, updateLanguagePreference);

export default router;
