import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { AuditLog } from '../models/AuditLog.js';
import { AccessRequest } from '../models/AccessRequest.js';
import { SystemSettings } from '../models/SystemSettings.js';
import { authenticateToken, signJwt, AuthRequest } from '../middleware/auth.js';

export const authRouter = Router();

// 1. POST /api/auth/login
// Strictly verifies Username and Password against MongoDB with bcrypt
authRouter.post('/login', async (req: Request, res: Response): Promise<void> => {
  try {
    const { username, password } = req.body;

    // Both Username and Password are strictly required
    if (!username || !username.trim() || !password || !password.trim()) {
      res.status(400).json({
        success: false,
        message: 'Username and password are required.',
      });
      return;
    }

    const cleanUsername = username.trim();

    // Query user by case-insensitive username or email
    const user = await User.findOne({
      $or: [
        { username: { $regex: new RegExp(`^${cleanUsername}$`, 'i') } },
        { email: { $regex: new RegExp(`^${cleanUsername}$`, 'i') } },
      ],
    });

    if (!user) {
      await AuditLog.create({
        username: cleanUsername,
        userRole: 'Unknown',
        action: 'FAILED_LOGIN_ATTEMPT',
        module: 'Authentication',
        details: `Failed login attempt: User "${cleanUsername}" not found.`,
        ip: req.ip || '127.0.0.1',
      });

      res.status(401).json({
        success: false,
        message: 'Invalid username or password.',
      });
      return;
    }

    // Check if account is locked
    if (user.status === 'locked' || (user.lockUntil && user.lockUntil > new Date())) {
      await AuditLog.create({
        userId: user._id.toString(),
        username: user.username,
        userRole: user.role,
        action: 'BLOCKED_LOGIN_LOCKED',
        module: 'Authentication',
        details: `Login blocked: Account ${user.username} is locked.`,
        ip: req.ip || '127.0.0.1',
      });

      res.status(403).json({
        success: false,
        message: 'Your account is locked due to multiple failed login attempts. Please contact the Super Admin to unlock.',
      });
      return;
    }

    // Check if account is inactive
    if (user.status === 'inactive') {
      await AuditLog.create({
        userId: user._id.toString(),
        username: user.username,
        userRole: user.role,
        action: 'BLOCKED_LOGIN_INACTIVE',
        module: 'Authentication',
        details: `Login blocked: Account ${user.username} is deactivated.`,
        ip: req.ip || '127.0.0.1',
      });

      res.status(403).json({
        success: false,
        message: 'Your account is inactive. Please contact the Super Admin to activate.',
      });
      return;
    }

    // Verify Password using bcrypt
    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      user.failedLoginAttempts = (user.failedLoginAttempts || 0) + 1;

      // Lock account after 5 consecutive failures
      if (user.failedLoginAttempts >= 5) {
        user.status = 'locked';
        user.lockUntil = new Date(Date.now() + 15 * 60 * 1000); // 15 mins
      }
      await user.save();

      await AuditLog.create({
        userId: user._id.toString(),
        username: user.username,
        userRole: user.role,
        action: 'FAILED_LOGIN_PASSWORD',
        module: 'Authentication',
        details: `Failed password verification for user ${user.username}. Attempts: ${user.failedLoginAttempts}`,
        ip: req.ip || '127.0.0.1',
      });

      res.status(401).json({
        success: false,
        message: user.status === 'locked'
          ? 'Account has been locked due to 5 consecutive failed attempts. Contact Super Admin.'
          : 'Invalid username or password.',
      });
      return;
    }

    // Successful login: Reset failure counters & record login telemetry
    user.failedLoginAttempts = 0;
    user.lockUntil = undefined;
    user.lastLogin = new Date();
    user.lastLoginIp = req.ip || '127.0.0.1';
    await user.save();

    // Check system security setting for default password force
    let forceDefaultPassword = true;
    try {
      const settings = await SystemSettings.findOne();
      if (settings && settings.forceDefaultPasswordChange !== undefined) {
        forceDefaultPassword = settings.forceDefaultPasswordChange;
      }
    } catch {
      // default true
    }

    const mustChangePassword = (user.mustChangePassword || user.isDefaultPassword) && forceDefaultPassword;

    // Generate secure JWT
    const token = signJwt({
      id: user._id.toString(),
      username: user.username,
      role: user.role,
      email: user.email,
      accessLevel: user.accessLevel,
      department: user.department,
    });

    // Record login audit log
    await AuditLog.create({
      userId: user._id.toString(),
      username: user.username,
      userRole: user.role,
      action: 'USER_LOGIN',
      module: 'Authentication',
      details: `User ${user.username} (${user.role}) logged in successfully.`,
      ip: req.ip || '127.0.0.1',
    });

    res.json({
      success: true,
      message: 'Authentication successful.',
      token,
      mustChangePassword,
      user: {
        id: user._id.toString(),
        _id: user._id.toString(),
        name: user.name,
        email: user.email,
        username: user.username,
        role: user.role,
        department: user.department,
        designation: user.designation,
        employeeId: user.employeeId,
        branch: user.branch,
        accessLevel: user.accessLevel,
        status: user.status,
        permissions: user.permissions,
        modulePermissions: user.modulePermissions,
        temporaryAccess: user.temporaryAccess,
        mustChangePassword,
        isDefaultPassword: user.isDefaultPassword,
        lastLogin: user.lastLogin,
        phone: user.phone,
      },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error?.message || 'Server error during authentication.',
    });
  }
});

