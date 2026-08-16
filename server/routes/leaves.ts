import { Router, Response } from 'express';
import { Leave } from '../models/Leave.js';
import { Employee } from '../models/Employee.js';
import { AuditLog } from '../models/AuditLog.js';
import { authenticateToken, requirePermission, AuthRequest } from '../middleware/auth.js';

export const leavesRouter = Router();

leavesRouter.use(authenticateToken);

async function generateLeaveId(): Promise<string> {
  const count = await Leave.countDocuments();
  const nextNum = (count + 1).toString().padStart(4, '0');
  return `LV-2026-${nextNum}`;
}

// GET /api/leaves
leavesRouter.get('/', requirePermission('leaves.view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { status, employeeId } = req.query;
    const query: any = {};

    if (status && status !== 'all') query.status = status;
    if (employeeId) query.employeeId = employeeId;

    const leaves = await Leave.find(query).sort({ appliedAt: -1 });

    const employeeIds = [...new Set(leaves.map((l) => l.employeeId))];
    const employees = await Employee.find({ employeeId: { $in: employeeIds } }).select('employeeId name department designation leaveBalance');
    const empMap = new Map(employees.map((e) => [e.employeeId, e]));

    const enriched = leaves.map((l) => {
      const emp = empMap.get(l.employeeId);
      return {
        ...l.toObject(),
        employeeName: emp?.name || 'Unknown Staff',
        department: emp?.department || 'N/A',
        leaveBalance: emp?.leaveBalance,
      };
    });

    res.json({
      success: true,
      data: enriched,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// POST /api/leaves
leavesRouter.post('/', requirePermission('leaves.apply'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { employeeId, leaveType, startDate, endDate, days, reason } = req.body;

    if (!employeeId || !leaveType || !startDate || !endDate || !days || !reason) {
      res.status(400).json({
        success: false,
        message: 'Employee ID, leave type, start date, end date, days, and reason are required.',
      });
      return;
    }

    const employee = await Employee.findOne({ employeeId });
    if (!employee) {
      res.status(404).json({ success: false, message: 'Employee not found.' });
      return;
    }

    // Check balance
    const currentBalance = (employee.leaveBalance as any)[leaveType] ?? 0;
    if (currentBalance < Number(days)) {
      res.status(400).json({
        success: false,
        message: `Insufficient ${leaveType} leave balance. Available: ${currentBalance} days, Requested: ${days} days.`,
      });
      return;
    }

    const leaveId = await generateLeaveId();
    const newLeave = await Leave.create({
      leaveId,
      employeeId,
      leaveType,
      startDate,
      endDate,
      days: Number(days),
      reason: reason.trim(),
      status: 'pending',
    });

    await AuditLog.create({
      userId: req.user?._id.toString(),
      username: req.user?.username || 'user',
      userRole: req.user?.role,
      action: 'APPLY_LEAVE',
      module: 'HRM',
      recordId: newLeave._id.toString(),
      details: `Employee ${employee.name} (${employeeId}) applied for ${days} days ${leaveType} leave.`,
      ip: req.ip || '127.0.0.1',
    });

    res.status(201).json({
      success: true,
      message: 'Leave application submitted for approval.',
      data: newLeave,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// PUT /api/leaves/:id/approve
leavesRouter.put('/:id/approve', requirePermission('leaves.approve'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { remarks } = req.body;
    const leave = await Leave.findById(req.params.id);

    if (!leave) {
      res.status(404).json({ success: false, message: 'Leave application not found.' });
      return;
    }

    if (leave.status !== 'pending') {
      res.status(400).json({
        success: false,
        message: `Cannot approve leave that is already ${leave.status}.`,
      });
      return;
    }

    const employee = await Employee.findOne({ employeeId: leave.employeeId });
    if (!employee) {
      res.status(404).json({ success: false, message: 'Associated employee not found.' });
      return;
    }

    // Deduct leave balance in MongoDB!
    const lType = leave.leaveType as 'casual' | 'sick' | 'annual';
    if (employee.leaveBalance && typeof employee.leaveBalance[lType] === 'number') {
      employee.leaveBalance[lType] = Math.max(0, employee.leaveBalance[lType] - leave.days);
      await employee.save();
    }

    leave.status = 'approved';
    leave.reviewedBy = req.user?.name || req.user?.username || 'HR Manager';
    leave.reviewedAt = new Date();
    leave.remarks = remarks || 'Approved by HR';
    await leave.save();

    await AuditLog.create({
      userId: req.user?._id.toString(),
      username: req.user?.username || 'hr',
      userRole: req.user?.role,
      action: 'APPROVE_LEAVE',
      module: 'HRM',
      recordId: leave._id.toString(),
      details: `Approved ${leave.days} days ${leave.leaveType} leave for employee ${employee.name}. Balance updated.`,
      ip: req.ip || '127.0.0.1',
    });

    res.json({
      success: true,
      message: `Leave approved. ${employee.name}'s ${leave.leaveType} balance is now ${employee.leaveBalance[lType]} days.`,
      data: leave,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// PUT /api/leaves/:id/reject
leavesRouter.put('/:id/reject', requirePermission('leaves.approve'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { remarks } = req.body;
    const leave = await Leave.findById(req.params.id);

    if (!leave) {
      res.status(404).json({ success: false, message: 'Leave application not found.' });
      return;
    }

    if (leave.status !== 'pending') {
      res.status(400).json({
        success: false,
        message: `Cannot reject leave that is already ${leave.status}.`,
      });
      return;
    }

    leave.status = 'rejected';
    leave.reviewedBy = req.user?.name || req.user?.username || 'HR Manager';
    leave.reviewedAt = new Date();
    leave.remarks = remarks || 'Rejected by HR Management';
    await leave.save();

    await AuditLog.create({
      userId: req.user?._id.toString(),
      username: req.user?.username || 'hr',
      userRole: req.user?.role,
      action: 'REJECT_LEAVE',
      module: 'HRM',
      recordId: leave._id.toString(),
      details: `Rejected leave request for employee ${leave.employeeId}`,
      ip: req.ip || '127.0.0.1',
    });

    res.json({
      success: true,
      message: 'Leave application rejected.',
      data: leave,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});
