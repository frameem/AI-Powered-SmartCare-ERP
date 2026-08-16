import { Router, Response } from 'express';
import { Role } from '../models/Role.js';
import { AuditLog } from '../models/AuditLog.js';
import { ALL_PERMISSIONS } from '../seed.js';
import { authenticateToken, requirePermission, AuthRequest } from '../middleware/auth.js';

export const rolesRouter = Router();

rolesRouter.use(authenticateToken);

// GET /api/roles
rolesRouter.get('/', requirePermission('roles.view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const roles = await Role.find().sort({ createdAt: 1 });
    res.json({
      success: true,
      data: roles,
      availablePermissions: ALL_PERMISSIONS,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// POST /api/roles
rolesRouter.post('/', requirePermission('roles.create'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, description, permissions } = req.body;

    if (!name || !description) {
      res.status(400).json({ success: false, message: 'Role name and description are required.' });
      return;
    }

    const existing = await Role.findOne({ name: name.trim() });
    if (existing) {
      res.status(400).json({ success: false, message: 'Role with this name already exists.' });
      return;
    }

    const newRole = await Role.create({
      name: name.trim(),
      description: description.trim(),
      permissions: permissions || [],
      isSystem: false,
    });

    await AuditLog.create({
      userId: req.user?._id.toString(),
      username: req.user?.username || 'admin',
      userRole: req.user?.role,
      action: 'CREATE_ROLE',
      module: 'Role Management',
      recordId: newRole._id.toString(),
      details: `Created custom role ${newRole.name}`,
      ip: req.ip || '127.0.0.1',
    });

    res.status(201).json({
      success: true,
      message: 'Role created successfully.',
      data: newRole,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// PUT /api/roles/:id
rolesRouter.put('/:id', requirePermission('roles.edit'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, description, permissions } = req.body;

    const role = await Role.findById(req.params.id);
    if (!role) {
      res.status(404).json({ success: false, message: 'Role not found.' });
      return;
    }

    if (role.name === 'Super Admin' && name !== 'Super Admin') {
      res.status(400).json({ success: false, message: 'Cannot rename Super Admin system role.' });
      return;
    }

    if (name) role.name = name.trim();
    if (description) role.description = description.trim();
    if (permissions) role.permissions = permissions;

    await role.save();

    await AuditLog.create({
      userId: req.user?._id.toString(),
      username: req.user?.username || 'admin',
      userRole: req.user?.role,
      action: 'UPDATE_ROLE',
      module: 'Role Management',
      recordId: role._id.toString(),
      details: `Updated role definition for ${role.name}`,
      ip: req.ip || '127.0.0.1',
    });

    res.json({
      success: true,
      message: 'Role updated successfully.',
      data: role,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// DELETE /api/roles/:id
rolesRouter.delete('/:id', requirePermission('roles.delete'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const role = await Role.findById(req.params.id);
    if (!role) {
      res.status(404).json({ success: false, message: 'Role not found.' });
      return;
    }

    if (role.isSystem) {
      res.status(400).json({ success: false, message: 'System defined roles cannot be deleted.' });
      return;
    }

    await Role.findByIdAndDelete(req.params.id);

    await AuditLog.create({
      userId: req.user?._id.toString(),
      username: req.user?.username || 'admin',
      userRole: req.user?.role,
      action: 'DELETE_ROLE',
      module: 'Role Management',
      recordId: req.params.id,
      details: `Deleted role ${role.name}`,
      ip: req.ip || '127.0.0.1',
    });

    res.json({
      success: true,
      message: `Role ${role.name} deleted successfully.`,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});