// 2. GET /api/auth/me (Current user session)
authRouter.get('/me', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
  if (!req.user) {
    res.status(401).json({ success: false, message: 'Not authenticated.' });
    return;
  }

  res.json({
    success: true,
    user: {
      id: req.user._id.toString(),
      _id: req.user._id.toString(),
      name: req.user.name,
      email: req.user.email,
      username: req.user.username,
      role: req.user.role,
      department: req.user.department,
      designation: req.user.designation,
      employeeId: req.user.employeeId,
      branch: req.user.branch,
      accessLevel: req.user.accessLevel,
      status: req.user.status,
      permissions: req.user.permissions,
      modulePermissions: req.user.modulePermissions,
      temporaryAccess: req.user.temporaryAccess,
      mustChangePassword: req.user.mustChangePassword,
      isDefaultPassword: req.user.isDefaultPassword,
      lastLogin: req.user.lastLogin,
      phone: req.user.phone,
    },
  });
});

// 3. POST /api/auth/logout
authRouter.post('/logout', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
  if (req.user) {
    await AuditLog.create({
      userId: req.user._id.toString(),
      username: req.user.username,
      userRole: req.user.role,
      action: 'USER_LOGOUT',
      module: 'Authentication',
      details: `User ${req.user.username} logged out.`,
      ip: req.ip || '127.0.0.1',
    });
  }

  res.json({
    success: true,
    message: 'Logged out successfully.',
  });
});

