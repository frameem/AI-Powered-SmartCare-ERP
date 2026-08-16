import { Router, Response } from 'express';
import { Payroll, EmployeeLoan, SalaryAdvance } from '../models/Payroll.js';
import { Employee } from '../models/Employee.js';
import { Attendance } from '../models/Attendance.js';
import { AccountTransaction } from '../models/Accounts.js';
import { AuditLog } from '../models/AuditLog.js';
import { authenticateToken, requirePermission, AuthRequest } from '../middleware/auth.js';

export const payrollRouter = Router();

payrollRouter.use(authenticateToken);

// GET /api/payroll
payrollRouter.get('/', requirePermission('payroll.view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { month, department, paymentStatus } = req.query;
    const query: any = {};

    if (month) query.month = month;
    if (department && department !== 'all') query.department = department;
    if (paymentStatus && paymentStatus !== 'all') query.paymentStatus = paymentStatus;

    const payrolls = await Payroll.find(query).sort({ month: -1, department: 1 });
    res.json({ success: true, data: payrolls });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// POST /api/payroll/generate
payrollRouter.post('/generate', requirePermission('payroll.generate'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { month, bonusPercentage = 0 } = req.body; // e.g. "2026-08"

    if (!month) {
      res.status(400).json({ success: false, message: 'Salary month is required (format: YYYY-MM).' });
      return;
    }

    const [yearStr] = month.split('-');
    const year = parseInt(yearStr);

    const employees = await Employee.find({ status: 'active' });
    if (employees.length === 0) {
      res.status(400).json({ success: false, message: 'No active employees found to process.' });
      return;
    }

    const generatedPayrolls = [];

    for (const emp of employees) {
      // 1. Basic salary
      const basic = emp.basicSalary;

      // 2. Allowances (Standard hospital compensation formula)
      const houseRent = Math.round(basic * 0.3);
      const medical = Math.round(basic * 0.1);
      const transport = Math.round(basic * 0.05);
      const food = Math.round(basic * 0.05);
      const otherAllowances = 0;
      const totalAllowances = houseRent + medical + transport + food + otherAllowances;

      // 3. Attendance & Overtime calculation from MongoDB
      const attendanceRecords = await Attendance.find({
        employeeId: emp.employeeId,
        date: { $regex: `^${month}` },
      });

      let totalOvertimeHours = 0;
      let lateCount = 0;

      for (const att of attendanceRecords) {
        totalOvertimeHours += att.overtimeHours || 0;
        if (att.status === 'late') lateCount += 1;
      }

      const hourlyRate = Math.round(basic / 200); // approx 200 working hrs/month
      const overtimeAmount = Math.round(totalOvertimeHours * hourlyRate * 1.5);
      const bonus = bonusPercentage > 0 ? Math.round(basic * (bonusPercentage / 100)) : 0;

      const grossSalary = basic + totalAllowances + overtimeAmount + bonus;

      // 4. Deductions
      // Tax: progressive approx (e.g. 5% if gross > 50,000, 10% if gross > 100,000)
      let tax = 0;
      if (grossSalary > 100000) tax = Math.round((grossSalary - 100000) * 0.1 + 2500);
      else if (grossSalary > 50000) tax = Math.round((grossSalary - 50000) * 0.05);

      const providentFund = Math.round(basic * 0.08);

      // Active Loan deduction check from MongoDB
      const activeLoan = await EmployeeLoan.findOne({
        employeeId: emp.employeeId,
        status: 'active',
        remainingAmount: { $gt: 0 },
      });
      const loanDeduction = activeLoan ? Math.min(activeLoan.monthlyDeduction, activeLoan.remainingAmount) : 0;

      // Approved Salary Advance deduction check
      const salaryAdvance = await SalaryAdvance.findOne({
        employeeId: emp.employeeId,
        targetMonth: month,
        status: 'approved',
      });
      const advanceDeduction = salaryAdvance ? salaryAdvance.amount : 0;

      // Late deduction: after 3 late days, 0.5 day deduction
      const lateDeduction = lateCount >= 3 ? Math.round((basic / 30) * 0.5 * Math.floor(lateCount / 3)) : 0;
      const absenceDeduction = 0;

      const totalDeductions = tax + providentFund + loanDeduction + advanceDeduction + lateDeduction + absenceDeduction;
      const netSalary = grossSalary - totalDeductions;

      const payrollId = `PAY-${month}-${emp.employeeId}`;

      // Upsert payroll in MongoDB
      const payrollRecord = await Payroll.findOneAndUpdate(
        { employeeId: emp.employeeId, month },
        {
          payrollId,
          employeeId: emp.employeeId,
          employeeName: emp.name,
          department: emp.department,
          designation: emp.designation,
          month,
          year,
          basicSalary: basic,
          allowances: {
            houseRent,
            medical,
            transport,
            food,
            other: otherAllowances,
          },
          overtime: {
            hours: totalOvertimeHours,
            ratePerHour: Math.round(hourlyRate * 1.5),
            amount: overtimeAmount,
          },
          bonus,
          grossSalary,
          deductions: {
            tax,
            providentFund,
            loanDeduction,
            advanceDeduction,
            lateDeduction,
            absenceDeduction,
            other: 0,
          },
          totalDeductions,
          netSalary,
          paymentStatus: 'pending',
          generatedBy: req.user?.name || req.user?.username || 'HR Admin',
        },
        { upsert: true, new: true }
      );

      generatedPayrolls.push(payrollRecord);
    }

    await AuditLog.create({
      userId: req.user?._id.toString(),
      username: req.user?.username || 'admin',
      userRole: req.user?.role,
      action: 'GENERATE_PAYROLL',
      module: 'Payroll',
      details: `Generated payroll for month ${month} for ${generatedPayrolls.length} employees. Total Net: $${generatedPayrolls.reduce((sum, p) => sum + p.netSalary, 0).toLocaleString()}`,
      ip: req.ip || '127.0.0.1',
    });

    res.json({
      success: true,
      message: `Payroll for ${month} generated successfully for ${generatedPayrolls.length} employees.`,
      data: generatedPayrolls,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// PUT /api/payroll/:id/pay
payrollRouter.put('/:id/pay', requirePermission('payroll.approve'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { paymentMethod = 'bank-transfer' } = req.body;
    const payroll = await Payroll.findById(req.params.id);

    if (!payroll) {
      res.status(404).json({ success: false, message: 'Payroll record not found.' });
      return;
    }

    if (payroll.paymentStatus === 'paid') {
      res.status(400).json({ success: false, message: 'Payroll is already marked as paid.' });
      return;
    }

    payroll.paymentStatus = 'paid';
    payroll.paymentMethod = paymentMethod;
    payroll.paidAt = new Date();
    await payroll.save();

    // Deduct loan / advance records if applicable in MongoDB
    if (payroll.deductions.loanDeduction > 0) {
      const activeLoan = await EmployeeLoan.findOne({
        employeeId: payroll.employeeId,
        status: 'active',
      });
      if (activeLoan) {
        activeLoan.paidAmount += payroll.deductions.loanDeduction;
        activeLoan.remainingAmount = Math.max(0, activeLoan.amount - activeLoan.paidAmount);
        if (activeLoan.remainingAmount <= 0) {
          activeLoan.status = 'completed';
        }
        await activeLoan.save();
      }
    }

    if (payroll.deductions.advanceDeduction > 0) {
      await SalaryAdvance.updateMany(
        { employeeId: payroll.employeeId, targetMonth: payroll.month, status: 'approved' },
        { status: 'deducted' }
      );
    }

    // Automatically record expense in Accounts ledger!
    const txId = `EXP-PAY-${payroll.payrollId}`;
    await AccountTransaction.create({
      transactionId: txId,
      type: 'expense',
      category: 'Staff Payroll',
      amount: payroll.netSalary,
      paymentMethod: 'bank',
      description: `Salary disbursement for ${payroll.employeeName} (${payroll.employeeId}) for ${payroll.month}`,
      referenceId: payroll.payrollId,
      branch: 'Main Campus Hospital',
      date: new Date().toISOString().split('T')[0],
      recordedBy: req.user?.name || req.user?.username || 'Finance Dept',
    });

    await AuditLog.create({
      userId: req.user?._id.toString(),
      username: req.user?.username || 'admin',
      userRole: req.user?.role,
      action: 'PAYROLL_DISBURSEMENT',
      module: 'Payroll',
      recordId: payroll._id.toString(),
      details: `Disbursed salary of $${payroll.netSalary} to ${payroll.employeeName} for ${payroll.month}`,
      ip: req.ip || '127.0.0.1',
    });

    res.json({
      success: true,
      message: `Salary for ${payroll.employeeName} marked as paid. Expense logged in Accounts.`,
      data: payroll,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// GET /api/payroll/:id/payslip
payrollRouter.get('/:id/payslip', requirePermission('payroll.view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const payroll = await Payroll.findById(req.params.id);
    if (!payroll) {
      res.status(404).json({ success: false, message: 'Payroll record not found.' });
      return;
    }

    const employee = await Employee.findOne({ employeeId: payroll.employeeId });

    res.json({
      success: true,
      data: {
        hospitalName: 'Smart Care Integrated Health Services',
        hospitalAddress: 'Central Healthcare Boulevard, Medical District',
        hospitalPhone: '+1 (800) 555-SMARTCARE',
        payslip: payroll,
        employeeDetails: employee,
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// LOANS
payrollRouter.get('/loans', requirePermission('payroll.view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const loans = await EmployeeLoan.find().sort({ appliedDate: -1 });
    res.json({ success: true, data: loans });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

payrollRouter.post('/loans', requirePermission('payroll.generate'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { employeeId, amount, monthlyDeduction, purpose } = req.body;
    const loanId = `LOAN-${Date.now().toString().slice(-6)}`;

    const newLoan = await EmployeeLoan.create({
      loanId,
      employeeId,
      amount: Number(amount),
      monthlyDeduction: Number(monthlyDeduction),
      paidAmount: 0,
      remainingAmount: Number(amount),
      purpose,
      status: 'approved',
      approvedDate: new Date(),
    });

    res.status(201).json({ success: true, message: 'Employee loan approved.', data: newLoan });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// ADVANCES
payrollRouter.get('/advances', requirePermission('payroll.view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const advances = await SalaryAdvance.find().sort({ requestedDate: -1 });
    res.json({ success: true, data: advances });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

payrollRouter.post('/advances', requirePermission('payroll.generate'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { employeeId, amount, targetMonth, reason } = req.body;
    const advanceId = `ADV-${Date.now().toString().slice(-6)}`;

    const newAdvance = await SalaryAdvance.create({
      advanceId,
      employeeId,
      amount: Number(amount),
      targetMonth,
      reason,
      status: 'approved',
      approvedDate: new Date(),
    });

    res.status(201).json({ success: true, message: 'Salary advance approved.', data: newAdvance });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});
