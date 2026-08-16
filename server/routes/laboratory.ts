import { Router, Response } from 'express';
import { LabTest, LabReport } from '../models/Laboratory.js';
import { Patient } from '../models/Patient.js';
import { Doctor } from '../models/Doctor.js';
import { Invoice } from '../models/Billing.js';
import { AuditLog } from '../models/AuditLog.js';
import { authenticateToken, requirePermission, AuthRequest } from '../middleware/auth.js';

export const laboratoryRouter = Router();

laboratoryRouter.use(authenticateToken);

// ======================== LAB TESTS ========================

// GET /api/laboratory/tests
laboratoryRouter.get('/tests', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { category } = req.query;
    const query: any = {};
    if (category && category !== 'all') query.category = category;

    const tests = await LabTest.find(query).sort({ category: 1, name: 1 });
    res.json({ success: true, data: tests });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// POST /api/laboratory/tests
laboratoryRouter.post('/tests', requirePermission('laboratory.order'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { testCode, name, category, price, normalRange, unit, sampleType } = req.body;

    if (!testCode || !name || !category || !price || !normalRange || !unit) {
      res.status(400).json({ success: false, message: 'All test parameters are required.' });
      return;
    }

    const test = await LabTest.create({
      testCode: testCode.toUpperCase(),
      name,
      category,
      price: Number(price),
      normalRange,
      unit,
      sampleType: sampleType || 'Blood',
    });

    res.status(201).json({ success: true, message: 'Lab test created.', data: test });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// ======================== LAB REPORTS / ORDERS ========================

// GET /api/laboratory/reports
laboratoryRouter.get('/reports', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { status, patientId, isAbnormal } = req.query;
    const query: any = {};

    if (status && status !== 'all') query.status = status;
    if (patientId) query.patientId = patientId;
    if (isAbnormal === 'true') query.isAbnormal = true;

    const reports = await LabReport.find(query).sort({ createdAt: -1 });
    res.json({ success: true, data: reports });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// POST /api/laboratory/reports (Order diagnostic tests)
laboratoryRouter.post('/reports', requirePermission('laboratory.order'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { patientId, doctorId, testCodes } = req.body;

    if (!patientId || !doctorId || !testCodes || testCodes.length === 0) {
      res.status(400).json({ success: false, message: 'Patient, Doctor, and at least one test code are required.' });
      return;
    }

    const patient = await Patient.findOne({ patientId });
    const doctor = await Doctor.findOne({ doctorId });

    if (!patient || !doctor) {
      res.status(404).json({ success: false, message: 'Patient or Doctor not found.' });
      return;
    }

    const tests = await LabTest.find({ testCode: { $in: testCodes } });
    if (tests.length === 0) {
      res.status(404).json({ success: false, message: 'Specified tests not found in catalog.' });
      return;
    }

    const createdReports = [];
    const invoiceItems = [];

    for (const test of tests) {
      const count = await LabReport.countDocuments();
      const reportId = `LAB-2026-${(count + 1).toString().padStart(5, '0')}`;

      const report = await LabReport.create({
        reportId,
        patientId: patient.patientId,
        patientName: patient.name,
        doctorId: doctor.doctorId,
        doctorName: doctor.name,
        testCode: test.testCode,
        testName: test.name,
        category: test.category,
        normalRange: test.normalRange,
        unit: test.unit,
        status: 'ordered',
      });

      createdReports.push(report);

      invoiceItems.push({
        description: `Diagnostic Test: ${test.name} (${test.testCode})`,
        category: 'Laboratory',
        quantity: 1,
        unitPrice: test.price,
        total: test.price,
      });
    }

    // Auto-generate invoice for diagnostic lab tests
    const totalAmount = invoiceItems.reduce((acc, item) => acc + item.total, 0);
    const invCount = await Invoice.countDocuments();
    const invoiceNumber = `INV-LAB-${new Date().getFullYear()}-${(invCount + 1).toString().padStart(5, '0')}`;

    await Invoice.create({
      invoiceNumber,
      patientId: patient.patientId,
      patientName: patient.name,
      module: 'Laboratory',
      items: invoiceItems,
      subtotal: totalAmount,
      discount: 0,
      tax: 0,
      totalAmount,
      paidAmount: 0,
      dueAmount: totalAmount,
      status: 'UNPAID',
      dueDate: new Date().toISOString().split('T')[0],
    });

    res.status(201).json({
      success: true,
      message: `Ordered ${createdReports.length} lab test(s). Invoice ${invoiceNumber} created.`,
      data: createdReports,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// PUT /api/laboratory/reports/:id (Update test result, verify & mark abnormal)
laboratoryRouter.put('/reports/:id', requirePermission('laboratory.process'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { resultValue, isAbnormal, doctorNotes, status } = req.body;

    const report = await LabReport.findById(req.params.id);
    if (!report) {
      res.status(404).json({ success: false, message: 'Lab report not found.' });
      return;
    }

    if (resultValue !== undefined) report.resultValue = resultValue;
    if (isAbnormal !== undefined) report.isAbnormal = isAbnormal;
    if (doctorNotes !== undefined) report.doctorNotes = doctorNotes;

    if (status) {
      report.status = status;
      if (status === 'completed') report.completedAt = new Date();
      if (status === 'verified') {
        report.verifiedBy = req.user?.name || req.user?.username || 'Lab Specialist';
        report.completedAt = report.completedAt || new Date();
      }
    }

    await report.save();

    await AuditLog.create({
      userId: req.user?._id.toString(),
      username: req.user?.username || 'lab',
      userRole: req.user?.role,
      action: 'UPDATE_LAB_REPORT',
      module: 'Laboratory',
      recordId: report._id.toString(),
      details: `Updated lab report result for ${report.testName} (${report.patientName}) to ${report.status}`,
      ip: req.ip || '127.0.0.1',
    });

    res.json({
      success: true,
      message: 'Lab report updated successfully.',
      data: report,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});
