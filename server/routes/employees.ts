import { Router, Request, Response } from 'express';
import { Employee } from '../models/Employee.js';
import { AuditLog } from '../models/AuditLog.js';
import { authenticateToken, requirePermission, AuthRequest } from '../middleware/auth.js';

export const employeesRouter = Router();

// Public staff QR verification endpoint
employeesRouter.get('/verify/:employeeId', async (req: Request, res: Response): Promise<void> => {
  try {
    const employee = await Employee.findOne({ employeeId: req.params.employeeId }).select(
      'employeeId name department designation joiningDate status photo'
    );

    if (!employee) {
      res.status(404).json({
        success: false,
        message: 'Official Hospital Employee verification failed: ID not found in registry.',
      });
      return;
    }

    res.json({
      success: true,
      verified: true,
      hospital: 'Smart Care Integrated Health Services',
      data: employee,
      verificationTimestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// All routes below require token
employeesRouter.use(authenticateToken);

async function generateEmployeeId(): Promise<string> {
  const count = await Employee.countDocuments();
  const nextNum = (count + 1).toString().padStart(3, '0');
  return `EMP-2026-${nextNum}`;
}

// GET /api/employees
employeesRouter.get('/', requirePermission('employees.view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const search = (req.query.search as string) || '';
    const department = (req.query.department as string) || '';
    const status = (req.query.status as string) || '';

    const query: any = {};

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { employeeId: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { designation: { $regex: search, $options: 'i' } },
      ];
    }

    if (department && department !== 'all') query.department = department;
    if (status && status !== 'all') query.status = status;

    const total = await Employee.countDocuments(query);
    const employees = await Employee.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    res.json({
      success: true,
      data: employees,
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

// GET /api/employees/:id
employeesRouter.get('/:id', requirePermission('employees.view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const employee = await Employee.findById(req.params.id);
    if (!employee) {
      res.status(404).json({ success: false, message: 'Employee record not found.' });
      return;
    }
    res.json({ success: true, data: employee });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// POST /api/employees
employeesRouter.post('/', requirePermission('employees.create'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const {
      name,
      photo,
      phone,
      email,
      NID,
      dateOfBirth,
      address,
      department,
      designation,
      joiningDate,
      employmentType,
      basicSalary,
      bankAccount,
      emergencyContact,
      status,
      leaveBalance,
    } = req.body;

    if (!name || !phone || !email || !NID || !department || !designation || !basicSalary || !bankAccount?.accountNumber) {
      res.status(400).json({
        success: false,
        message: 'Name, phone, email, NID, department, designation, salary, and bank details are required.',
      });
      return;
    }

    const employeeId = await generateEmployeeId();

    const newEmployee = await Employee.create({
      employeeId,
      name: name.trim(),
      photo,
      phone: phone.trim(),
      email: email.trim().toLowerCase(),
      NID: NID.trim(),
      dateOfBirth: dateOfBirth || '1990-01-01',
      address: address || 'Staff Quarters',
      department,
      designation,
      joiningDate: joiningDate || new Date().toISOString().split('T')[0],
      employmentType: employmentType || 'full-time',
      basicSalary: Number(basicSalary),
      bankAccount,
      emergencyContact: emergencyContact || { name: 'Emergency Contact', relation: 'Family', phone: phone },
      status: status || 'active',
      leaveBalance: leaveBalance || { casual: 12, sick: 14, annual: 18 },
      documents: [],
    });

    await AuditLog.create({
      userId: req.user?._id.toString(),
      username: req.user?.username || 'admin',
      userRole: req.user?.role,
      action: 'CREATE_EMPLOYEE',
      module: 'HRM',
      recordId: newEmployee._id.toString(),
      details: `Created employee ${newEmployee.name} (${newEmployee.employeeId}) in ${newEmployee.department}`,
      ip: req.ip || '127.0.0.1',
    });

    res.status(201).json({
      success: true,
      message: 'Employee registered successfully.',
      data: newEmployee,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// PUT /api/employees/:id
employeesRouter.put('/:id', requirePermission('employees.edit'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const employee = await Employee.findById(req.params.id);
    if (!employee) {
      res.status(404).json({ success: false, message: 'Employee not found.' });
      return;
    }

    const updates = req.body;
    delete updates.employeeId; // Immutable

    Object.assign(employee, updates);
    await employee.save();

    await AuditLog.create({
      userId: req.user?._id.toString(),
      username: req.user?.username || 'admin',
      userRole: req.user?.role,
      action: 'UPDATE_EMPLOYEE',
      module: 'HRM',
      recordId: employee._id.toString(),
      details: `Updated employee profile for ${employee.name} (${employee.employeeId})`,
      ip: req.ip || '127.0.0.1',
    });

    res.json({
      success: true,
      message: 'Employee updated successfully.',
      data: employee,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// DELETE /api/employees/:id
employeesRouter.delete('/:id', requirePermission('employees.delete'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const employee = await Employee.findById(req.params.id);
    if (!employee) {
      res.status(404).json({ success: false, message: 'Employee not found.' });
      return;
    }

    await Employee.findByIdAndDelete(req.params.id);

    await AuditLog.create({
      userId: req.user?._id.toString(),
      username: req.user?.username || 'admin',
      userRole: req.user?.role,
      action: 'DELETE_EMPLOYEE',
      module: 'HRM',
      recordId: req.params.id,
      details: `Deleted employee ${employee.name} (${employee.employeeId})`,
      ip: req.ip || '127.0.0.1',
    });

    res.json({
      success: true,
      message: `Employee ${employee.name} deleted successfully.`,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// POST /api/employees/:id/document
employeesRouter.post('/:id/document', requirePermission('employees.edit'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { title, fileUrl } = req.body;
    const employee = await Employee.findById(req.params.id);
    if (!employee) {
      res.status(404).json({ success: false, message: 'Employee not found.' });
      return;
    }

    employee.documents.push({
      title: title || 'Staff Document',
      fileUrl: fileUrl || 'https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?auto=format&fit=crop&w=400&q=80',
      uploadedAt: new Date(),
    });

    await employee.save();

    res.json({
      success: true,
      message: 'Document recorded successfully.',
      data: employee.documents,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});
