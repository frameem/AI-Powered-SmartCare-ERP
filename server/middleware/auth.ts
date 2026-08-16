import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { User, IUser } from '../models/User.js';

export interface AuthRequest extends Request {
  user?: IUser;
}

const JWT_SECRET = process.env.JWT_SECRET || 'smart_care_hospital_erp_jwt_secret_key_2026';

export function signJwt(payload: object): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '24h' });
}

export async function authenticateToken(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;

  if (!token) {
    res.status(401).json({
      success: false,
      message: 'Access denied. Valid authentication token required. Please sign in.',
    });
    return;
  }

  try {
    const decoded: any = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(decoded.id).select('-passwordHash');

    if (!user) {
      res.status(401).json({
        success: false,
        message: 'Invalid session token: User account no longer exists.',
      });
      return;
    }

    if (user.status === 'locked' || (user.lockUntil && user.lockUntil > new Date())) {
      res.status(403).json({
        success: false,
        message: 'Account is locked. Please contact the Super Admin.',
      });
      return;
    }

    if (user.status === 'inactive') {
      res.status(403).json({
        success: false,
        message: 'Account is inactive. Please contact the Super Admin.',
      });
      return;
    }

    req.user = user;
    next();
  } catch (error: any) {
    res.status(401).json({
      success: false,
      message: 'Unauthorized: Session token has expired or is invalid. Please login again.',
    });
  }
}

/**
 * Granular module and action permission check middleware
 * Super Admin has universal access
 * Regular roles or custom users must have explicit permissions
 */
export function requirePermission(permission: string) {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized: Please log in to perform this action.',
      });
      return;
    }

    // Super Admin has universal access
    if (req.user.role === 'Super Admin') {
      return next();
    }

    // Check universal wildcard
    if (req.user.permissions && req.user.permissions.includes('*')) {
      return next();
    }

    // Check exact permission string (e.g. 'patients.delete')
    if (req.user.permissions && req.user.permissions.includes(permission)) {
      return next();
    }

    // Check module-level permission in modulePermissions map
    const [moduleName, action] = permission.split('.');
    if (moduleName && req.user.modulePermissions) {
      const moduleMap: any = req.user.modulePermissions;
      const modPerms = typeof moduleMap.get === 'function' ? moduleMap.get(moduleName) : moduleMap[moduleName];
      if (modPerms && (modPerms[action] || modPerms.manage)) {
        return next();
      }
    }

    // Check temporary access if active
    if (req.user.temporaryAccess && req.user.temporaryAccess.length > 0) {
      const now = new Date();
      const temp = req.user.temporaryAccess.find(
        (t) =>
          t.active &&
          t.module.toLowerCase() === moduleName.toLowerCase() &&
          new Date(t.validFrom) <= now &&
          new Date(t.validTo) >= now
      );
      if (temp && (temp.permissions.includes(action) || temp.permissions.includes('*'))) {
        return next();
      }
    }

    // Check module wildcard (e.g. 'patients.*')
    if (req.user.permissions && req.user.permissions.includes(`${moduleName}.*`)) {
      return next();
    }

    res.status(403).json({
      success: false,
      message: 'You do not have permission to perform this action.',
      requiredPermission: permission,
    });
  };
}
