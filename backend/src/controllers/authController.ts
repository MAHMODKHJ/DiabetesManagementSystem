import { Request, Response, NextFunction } from 'express';
import { validationResult } from 'express-validator';
import crypto from 'crypto';
import User from '../models/User';
import Notification from '../models/Notification';
import logger from '../utils/logger';
import { AuthRequest } from '../middleware/auth';

// @desc    Register user
// @route   POST /api/auth/register
// @access  Public
export const register = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ success: false, errors: errors.array() });
      return;
    }

    const { name, email, password, diabetesType, dateOfBirth, phone } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      res.status(400).json({ success: false, message: 'Email already registered' });
      return;
    }

    const user = await User.create({
      name,
      email,
      password,
      // Privileged roles are provisioned administratively, never self-assigned.
      role: 'patient',
      diabetesType,
      dateOfBirth,
      phone,
    });

    // Send welcome notification
    await Notification.create({
      userId: user._id,
      type: 'system',
      title: 'Welcome to DiabetesManager!',
      message: `Hi ${name}, your account has been created. Start tracking your health today.`,
      severity: 'info',
    });

    const token = user.generateAuthToken();

    logger.info(`New user registered: ${email}`);

    res.status(201).json({
      success: true,
      message: 'Registration successful',
      data: {
        user,
        token,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
export const login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ success: false, errors: errors.array() });
      return;
    }

    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      res.status(401).json({ success: false, message: 'Invalid email or password' });
      return;
    }

    if (!user.isActive) {
      res.status(401).json({ success: false, message: 'Account is deactivated. Please contact support.' });
      return;
    }

    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });

    const token = user.generateAuthToken();

    logger.info(`User logged in: ${email}`);

    res.status(200).json({
      success: true,
      message: 'Login successful',
      data: { user, token },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current user profile
// @route   GET /api/auth/me
// @access  Private
export const getMe = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const user = await User.findById(req.user!.id).populate('doctorId', 'name email');
    if (!user) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }

    res.status(200).json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
};

// @desc    Update user profile
// @route   PUT /api/auth/profile
// @access  Private
export const updateProfile = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ success: false, errors: errors.array() });
      return;
    }

    const allowedFields = ['name', 'phone', 'dateOfBirth', 'diabetesType', 'targetGlucoseMin', 'targetGlucoseMax', 'avatar'];
    const updateData: Record<string, any> = {};

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) updateData[field] = req.body[field];
    });

    const user = await User.findByIdAndUpdate(req.user!.id, updateData, {
      new: true,
      runValidators: true,
    });

    res.status(200).json({ success: true, message: 'Profile updated successfully', data: user });
  } catch (error) {
    next(error);
  }
};

// @desc    Update notification preferences and settings
// @route   PUT /api/auth/settings
// @access  Private
export const updateSettings = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { notificationPreferences, settings } = req.body;

    const updateData: Record<string, any> = {};
    const allowedPreferences = ['emailNotifications', 'glucoseAlerts', 'medicationReminders', 'weeklyReports'];
    const allowedSettings = ['theme', 'language', 'glucoseUnit', 'fontSize'];
    if (notificationPreferences) {
      for (const key of allowedPreferences) {
        if (notificationPreferences[key] !== undefined) updateData[`notificationPreferences.${key}`] = notificationPreferences[key];
      }
    }
    if (settings) {
      for (const key of allowedSettings) {
        if (settings[key] !== undefined) updateData[`settings.${key}`] = settings[key];
      }
    }

    const user = await User.findByIdAndUpdate(req.user!.id, updateData, {
      new: true,
      runValidators: true,
    });

    res.status(200).json({ success: true, message: 'Settings updated', data: user });
  } catch (error) {
    next(error);
  }
};

// @desc    Change password
// @route   PUT /api/auth/change-password
// @access  Private
export const changePassword = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ success: false, errors: errors.array() });
      return;
    }
    const { currentPassword, newPassword } = req.body;

    const user = await User.findById(req.user!.id).select('+password');
    if (!user || !(await user.comparePassword(currentPassword))) {
      res.status(401).json({ success: false, message: 'Current password is incorrect' });
      return;
    }

    user.password = newPassword;
    await user.save();

    const token = user.generateAuthToken();
    res.status(200).json({ success: true, message: 'Password changed successfully', data: { token } });
  } catch (error) {
    next(error);
  }
};

// @desc    Share data with doctor/family
// @route   POST /api/auth/share
// @access  Private
export const shareWithUser = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ success: false, errors: errors.array() });
      return;
    }
    const { shareWithEmail } = req.body;

    const targetUser = await User.findOne({ email: shareWithEmail });
    if (!targetUser) {
      res.status(404).json({ success: false, message: 'User with this email not found' });
      return;
    }

    const patient = await User.findById(req.user!.id);
    if (!patient) {
      res.status(404).json({ success: false, message: 'Patient not found' });
      return;
    }
    if (patient.role !== 'patient') {
      res.status(403).json({ success: false, message: 'Only patients can share their health data' });
      return;
    }
    if (!['doctor', 'family'].includes(targetUser.role) || targetUser._id.equals(patient._id)) {
      res.status(400).json({ success: false, message: 'Data can only be shared with a doctor or family account' });
      return;
    }

    const alreadyShared = patient.sharedWith?.some(
      (id) => id.toString() === targetUser._id.toString()
    );
    if (alreadyShared) {
      res.status(400).json({ success: false, message: 'Already shared with this user' });
      return;
    }

    patient.sharedWith = patient.sharedWith || [];
    patient.sharedWith.push(targetUser._id as any);
    await patient.save();

    res.status(200).json({ success: true, message: `Data shared with ${targetUser.name}` });
  } catch (error) {
    next(error);
  }
};

// @desc    Forgot password — generate reset token
// @route   POST /api/auth/forgot-password
// @access  Public
export const forgotPassword = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ success: false, errors: errors.array() });
      return;
    }
    const { email } = req.body;

    const user = await User.findOne({ email });

    // Always return 200 to prevent user enumeration attacks
    if (!user) {
      res.status(200).json({ success: true, message: 'If that email is registered, a reset token has been generated.' });
      return;
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(resetToken).digest('hex');

    user.passwordResetToken = hashedToken;
    user.passwordResetExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
    await user.save({ validateBeforeSave: false });

    logger.info(`Password reset token generated for: ${email}`);

    // In production this token would be sent via email.
    // For development, the plain token is returned so the frontend can redirect.
    res.status(200).json({
      success: true,
      message: 'Password reset token generated.',
      data: process.env.NODE_ENV !== 'production' ? { resetToken } : undefined,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Reset password using token
// @route   PUT /api/auth/reset-password/:token
// @access  Public
export const resetPassword = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { token } = req.params;
    const { password } = req.body;

    if (!password || password.length < 8) {
      res.status(400).json({ success: false, message: 'Password must be at least 8 characters' });
      return;
    }

    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    const user = await User.findOne({
      passwordResetToken: hashedToken,
      passwordResetExpires: { $gt: new Date() },
    }).select('+passwordResetToken +passwordResetExpires');

    if (!user) {
      res.status(400).json({ success: false, message: 'Invalid or expired reset token' });
      return;
    }

    user.password = password;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save();

    const authToken = user.generateAuthToken();

    logger.info(`Password reset successful for: ${user.email}`);

    res.status(200).json({
      success: true,
      message: 'Password reset successful. You are now logged in.',
      data: { token: authToken, user },
    });
  } catch (error) {
    next(error);
  }
};
