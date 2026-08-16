import { Router, Response } from 'express';
import { Attendance } from '../models/Attendance.js';
import { Employee } from '../models/Employee.js';
import { AuditLog } from '../models/AuditLog.js';
import { authenticateToken, requirePermission, AuthRequest } from '../middleware/auth.js';

export const attendanceRouter = Router();

attendanceRouter.use(authenticateToken);

// GET /api/attendance/today/:employeeId (Employee Self Service)
attendanceRouter.get('/today/:employeeId', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const todayDate = new Date().toISOString().split('T')[0];
    const attendance = await Attendance.findOne({ employeeId: req.params.employeeId, date: todayDate });
    res.json({ success: true, data: attendance || null });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// GET /api/attendance
attendanceRouter.get('/', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { date, employeeId, month } = req.query;
    const query: any = {};

    if (date) {
      query.date = date;
    } else if (month) {
      // YYYY-MM
      query.date = { $regex: `^${month}` };
    }

    if (employeeId) {
      query.employeeId = employeeId;
    }

    const records = await Attendance.find(query).sort({ date: -1, checkIn: -1 });

    // Join with employee names
    const employeeIds = [...new Set(records.map((r) => r.employeeId))];
    const employees = await Employee.find({ employeeId: { $in: employeeIds } }).select('employeeId name department designation');
    const empMap = new Map(employees.map((e) => [e.employeeId, e]));

    const enriched = records.map((r) => {
      const emp = empMap.get(r.employeeId);
      return {
        ...r.toObject(),
        employeeName: emp?.name || 'Unknown Staff',
        department: emp?.department || 'N/A',
        designation: emp?.designation || 'N/A',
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

// POST /api/attendance/check-in
attendanceRouter.post('/check-in', requirePermission('attendance.mark'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { employeeId, date, checkInTime, notes } = req.body;

    if (!employeeId) {
      res.status(400).json({ success: false, message: 'Employee ID is required.' });
      return;
    }

    const todayDate = date || new Date().toISOString().split('T')[0];
    const timeNow = checkInTime || new Date().toTimeString().split(' ')[0].substring(0, 5);

    const existing = await Attendance.findOne({ employeeId, date: todayDate });
    if (existing) {
      res.status(400).json({
        success: false,
        message: `Attendance already recorded for ${employeeId} on ${todayDate}.`,
      });
      return;
    }

    // Determine late status (standard check-in 09:00)
    const [hours, minutes] = timeNow.split(':').map(Number);
    const standardStartMinutes = 9 * 60;
    const actualMinutes = hours * 60 + minutes;
    const lateMinutes = actualMinutes > standardStartMinutes ? actualMinutes - standardStartMinutes : 0;
    const status = lateMinutes > 15 ? 'late' : 'present';

    const attendance = await Attendance.create({
      employeeId,
      date: todayDate,
      checkIn: timeNow,
      status,
      lateMinutes,
      workingHours: 0,
      overtimeHours: 0,
      notes: notes || '',
    });

    res.status(201).json({
      success: true,
      message: `Check-in recorded at ${timeNow} (Status: ${status}).`,
      data: attendance,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// POST /api/attendance/check-out
attendanceRouter.post('/check-out', requirePermission('attendance.mark'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { employeeId, date, checkOutTime } = req.body;

    if (!employeeId) {
      res.status(400).json({ success: false, message: 'Employee ID is required.' });
      return;
    }

    const todayDate = date || new Date().toISOString().split('T')[0];
    const timeNow = checkOutTime || new Date().toTimeString().split(' ')[0].substring(0, 5);

    const attendance = await Attendance.findOne({ employeeId, date: todayDate });
    if (!attendance) {
      res.status(404).json({
        success: false,
        message: `No check-in record found for ${employeeId} on ${todayDate}. Please check in first.`,
      });
      return;
    }

    attendance.checkOut = timeNow;

    // Calculate working hours
    const [inHours, inMinutes] = attendance.checkIn.split(':').map(Number);
    const [outHours, outMinutes] = timeNow.split(':').map(Number);

    const totalMinutes = outHours * 60 + outMinutes - (inHours * 60 + inMinutes);
    const workingHours = Math.max(0, Math.round((totalMinutes / 60) * 10) / 10);
    const standardDailyHours = 8.0;
    const overtimeHours = workingHours > standardDailyHours ? Math.round((workingHours - standardDailyHours) * 10) / 10 : 0;

    attendance.workingHours = workingHours;
    attendance.overtimeHours = overtimeHours;
    await attendance.save();

    res.json({
      success: true,
      message: `Check-out recorded at ${timeNow}. Total Working: ${workingHours} hrs, Overtime: ${overtimeHours} hrs.`,
      data: attendance,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});
