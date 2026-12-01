import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import prisma from '../config/prisma';
import { generateTokens, AuthRequest } from '../middleware/auth';
import { sessionManager } from '../config/redis';

/**
 * Universal Login for Workers, Contractors, and Super Admin
 */
export const login = async (req: Request, res: Response) => {
  try {
    const { phone, password, deviceId } = req.body;

    if (!phone || !password) {
      return res.status(400).json({
        success: false,
        message: 'Phone number and password are required',
      });
    }

    const cleanPhone = phone.trim();
    const user = await prisma.user.findUnique({
      where: { phone: cleanPhone },
      include: {
        contractor: true,
        worker: true,
      },
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid phone number or password',
      });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid phone number or password',
      });
    }

    const targetDeviceId = deviceId || `device_${Date.now()}`;
    await sessionManager.setUserActiveDevice(user.id, targetDeviceId);

    await prisma.user.update({
      where: { id: user.id },
      data: { activeDeviceId: targetDeviceId },
    });

    const tokens = generateTokens({
      id: user.id,
      phone: user.phone,
      email: user.email || '',
      role: user.role,
      name: user.name,
      deviceId: targetDeviceId,
      isVerified: user.isVerified,
    });

    return res.status(200).json({
      success: true,
      token: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      user: {
        id: user.id,
        phone: user.phone,
        email: user.email,
        name: user.name,
        role: user.role,
        language: user.language || 'en',
        contractor: user.contractor,
        worker: user.worker,
      },
    });
  } catch (error: any) {
    console.error('Login error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error during login',
      error: error.message,
    });
  }
};

/**
 * Get current authenticated user with profile details
 */
export const getCurrentUser = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: {
        contractor: true,
        worker: true,
      },
    });

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    return res.status(200).json({
      success: true,
      user: {
        id: user.id,
        phone: user.phone,
        email: user.email,
        name: user.name,
        role: user.role,
        language: user.language || 'en',
        contractor: user.contractor,
        worker: user.worker,
      },
    });
  } catch (error: any) {
    console.error('getCurrentUser error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Logout and clear active device session
 */
export const logout = async (req: AuthRequest, res: Response) => {
  try {
    if (req.user) {
      await sessionManager.invalidateUserSession(req.user.id);
      await prisma.user.update({
        where: { id: req.user.id },
        data: { activeDeviceId: null },
      });
    }
    return res.status(200).json({ success: true, message: 'Logged out successfully' });
  } catch (error: any) {
    console.error('Logout error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Switch Bilingual Language Preference ('en' | 'ml')
 */
export const updateLanguagePreference = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    const { language } = req.body;
    if (!['en', 'ml'].includes(language)) {
      return res.status(400).json({ success: false, message: 'Language must be "en" or "ml"' });
    }

    const updated = await prisma.user.update({
      where: { id: req.user.id },
      data: { language },
    });

    return res.status(200).json({
      success: true,
      message: `Language updated to ${language === 'ml' ? 'Malayalam' : 'English'}`,
      language: updated.language,
    });
  } catch (error: any) {
    console.error('updateLanguagePreference error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};
