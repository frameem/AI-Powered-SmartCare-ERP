import { Router, Response } from 'express';
import { Patient } from '../models/Patient.js';
import { AuditLog } from '../models/AuditLog.js';
import { authenticateToken, requirePermission, AuthRequest } from '../middleware/auth.js';

export const patientsRouter = Router();

patientsRouter.use(authenticateToken);

// Helper to generate next Patient ID: PAT-2026-000001
async function generatePatientId(): Promise<string> {
  const currentYear = new Date().getFullYear();
  const count = await Patient.countDocuments();
  const nextNum = (count + 1).toString().padStart(6, '0');
  return `PAT-${currentYear}-${nextNum}`;
}

// GET /api/patients
patientsRouter.get('/', requirePermission('patients.view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const search = (req.query.search as string) || '';
    const gender = (req.query.gender as string) || '';
    const bloodGroup = (req.query.bloodGroup as string) || '';
    const status = (req.query.status as string) || '';

    const query: any = {};

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { patientId: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }

    if (gender && gender !== 'all') query.gender = gender;
    if (bloodGroup && bloodGroup !== 'all') query.bloodGroup = bloodGroup;
    if (status && status !== 'all') query.status = status;

    const total = await Patient.countDocuments(query);
    const patients = await Patient.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    res.json({
      success: true,
      data: patients,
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

// GET /api/patients/:id
patientsRouter.get('/:id', requirePermission('patients.view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const patient = await Patient.findById(req.params.id);
    if (!patient) {
      res.status(404).json({ success: false, message: 'Patient record not found.' });
      return;
    }
    res.json({ success: true, data: patient });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// POST /api/patients
patientsRouter.post('/', requirePermission('patients.create'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const {
      name,
      dateOfBirth,
      gender,
      bloodGroup,
      phone,
      email,
      address,
      emergencyContact,
      allergies,
      medicalHistory,
      insurance,
    } = req.body;

    if (!name || !dateOfBirth || !gender || !bloodGroup || !phone || !address || !emergencyContact?.name || !emergencyContact?.phone) {
      res.status(400).json({
        success: false,
        message: 'Name, DOB, gender, blood group, phone, address, and emergency contact are required.',
      });
      return;
    }

    const patientId = await generatePatientId();

    const newPatient = await Patient.create({
      patientId,
      name: name.trim(),
      dateOfBirth,
      gender,
      bloodGroup,
      phone: phone.trim(),
      email: email ? email.trim() : undefined,
      address: address.trim(),
      emergencyContact,
      allergies: allergies || [],
      medicalHistory: medicalHistory || [],
      insurance,
      status: 'active',
    });

    await AuditLog.create({
      userId: req.user?._id.toString(),
      username: req.user?.username || 'admin',
      userRole: req.user?.role,
      action: 'CREATE_PATIENT',
      module: 'Patient Management',
      recordId: newPatient._id.toString(),
      details: `Registered new patient ${newPatient.name} (${newPatient.patientId})`,
      ip: req.ip || '127.0.0.1',
    });

    res.status(201).json({
      success: true,
      message: 'Patient registered successfully.',
      data: newPatient,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// PUT /api/patients/:id
patientsRouter.put('/:id', requirePermission('patients.edit'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const patient = await Patient.findById(req.params.id);
    if (!patient) {
      res.status(404).json({ success: false, message: 'Patient record not found.' });
      return;
    }

    const updates = req.body;
    delete updates.patientId; // Immutable identifier

    Object.assign(patient, updates);
    await patient.save();

    await AuditLog.create({
      userId: req.user?._id.toString(),
      username: req.user?.username || 'admin',
      userRole: req.user?.role,
      action: 'UPDATE_PATIENT',
      module: 'Patient Management',
      recordId: patient._id.toString(),
      details: `Updated details for patient ${patient.name} (${patient.patientId})`,
      ip: req.ip || '127.0.0.1',
    });

    res.json({
      success: true,
      message: 'Patient record updated successfully.',
      data: patient,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// DELETE /api/patients/:id
patientsRouter.delete('/:id', requirePermission('patients.delete'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const patient = await Patient.findById(req.params.id);
    if (!patient) {
      res.status(404).json({ success: false, message: 'Patient record not found.' });
      return;
    }

    await Patient.findByIdAndDelete(req.params.id);

    await AuditLog.create({
      userId: req.user?._id.toString(),
      username: req.user?.username || 'admin',
      userRole: req.user?.role,
      action: 'DELETE_PATIENT',
      module: 'Patient Management',
      recordId: req.params.id,
      details: `Deleted patient ${patient.name} (${patient.patientId})`,
      ip: req.ip || '127.0.0.1',
    });

    res.json({
      success: true,
      message: `Patient ${patient.name} deleted successfully.`,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});
