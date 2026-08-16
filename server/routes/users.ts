import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { Role } from '../models/Role.js';
import { AuditLog } from '../models/AuditLog.js';
import { authenticateToken, requirePermission, AuthRequest } from '../middleware/auth.js';

export const usersRouter = Router();

usersRouter.use(authenticateToken);

// GET /api/users (with pagination, search, filter)
usersRouter.get('/', requirePermission('users.view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const search = (req.query.search as string) || '';
    const role = (req.query.role as string) || '';
    const status = (req.query.status as string) || '';

    const query: any = {};

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { username: { $regex: search, $options: 'i' } },
      ];
    }

    if (role && role !== 'all') {
      query.role = role;
    }

    if (status && status !== 'all') {
      query.status = status;
    }

    const total = await User.countDocuments(query);
    const users = await User.find(query)
      .select('-passwordHash')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    res.json({
      success: true,
      data: users,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// GET /api/users/:id
usersRouter.get('/:id', requirePermission('users.view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const user = await User.findById(req.params.id).select('-passwordHash');
    if (!user) {
      res.status(404).json({ success: false, message: 'User not found.' });
      return;
    }
    res.json({ success: true, data: user });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// POST /api/users
usersRouter.post('/', requirePermission('users.create'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, email, username, password, role, permissions, department, status } = req.body;

    if (!name || !email || !username || !password || !role) {
      res.status(400).json({
        success: false,
        message: 'Name, email, username, password, and role are required.',
      });
      return;
    }

    const existing = await User.findOne({
      $or: [{ username: username.trim() }, { email: email.trim().toLowerCase() }],
    });

    if (existing) {
      res.status(400).json({
        success: false,
        message: 'A user with this username or email already exists.',
      });
      return;
    }

    let finalPermissions = permissions;
    if (!finalPermissions || finalPermissions.length === 0) {
      const roleDoc = await Role.findOne({ name: role });
      finalPermissions = roleDoc?.permissions || [];
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const newUser = await User.create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      username: username.trim(),
      passwordHash,
      role,
      permissions: finalPermissions,
      department: department || 'General',
      status: status || 'active',
    });

    await AuditLog.create({
      userId: req.user?._id.toString(),
      username: req.user?.username || 'admin',
      userRole: req.user?.role,
      action: 'CREATE_USER',
      module: 'User Management',
      recordId: newUser._id.toString(),
      details: `Created new user ${newUser.username} with role ${newUser.role}`,
      ip: req.ip || '127.0.0.1',
    });

    const userObj = newUser.toObject();
    delete userObj.passwordHash;

    res.status(201).json({
      success: true,
      message: 'User created successfully.',
      data: userObj,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// PUT /api/users/:id
usersRouter.put('/:id', requirePermission('users.edit'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, email, role, permissions, department, status, password } = req.body;

    const user = await User.findById(req.params.id);
    if (!user) {
      res.status(404).json({ success: false, message: 'User not found.' });
      return;
    }

    if (name) user.name = name.trim();
    if (email) user.email = email.trim().toLowerCase();
    if (role) user.role = role;
    if (permissions) user.permissions = permissions;
    if (department) user.department = department;
    if (status) user.status = status;
    if (password && password.trim() !== '') {
      user.passwordHash = await bcrypt.hash(password, 10);
    }

    await user.save();

    await AuditLog.create({
      userId: req.user?._id.toString(),
      username: req.user?.username || 'admin',
      userRole: req.user?.role,
      action: 'UPDATE_USER',
      module: 'User Management',
      recordId: user._id.toString(),
      details: `Updated user profile for ${user.username}`,
      ip: req.ip || '127.0.0.1',
    });

    const userObj = user.toObject();
    delete userObj.passwordHash;

    res.json({
      success: true,
      message: 'User updated successfully.',
      data: userObj,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// DELETE /api/users/:id
usersRouter.delete('/:id', requirePermission('users.delete'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      res.status(404).json({ success: false, message: 'User not found.' });
      return;
    }

    if (user.username === 'admin') {
      res.status(400).json({
        success: false,
        message: 'The master Super Admin account cannot be deleted.',
      });
      return;
    }

    await User.findByIdAndDelete(req.params.id);

    await AuditLog.create({
      userId: req.user?._id.toString(),
      username: req.user?.username || 'admin',
      userRole: req.user?.role,
      action: 'DELETE_USER',
      module: 'User Management',
      recordId: req.params.id,
      details: `Deleted user ${user.username}`,
      ip: req.ip || '127.0.0.1',
    });

    res.json({
      success: true,
      message: `User ${user.username} deleted successfully.`,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});