// 4. POST /api/auth/change-password
authRouter.post('/change-password', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      res.status(400).json({
        success: false,
        message: 'Current password and new password are required.',
      });
      return;
    }

    if (newPassword.length < 4) {
      res.status(400).json({
        success: false,
        message: 'New password must be at least 4 characters long.',
      });
      return;
    }

    const user = await User.findById(req.user?._id);
    if (!user) {
      res.status(404).json({ success: false, message: 'User account not found.' });
      return;
    }

    const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isMatch) {
      res.status(400).json({ success: false, message: 'Incorrect current password.' });
      return;
    }

    user.passwordHash = await bcrypt.hash(newPassword, 10);
    user.mustChangePassword = false;
    user.isDefaultPassword = false;
    await user.save();

    await AuditLog.create({
      userId: user._id.toString(),
      username: user.username,
      userRole: user.role,
      action: 'CHANGE_PASSWORD',
      module: 'Authentication',
      details: `User ${user.username} successfully updated their password.`,
      ip: req.ip || '127.0.0.1',
    });

    res.json({
      success: true,
      message: 'Password changed successfully. Default password flag cleared.',
      user: {
        id: user._id.toString(),
        _id: user._id.toString(),
        name: user.name,
        username: user.username,
        mustChangePassword: false,
        isDefaultPassword: false,
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// 5. GET /api/auth/users (List all users for Super Admin Access Control)
authRouter.get('/users', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const users = await User.find().select('-passwordHash').sort({ createdAt: 1 });
    res.json({
      success: true,
      data: users,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// 6. POST /api/auth/users (Create new user by Super Admin)
authRouter.post('/users', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const {
      name,
      username,
      email,
      password,
      role,
      department,
      designation,
      employeeId,
      branch,
      accessLevel,
      modulePermissions,
    } = req.body;

    if (!name || !username || !email || !role) {
      res.status(400).json({ success: false, message: 'Name, username, email, and role are required.' });
      return;
    }

    const cleanUsername = username.trim();
    const cleanEmail = email.trim().toLowerCase();

    const existing = await User.findOne({
      $or: [
        { username: { $regex: new RegExp(`^${cleanUsername}$`, 'i') } },
        { email: { $regex: new RegExp(`^${cleanEmail}$`, 'i') } },
      ],
    });

    if (existing) {
      res.status(400).json({ success: false, message: 'Username or email is already registered in the system.' });
      return;
    }

    const initialPassword = password && password.trim() ? password.trim() : '1234';
    const passwordHash = await bcrypt.hash(initialPassword, 10);

    const newUser = await User.create({
      name,
      username: cleanUsername,
      email: cleanEmail,
      passwordHash,
      role,
      department: department || 'General',
      designation: designation || 'Staff',
      employeeId: employeeId || `EMP-${Date.now().toString().slice(-4)}`,
      branch: branch || 'Main Medical Campus',
      accessLevel: accessLevel || (role === 'Super Admin' ? 'all' : 'department'),
      status: 'active',
      isDefaultPassword: initialPassword === '1234',
      mustChangePassword: initialPassword === '1234',
      permissions: role === 'Super Admin' ? ['*'] : [`${role.toLowerCase().split(' ')[0]}.*`],
      modulePermissions: modulePermissions || {},
    });

    await AuditLog.create({
      userId: req.user?._id.toString(),
      username: req.user?.username || 'Super Admin',
      userRole: req.user?.role || 'Super Admin',
      action: 'CREATE_USER',
      module: 'AccessControl',
      recordId: newUser.username,
      details: `Created new user account: ${newUser.username} (${newUser.role}) in department ${newUser.department}`,
      ip: req.ip || '127.0.0.1',
    });

    res.status(201).json({
      success: true,
      data: newUser,
      message: `User ${newUser.username} created successfully with password ${initialPassword}.`,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// 7. PUT /api/auth/users/:id (Update user profile/details)
authRouter.put('/users/:id', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { name, email, role, department, designation, employeeId, branch, accessLevel, phone, status } = req.body;

    const user = await User.findById(id);
    if (!user) {
      res.status(404).json({ success: false, message: 'User account not found.' });
      return;
    }

    if (name) user.name = name;
    if (email) user.email = email.trim().toLowerCase();
    if (role) user.role = role;
    if (department) user.department = department;
    if (designation) user.designation = designation;
    if (employeeId) user.employeeId = employeeId;
    if (branch) user.branch = branch;
    if (accessLevel) user.accessLevel = accessLevel;
    if (phone) user.phone = phone;
    if (status) user.status = status;

    await user.save();

    await AuditLog.create({
      userId: req.user?._id.toString(),
      username: req.user?.username || 'Super Admin',
      userRole: req.user?.role || 'Super Admin',
      action: 'UPDATE_USER',
      module: 'AccessControl',
      recordId: user.username,
      details: `Updated details for user ${user.username}`,
      ip: req.ip || '127.0.0.1',
    });

    res.json({
      success: true,
      data: user,
      message: `User ${user.username} updated successfully.`,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// 8. POST /api/auth/users/:id/access (Super Admin Manage Access: Granular permissions, Data scope & Temporary access)
authRouter.post('/users/:id/access', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { accessLevel, modulePermissions, permissions, temporaryAccess } = req.body;

    const user = await User.findById(id);
    if (!user) {
      res.status(404).json({ success: false, message: 'User account not found.' });
      return;
    }

    if (accessLevel) user.accessLevel = accessLevel;
    if (modulePermissions) user.modulePermissions = modulePermissions;
    if (permissions) user.permissions = permissions;
    if (temporaryAccess !== undefined) user.temporaryAccess = temporaryAccess;

    await user.save();

    await AuditLog.create({
      userId: req.user?._id.toString(),
      username: req.user?.username || 'Super Admin',
      userRole: req.user?.role || 'Super Admin',
      action: 'MANAGE_ACCESS_PERMISSIONS',
      module: 'AccessControl',
      recordId: user.username,
      details: `Super Admin updated granular permissions and access level (${user.accessLevel}) for user ${user.username}`,
      ip: req.ip || '127.0.0.1',
    });

    res.json({
      success: true,
      message: `Granular access permissions saved for ${user.username}.`,
      data: user,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// 9. POST /api/auth/users/:id/reset-password (Super Admin Reset Password)
authRouter.post('/users/:id/reset-password', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { newPassword } = req.body;
    const resetPass = newPassword && newPassword.trim() ? newPassword.trim() : '1234';

    const user = await User.findById(id);
    if (!user) {
      res.status(404).json({ success: false, message: 'User not found.' });
      return;
    }

    user.passwordHash = await bcrypt.hash(resetPass, 10);
    user.isDefaultPassword = resetPass === '1234';
    user.mustChangePassword = true;
    user.failedLoginAttempts = 0;
    user.lockUntil = undefined;
    if (user.status === 'locked') user.status = 'active';

    await user.save();

    await AuditLog.create({
      userId: req.user?._id.toString(),
      username: req.user?.username || 'Super Admin',
      userRole: req.user?.role || 'Super Admin',
      action: 'ADMIN_RESET_PASSWORD',
      module: 'AccessControl',
      recordId: user.username,
      details: `Super Admin reset password for ${user.username} to ${resetPass}.`,
      ip: req.ip || '127.0.0.1',
    });

    res.json({
      success: true,
      message: `Password for ${user.username} has been reset to: ${resetPass}`,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// 10. POST /api/auth/users/:id/toggle-status (Super Admin Lock / Unlock / Activate / Deactivate)
authRouter.post('/users/:id/toggle-status', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { action } = req.body; // 'lock', 'unlock', 'activate', 'deactivate'

    const user = await User.findById(id);
    if (!user) {
      res.status(404).json({ success: false, message: 'User not found.' });
      return;
    }

    if (user.username === 'Sadmin' && (action === 'deactivate' || action === 'lock')) {
      res.status(400).json({ success: false, message: 'Cannot deactivate or lock the primary Super Admin account.' });
      return;
    }

    if (action === 'lock') {
      user.status = 'locked';
    } else if (action === 'unlock') {
      user.status = 'active';
      user.failedLoginAttempts = 0;
      user.lockUntil = undefined;
    } else if (action === 'deactivate') {
      user.status = 'inactive';
    } else if (action === 'activate') {
      user.status = 'active';
    }

    await user.save();

    await AuditLog.create({
      userId: req.user?._id.toString(),
      username: req.user?.username || 'Super Admin',
      userRole: req.user?.role || 'Super Admin',
      action: `USER_STATUS_${action.toUpperCase()}`,
      module: 'AccessControl',
      recordId: user.username,
      details: `User status changed to ${user.status} for ${user.username}`,
      ip: req.ip || '127.0.0.1',
    });

    res.json({
      success: true,
      message: `User ${user.username} status updated to ${user.status}.`,
      status: user.status,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// 11. DELETE /api/auth/users/:id (Delete user)
authRouter.delete('/users/:id', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const user = await User.findById(id);
    if (!user) {
      res.status(404).json({ success: false, message: 'User not found.' });
      return;
    }

    if (user.username.toLowerCase() === 'sadmin' || user.username.toLowerCase() === 'admin') {
      res.status(400).json({ success: false, message: 'Cannot delete primary administrative system account.' });
      return;
    }

    await User.findByIdAndDelete(id);

    await AuditLog.create({
      userId: req.user?._id.toString(),
      username: req.user?.username || 'Super Admin',
      userRole: req.user?.role || 'Super Admin',
      action: 'DELETE_USER',
      module: 'AccessControl',
      recordId: user.username,
      details: `Deleted user account ${user.username} (${user.role})`,
      ip: req.ip || '127.0.0.1',
    });

    res.json({
      success: true,
      message: `User ${user.username} removed successfully.`,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// 12. Access Requests (Enterprise Feature)
// GET /api/auth/access-requests
authRouter.get('/access-requests', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const requests = await AccessRequest.find().sort({ createdAt: -1 });
    res.json({ success: true, data: requests });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// POST /api/auth/access-requests
authRouter.post('/access-requests', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { module, requestedPermissions, reason } = req.body;
    if (!module || !reason) {
      res.status(400).json({ success: false, message: 'Module and reason are required.' });
      return;
    }

    const request = await AccessRequest.create({
      userId: req.user?._id.toString() || 'unknown',
      userName: req.user?.name || 'Staff User',
      userRole: req.user?.role || 'Staff',
      department: req.user?.department || 'General',
      module,
      requestedPermissions: requestedPermissions || ['view', 'create'],
      reason,
      status: 'pending',
    });

    await AuditLog.create({
      userId: req.user?._id.toString(),
      username: req.user?.username || 'Staff User',
      userRole: req.user?.role,
      action: 'SUBMIT_ACCESS_REQUEST',
      module: 'AccessControl',
      details: `User submitted access request for module [${module}] - Reason: ${reason}`,
      ip: req.ip || '127.0.0.1',
    });

    res.status(201).json({
      success: true,
      message: 'Access request submitted for Super Admin review.',
      data: request,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// POST /api/auth/access-requests/:id/approve
authRouter.post('/access-requests/:id/approve', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { adminNote } = req.body;

    const request = await AccessRequest.findById(id);
    if (!request) {
      res.status(404).json({ success: false, message: 'Access request not found.' });
      return;
    }

    request.status = 'approved';
    request.reviewedBy = req.user?.username || 'Super Admin';
    request.reviewedAt = new Date();
    request.adminNote = adminNote || 'Approved by Super Admin';
    await request.save();

    // Auto-grant permission to the target user
    const targetUser = await User.findById(request.userId);
    if (targetUser) {
      if (!targetUser.modulePermissions) targetUser.modulePermissions = {} as any;
      const mod = request.module.toLowerCase();
      const perms: any = targetUser.modulePermissions[mod] || {};
      for (const p of request.requestedPermissions) {
        perms[p] = true;
      }
      targetUser.modulePermissions[mod] = perms;
      targetUser.markModified('modulePermissions');
      await targetUser.save();
    }

    await AuditLog.create({
      userId: req.user?._id.toString(),
      username: req.user?.username || 'Super Admin',
      userRole: req.user?.role || 'Super Admin',
      action: 'APPROVE_ACCESS_REQUEST',
      module: 'AccessControl',
      details: `Super Admin approved access request for user ${request.userName} on module [${request.module}]`,
      ip: req.ip || '127.0.0.1',
    });

    res.json({
      success: true,
      message: `Access request approved and permissions granted to ${request.userName}.`,
      data: request,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// POST /api/auth/access-requests/:id/reject
authRouter.post('/access-requests/:id/reject', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { adminNote } = req.body;

    const request = await AccessRequest.findById(id);
    if (!request) {
      res.status(404).json({ success: false, message: 'Access request not found.' });
      return;
    }

    request.status = 'rejected';
    request.reviewedBy = req.user?.username || 'Super Admin';
    request.reviewedAt = new Date();
    request.adminNote = adminNote || 'Request declined by Super Admin';
    await request.save();

    await AuditLog.create({
      userId: req.user?._id.toString(),
      username: req.user?.username || 'Super Admin',
      userRole: req.user?.role || 'Super Admin',
      action: 'REJECT_ACCESS_REQUEST',
      module: 'AccessControl',
      details: `Super Admin rejected access request for user ${request.userName} on module [${request.module}]`,
      ip: req.ip || '127.0.0.1',
    });

    res.json({
      success: true,
      message: `Access request rejected.`,
      data: request,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// 13. System & Security Settings (Super Admin)
// GET /api/auth/settings
authRouter.get('/settings', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    let settings = await SystemSettings.findOne();
    if (!settings) {
      settings = await SystemSettings.create({});
    }
    res.json({ success: true, data: settings });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// PUT /api/auth/settings
authRouter.put('/settings', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    let settings = await SystemSettings.findOne();
    if (!settings) {
      settings = await SystemSettings.create(req.body);
    } else {
      Object.assign(settings, req.body);
      await settings.save();
    }

    await AuditLog.create({
      userId: req.user?._id.toString(),
      username: req.user?.username || 'Super Admin',
      userRole: req.user?.role || 'Super Admin',
      action: 'UPDATE_SYSTEM_SECURITY_SETTINGS',
      module: 'Settings',
      details: 'Super Admin updated security and hospital system settings.',
      ip: req.ip || '127.0.0.1',
    });

    res.json({
      success: true,
      message: 'System and security configuration updated successfully.',
      data: settings,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// 14. GET /api/auth/audit-logs
authRouter.get('/audit-logs', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const logs = await AuditLog.find().sort({ timestamp: -1 }).limit(200);
    res.json({ success: true, data: logs });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});
