import { Router, Response } from 'express';
import { Employee } from '../models/Employee.js';
import { Attendance } from '../models/Attendance.js';
import { Payroll } from '../models/Payroll.js';
import { ItAsset } from '../models/ItAsset.js';
import { ItTicket } from '../models/ItTicket.js';
import { Patient } from '../models/Patient.js';
import { Appointment } from '../models/Appointment.js';
import { Invoice } from '../models/Billing.js';
import { InventoryItem } from '../models/Inventory.js';
import { authenticateToken, AuthRequest } from '../middleware/auth.js';

export const reportsRouter = Router();

reportsRouter.use(authenticateToken);

// GET /api/reports/summary
reportsRouter.get('/summary', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userRole = req.user?.role || 'Employee';
    const isSuperAdmin = userRole === 'Super Admin';
    const isHr = ['Super Admin', 'HR Admin', 'HR Manager'].includes(userRole);
    const isIt = ['Super Admin', 'IT Admin', 'IT Support'].includes(userRole);
    const isAccounts = ['Super Admin', 'Accountant'].includes(userRole);
    const isClinical = ['Super Admin', 'Doctor', 'Nurse'].includes(userRole);

    const reportData: any = {};

    if (isSuperAdmin || isHr) {
      const totalEmployees = await Employee.countDocuments();
      const todayStr = new Date().toISOString().split('T')[0];
      const todayPresent = await Attendance.countDocuments({ date: todayStr, status: 'present' });
      const todayLate = await Attendance.countDocuments({ date: todayStr, status: 'late' });
      const currentMonth = new Date().toISOString().slice(0, 7);
      const monthlyPayrolls = await Payroll.find({ month: currentMonth });
      const totalSalaryPaid = monthlyPayrolls.reduce((sum, p) => sum + (p.netSalary || 0), 0);

      reportData.hr = {
        totalEmployees,
        todayPresent,
        todayLate,
        todayAbsent: Math.max(0, totalEmployees - (todayPresent + todayLate)),
        totalSalaryPaid,
        payrollCount: monthlyPayrolls.length,
      };
    }

    if (isSuperAdmin || isIt) {
      const totalAssets = await ItAsset.countDocuments();
      const activeTickets = await ItTicket.countDocuments({ status: { $in: ['open', 'in-progress'] } });
      const urgentTickets = await ItTicket.countDocuments({ priority: 'urgent', status: { $ne: 'closed' } });
      const resolvedTickets = await ItTicket.countDocuments({ status: { $in: ['resolved', 'closed'] } });

      reportData.it = {
        totalAssets,
        activeTickets,
        urgentTickets,
        resolvedTickets,
      };
    }

    if (isSuperAdmin || isClinical) {
      const totalPatients = await Patient.countDocuments();
      const todayAppointments = await Appointment.countDocuments();

      reportData.clinical = {
        totalPatients,
        todayAppointments,
      };
    }

    if (isSuperAdmin || isAccounts) {
      const invoices = await Invoice.find();
      const totalBilled = invoices.reduce((s, i) => s + (i.totalAmount || 0), 0);
      const totalCollected = invoices.reduce((s, i) => s + (i.paidAmount || 0), 0);
      const outstandingDue = invoices.reduce((s, i) => s + (i.dueAmount || 0), 0);

      reportData.finance = {
        totalBilled,
        totalCollected,
        outstandingDue,
        invoiceCount: invoices.length,
      };
    }

    if (isSuperAdmin) {
      const totalInventory = await InventoryItem.countDocuments();
      const lowStockItems = await InventoryItem.countDocuments({
        $expr: { $lte: ['$quantity', '$minQuantity'] },
      });

      reportData.inventory = {
        totalInventory,
        lowStockItems,
      };
    }

    res.json({
      success: true,
      data: reportData,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});
