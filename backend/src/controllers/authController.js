import crypto from 'crypto';
import User from '../models/User.js';
import { signToken } from '../middleware/auth.js';
import env from '../config/env.js';

export async function register(req, res, next) {
  try {
    const { name, email, password, company, country } = req.body;
    const normalizedEmail = email.toLowerCase().trim();

    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email address already exists.',
      });
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      company: company?.trim() || '',
      country: country?.trim().toUpperCase() || 'US',
      role: 'user',
      lastLoginAt: new Date(),
    });

    const token = signToken(user);

    return res.status(201).json({
      success: true,
      message: 'Account created successfully.',
      token,
      user: user.toSafeJSON(),
    });
  } catch (err) {
    return next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const normalizedEmail = email.toLowerCase().trim();

    const user = await User.findOne({ email: normalizedEmail }).select('+password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email address or password.',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Contact support for assistance.',
      });
    }

    const valid = await user.comparePassword(password);
    if (!valid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email address or password.',
      });
    }

    user.lastLoginAt = new Date();
    await user.save({ validateBeforeSave: false });

    const token = signToken(user);

    return res.json({
      success: true,
      message: 'Signed in successfully.',
      token,
      user: user.toSafeJSON(),
    });
  } catch (err) {
    return next(err);
  }
}

export async function getMe(req, res) {
  return res.json({
    success: true,
    user: req.user.toSafeJSON(),
  });
}

export async function updateProfile(req, res, next) {
  try {
    const allowed = ['name', 'company', 'phone', 'country', 'timezone'];
    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        req.user[key] =
          key === 'country'
            ? String(req.body[key]).trim().toUpperCase()
            : String(req.body[key]).trim();
      }
    }
    await req.user.save();

    return res.json({
      success: true,
      message: 'Profile updated successfully.',
      user: req.user.toSafeJSON(),
    });
  } catch (err) {
    return next(err);
  }
}

export async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select('+password');

    const matches = await user.comparePassword(currentPassword);
    if (!matches) {
      return res.status(400).json({
        success: false,
        message: 'Current password is incorrect.',
      });
    }

    user.password = newPassword;
    await user.save();

    return res.json({
      success: true,
      message: 'Password updated successfully.',
    });
  } catch (err) {
    return next(err);
  }
}

export async function forgotPassword(req, res, next) {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email: email.toLowerCase().trim() });

    // Always return generic success message to prevent email enumeration
    if (!user) {
      return res.json({
        success: true,
        message:
          'If an account exists for that email, a password reset link has been generated.',
      });
    }

    const rawToken = user.createPasswordResetToken();
    await user.save({ validateBeforeSave: false });

    const payload = {
      success: true,
      message:
        'If an account exists for that email, a password reset link has been generated.',
    };

    // In non-production mode where SMTP isn't configured, expose resetToken for development/testing
    if (env.nodeEnv !== 'production') {
      payload.devResetToken = rawToken;
      payload.devNote =
        'SMTP delivery is optional in development. Use this token on /reset-password to test the flow.';
    }

    return res.json(payload);
  } catch (err) {
    return next(err);
  }
}

export async function resetPassword(req, res, next) {
  try {
    const { token, newPassword } = req.body;
    const hashed = crypto.createHash('sha256').update(token).digest('hex');

    const user = await User.findOne({
      resetPasswordToken: hashed,
      resetPasswordExpires: { $gt: new Date() },
    }).select('+resetPasswordToken +resetPasswordExpires');

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Password reset token is invalid or has expired.',
      });
    }

    user.password = newPassword;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    return res.json({
      success: true,
      message: 'Password has been reset successfully. You may now sign in.',
    });
  } catch (err) {
    return next(err);
  }
}

export async function saveTrackingNumber(req, res, next) {
  try {
    const trackingNumber = String(req.body.trackingNumber || '').trim().toUpperCase();
    const courierSlug = String(req.body.courierSlug || '').trim().toLowerCase();
    const label = String(req.body.label || '').trim();

    if (!trackingNumber) {
      return res.status(400).json({ success: false, message: 'Tracking number is required.' });
    }

    const exists = req.user.savedTrackingNumbers.some(
      (item) => item.trackingNumber === trackingNumber
    );
    if (!exists) {
      req.user.savedTrackingNumbers.unshift({
        trackingNumber,
        courierSlug,
        label,
        savedAt: new Date(),
      });
      await req.user.save();
    }

    return res.json({
      success: true,
      message: 'Tracking number saved to your account.',
      savedTrackingNumbers: req.user.savedTrackingNumbers,
    });
  } catch (err) {
    return next(err);
  }
}

export async function removeSavedTrackingNumber(req, res, next) {
  try {
    const target = String(req.params.trackingNumber || '').trim().toUpperCase();
    req.user.savedTrackingNumbers = req.user.savedTrackingNumbers.filter(
      (item) => item.trackingNumber !== target
    );
    await req.user.save();

    return res.json({
      success: true,
      message: 'Saved tracking number removed.',
      savedTrackingNumbers: req.user.savedTrackingNumbers,
    });
  } catch (err) {
    return next(err);
  }
}
