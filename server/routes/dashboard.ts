import { Router, Response } from 'express';
import { Patient } from '../models/Patient.js';
import { Appointment } from '../models/Appointment.js';
import { Doctor } from '../models/Doctor.js';
import { Bed } from '../models/Bed.js';
import { LabReport } from '../models/Laboratory.js';
import { Medicine } from '../models/Pharmacy.js';
import { Employee } from '../models/Employee.js';
import { Payroll } from '../models/Payroll.js';
import { AccountTransaction } from '../models/Accounts.js';
import { AuditLog } from '../models/AuditLog.js';
import { authenticateToken, AuthRequest } from '../middleware/auth.js';

export const dashboardRouter = Router();

dashboardRouter.use(authenticateToken);

// GET /api/dashboard/summary
dashboardRouter.get('/summary', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const currentMonth = today.substring(0, 7); // "YYYY-MM"

    const [
      totalPatients,
      todayAppointments,
      activeDoctors,
      occupiedBeds,
      availableBeds,
      totalBeds,
      pendingLabReports,
      lowStockMedicines,
      totalEmployees,
      recentAuditLogs,
    ] = await Promise.all([
      Patient.countDocuments(),
      Appointment.countDocuments({ appointmentDate: today }),
      Doctor.countDocuments({ availabilityStatus: 'available' }),
      Bed.countDocuments({ status: 'occupied' }),
      Bed.countDocuments({ status: 'available' }),
      Bed.countDocuments(),
      LabReport.countDocuments({ status: { $in: ['ordered', 'sample-collected', 'processing'] } }),
      Medicine.countDocuments({ $expr: { $lte: ['$stockQuantity', '$minStockLevel'] } }),
      Employee.countDocuments({ status: 'active' }),
      AuditLog.find().sort({ timestamp: -1 }).limit(8),
    ]);

    // Financial aggregations
    const monthlyIncomeAgg = await AccountTransaction.aggregate([
      { $match: { type: 'income', date: { $regex: `^${currentMonth}` } } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]);

    const monthlyExpenseAgg = await AccountTransaction.aggregate([
      { $match: { type: 'expense', date: { $regex: `^${currentMonth}` } } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]);

    const monthlyPayrollAgg = await Payroll.aggregate([
      { $match: { month: currentMonth } },
      { $group: { _id: null, total: { $sum: '$netSalary' } } },
    ]);

    // Bed distribution by Ward
    const bedOccupancyByWard = await Bed.aggregate([
      {
        $group: {
          _id: '$ward',
          total: { $sum: 1 },
          occupied: { $sum: { $cond: [{ $eq: ['$status', 'occupied'] }, 1, 0] } },
          available: { $sum: { $cond: [{ $eq: ['$status', 'available'] }, 1, 0] } },
        },
      },
    ]);

    // Weekly appointment trends
    const appointmentTrends = await Appointment.aggregate([
      {
        $group: {
          _id: '$appointmentDate',
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: -1 } },
      { $limit: 7 },
    ]);

    const monthlyRevenue = monthlyIncomeAgg[0]?.total || 0;
    const monthlyExpenses = monthlyExpenseAgg[0]?.total || 0;
    const monthlyPayroll = monthlyPayrollAgg[0]?.total || 0;

    res.json({
      success: true,
      data: {
        totalPatients,
        todayAppointments,
        activeDoctors,
        occupiedBeds,
        availableBeds,
        totalBeds,
        bedOccupancyRate: totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0,
        monthlyRevenue,
        monthlyExpenses,
        netSurplus: monthlyRevenue - monthlyExpenses,
        pendingLabReports,
        lowStockMedicines,
        totalEmployees,
        monthlyPayroll,
        bedOccupancyByWard,
        appointmentTrends: appointmentTrends.reverse(),
        recentActivities: recentAuditLogs,
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});
