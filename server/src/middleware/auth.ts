import { Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { AuthUserPayload, AuthRequest, UserRole } from '../types';
import { sessionManager } from '../config/redis';

const JWT_SECRET = process.env.JWT_SECRET || 'shortedge_super_secure_jwt_secret_key_2026_india';
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'shortedge_refresh_secret_key_2026_india';

export { AuthUserPayload, AuthRequest };

export const generateTokens = (user: {
  id: string;
  phone: string;
  email: string;
  role: string;
  name: string;
  deviceId?: string;
  isVerified?: boolean;
}) => {
  const payload: AuthUserPayload = {
    id: user.id,
    phone: user.phone,
    email: user.email,
    role: user.role as UserRole,
    name: user.name,
    deviceId: user.deviceId,
    isVerified: user.isVerified,
  };

  const accessToken = jwt.sign(payload, JWT_SECRET, { expiresIn: '1d' });
  const refreshToken = jwt.sign({ id: user.id }, JWT_REFRESH_SECRET, { expiresIn: '7d' });

  return { accessToken, refreshToken };
};

export const authenticate = async (req: any, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, message: 'Authentication required. No token provided.' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as AuthUserPayload;

    // Check single-device session lock if deviceId is provided
    const requestDeviceId = (req.headers['x-device-id'] as string) || decoded.deviceId;
    if (requestDeviceId) {
      const isValidDevice = await sessionManager.validateUserDevice(decoded.id, requestDeviceId);
      if (!isValidDevice) {
        return res.status(401).json({
          success: false,
          code: 'CONCURRENT_LOGIN_DETECTED',
          message: 'Your account was accessed from another device. For security, this session has been invalidated.',
        });
      }
    }

    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ success: false, message: 'Invalid or expired authentication token.' });
  }
};

export const requireRole = (...allowedRoles: string[]) => {
  return (req: any, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Forbidden. Role '${req.user.role}' does not have permission for this resource.`,
      });
    }
    next();
  };
};

export const authorizeRoles = requireRole;
