import { Request } from 'express';

export type UserRole = 'SUPER_ADMIN' | 'CONTRACTOR' | 'WORKER';

export interface AuthUserPayload {
  id: string;
  email?: string | null;
  phone: string;
  role: UserRole | string;
  name: string;
  language?: string;
  deviceId?: string;
  isVerified?: boolean;
}

export interface AuthRequest extends Request {
  user?: AuthUserPayload;
}
