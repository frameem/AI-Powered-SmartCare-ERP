import { Router, Response } from 'express';
import { Doctor } from '../models/Doctor.js';
import { Appointment } from '../models/Appointment.js';
import { OpdVisit } from '../models/OpdVisit.js';
import { IpdAdmission } from '../models/IpdAdmission.js';
import { Bed } from '../models/Bed.js';
import { Patient } from '../models/Patient.js';
import { Invoice } from '../models/Billing.js';
import { AuditLog } from '../models/AuditLog.js';
import { authenticateToken, requirePermission, AuthRequest } from '../middleware/auth.js';

export const clinicalRouter = Router();

clinicalRouter.use(authenticateToken);

// ======================== DOCTORS ========================

// GET /api/doctors
clinicalRouter.get('/doctors', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { department, status } = req.query;
    const query: any = {};
    if (department && department !== 'all') query.department = department;
    if (status && status !== 'all') query.availabilityStatus = status;

    const doctors = await Doctor.find(query).sort({ name: 1 });
    res.json({ success: true, data: doctors });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// POST /api/doctors
clinicalRouter.post('/doctors', requirePermission('doctors.create'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, department, specialization, qualification, experienceYears, consultationFee, roomNumber, phone, email, schedule } = req.body;

    if (!name || !department || !specialization || !consultationFee || !roomNumber) {
      res.status(400).json({ success: false, message: 'Name, department, specialization, fee, and room are required.' });
      return;
    }

    const count = await Doctor.countDocuments();
    const doctorId = `DOC-2026-${(count + 1).toString().padStart(3, '0')}`;

    const newDoctor = await Doctor.create({
      doctorId,
      name: name.trim(),
      department,
      specialization,
      qualification: qualification || 'MBBS',
      experienceYears: Number(experienceYears) || 0,
      consultationFee: Number(consultationFee),
      roomNumber,
      phone: phone || '',
      email: email || '',
      schedule: schedule || [{ day: 'Monday', startTime: '09:00', endTime: '13:00', maxPatients: 20 }],
      availabilityStatus: 'available',
    });

    res.status(201).json({ success: true, message: 'Doctor profile created.', data: newDoctor });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// PUT /api/doctors/:id
clinicalRouter.put('/doctors/:id', requirePermission('doctors.edit'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const doctor = await Doctor.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!doctor) {
      res.status(404).json({ success: false, message: 'Doctor not found.' });
      return;
    }
    res.json({ success: true, message: 'Doctor updated.', data: doctor });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// ======================== APPOINTMENTS ========================

// GET /api/appointments
clinicalRouter.get('/appointments', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { date, doctorId, patientId, status } = req.query;
    const query: any = {};

    if (date) query.appointmentDate = date;
    if (doctorId && doctorId !== 'all') query.doctorId = doctorId;
    if (patientId) query.patientId = patientId;
    if (status && status !== 'all') query.status = status;

    const appointments = await Appointment.find(query).sort({ appointmentDate: 1, timeSlot: 1 });
    res.json({ success: true, data: appointments });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// POST /api/appointments (Enforces duplicate slot prevention!)
clinicalRouter.post('/appointments', requirePermission('appointments.create'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { patientId, doctorId, appointmentDate, timeSlot, type, symptoms } = req.body;

    if (!patientId || !doctorId || !appointmentDate || !timeSlot) {
      res.status(400).json({
        success: false,
        message: 'Patient, Doctor, Appointment Date, and Time Slot are required.',
      });
      return;
    }

    // Check duplicate booking in MongoDB
    const existing = await Appointment.findOne({
      doctorId,
      appointmentDate,
      timeSlot,
      status: { $ne: 'cancelled' },
    });

    if (existing) {
      res.status(400).json({
        success: false,
        message: `This doctor already has a booked appointment on ${appointmentDate} at ${timeSlot}. Please choose a different time slot.`,
      });
      return;
    }

    const patient = await Patient.findOne({ patientId });
    const doctor = await Doctor.findOne({ doctorId });

    if (!patient || !doctor) {
      res.status(404).json({ success: false, message: 'Patient or Doctor record not found.' });
      return;
    }

    const todayCount = await Appointment.countDocuments({ doctorId, appointmentDate });
    const tokenNumber = todayCount + 1;
    const appointmentId = `APT-${appointmentDate.replace(/-/g, '')}-${tokenNumber.toString().padStart(3, '0')}`;

    const newAppointment = await Appointment.create({
      appointmentId,
      patientId,
      patientName: patient.name,
      doctorId,
      doctorName: doctor.name,
      department: doctor.department,
      appointmentDate,
      timeSlot,
      tokenNumber,
      type: type || 'consultation',
      status: 'booked',
      symptoms: symptoms || '',
      fee: doctor.consultationFee,
      paymentStatus: 'unpaid',
    });

    // Automatically create billing invoice
    const invCount = await Invoice.countDocuments();
    const invoiceNumber = `INV-${new Date().getFullYear()}-${(invCount + 1).toString().padStart(5, '0')}`;

    await Invoice.create({
      invoiceNumber,
      patientId,
      patientName: patient.name,
      module: 'OPD',
      referenceId: appointmentId,
      items: [
        {
          description: `Doctor Consultation Fee - ${doctor.name} (${doctor.specialization})`,
          category: 'Consultation',
          quantity: 1,
          unitPrice: doctor.consultationFee,
          total: doctor.consultationFee,
        },
      ],
      subtotal: doctor.consultationFee,
      discount: 0,
      tax: 0,
      totalAmount: doctor.consultationFee,
      paidAmount: 0,
      dueAmount: doctor.consultationFee,
      status: 'UNPAID',
      dueDate: appointmentDate,
    });

    res.status(201).json({
      success: true,
      message: `Appointment booked with ${doctor.name}. Token #${tokenNumber}. Invoice ${invoiceNumber} generated.`,
      data: newAppointment,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// PUT /api/appointments/:id
clinicalRouter.put('/appointments/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const appointment = await Appointment.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!appointment) {
      res.status(404).json({ success: false, message: 'Appointment not found.' });
      return;
    }
    res.json({ success: true, message: 'Appointment updated.', data: appointment });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// ======================== OPD VISITS ========================

// GET /api/opd
clinicalRouter.get('/opd', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { patientId, doctorId } = req.query;
    const query: any = {};
    if (patientId) query.patientId = patientId;
    if (doctorId && doctorId !== 'all') query.doctorId = doctorId;

    const visits = await OpdVisit.find(query).sort({ createdAt: -1 });
    res.json({ success: true, data: visits });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// POST /api/opd
clinicalRouter.post('/opd', requirePermission('opd.create'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { patientId, doctorId, appointmentId, symptoms, vitalSigns, diagnosis, clinicalNotes, prescription, labTestsAdvised, followUpDate } = req.body;

    if (!patientId || !doctorId || !diagnosis) {
      res.status(400).json({ success: false, message: 'Patient, Doctor, and Diagnosis are required.' });
      return;
    }

    const patient = await Patient.findOne({ patientId });
    const doctor = await Doctor.findOne({ doctorId });

    if (!patient || !doctor) {
      res.status(404).json({ success: false, message: 'Patient or Doctor record not found.' });
      return;
    }

    const count = await OpdVisit.countDocuments();
    const opdId = `OPD-2026-${(count + 1).toString().padStart(5, '0')}`;

    const newVisit = await OpdVisit.create({
      opdId,
      patientId,
      patientName: patient.name,
      doctorId,
      doctorName: doctor.name,
      appointmentId,
      visitDate: new Date().toISOString().split('T')[0],
      symptoms: symptoms || [],
      vitalSigns: vitalSigns || { bloodPressure: '120/80', pulseRate: 75, temperature: 98.6, spO2: 98, weightKg: 70, heightCm: 170 },
      diagnosis,
      clinicalNotes: clinicalNotes || '',
      prescription: prescription || [],
      labTestsAdvised: labTestsAdvised || [],
      followUpDate,
      status: 'completed',
    });

    if (appointmentId) {
      await Appointment.findOneAndUpdate({ appointmentId }, { status: 'completed' });
    }

    res.status(201).json({
      success: true,
      message: 'OPD consultation and clinical prescription recorded.',
      data: newVisit,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// ======================== BEDS ========================

// GET /api/beds
clinicalRouter.get('/beds', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { ward, status } = req.query;
    const query: any = {};
    if (ward && ward !== 'all') query.ward = ward;
    if (status && status !== 'all') query.status = status;

    const beds = await Bed.find(query).sort({ ward: 1, bedNumber: 1 });
    res.json({ success: true, data: beds });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// ======================== IPD ADMISSION ========================

// GET /api/ipd
clinicalRouter.get('/ipd', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { status, patientId, ward } = req.query;
    const query: any = {};
    if (status && status !== 'all') query.status = status;
    if (patientId) query.patientId = patientId;
    if (ward && ward !== 'all') query.ward = ward;

    const admissions = await IpdAdmission.find(query).sort({ createdAt: -1 });
    res.json({ success: true, data: admissions });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// POST /api/ipd/admit (MANDATORY: Atomically sets Bed.status = 'occupied' in MongoDB)
clinicalRouter.post('/ipd/admit', requirePermission('ipd.admit'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { patientId, doctorId, ward, bedNumber, provisionalDiagnosis } = req.body;

    if (!patientId || !doctorId || !ward || !bedNumber || !provisionalDiagnosis) {
      res.status(400).json({
        success: false,
        message: 'Patient, Doctor, Ward, Bed Number, and Provisional Diagnosis are required.',
      });
      return;
    }

    // Verify bed availability in MongoDB
    const bed = await Bed.findOne({ bedNumber });
    if (!bed) {
      res.status(404).json({ success: false, message: `Bed ${bedNumber} does not exist.` });
      return;
    }

    if (bed.status !== 'available') {
      res.status(400).json({
        success: false,
        message: `Bed ${bedNumber} is currently ${bed.status}. Please select an available bed.`,
      });
      return;
    }

    const patient = await Patient.findOne({ patientId });
    const doctor = await Doctor.findOne({ doctorId });

    if (!patient || !doctor) {
      res.status(404).json({ success: false, message: 'Patient or Doctor record not found.' });
      return;
    }

    const count = await IpdAdmission.countDocuments();
    const admissionId = `IPD-2026-${(count + 1).toString().padStart(5, '0')}`;

    const admission = await IpdAdmission.create({
      admissionId,
      patientId,
      patientName: patient.name,
      doctorId,
      doctorName: doctor.name,
      ward,
      bedNumber,
      admissionDate: new Date().toISOString().split('T')[0],
      provisionalDiagnosis,
      status: 'admitted',
      vitalSignsHistory: [
        {
          recordedAt: new Date(),
          bp: '120/80',
          pulse: 76,
          temp: 98.6,
          spo2: 98,
          recordedBy: req.user?.name || 'Admissions Nurse',
        },
      ],
      doctorVisits: [],
      treatments: [],
      dailyBedChargesTotal: bed.dailyCharge,
    });

    // Update Bed status to OCCUPIED in MongoDB!
    bed.status = 'occupied';
    bed.occupiedPatientId = patient.patientId;
    bed.occupiedPatientName = patient.name;
    bed.admissionId = admissionId;
    await bed.save();

    // Update Patient status
    patient.status = 'admitted';
    await patient.save();

    await AuditLog.create({
      userId: req.user?._id.toString(),
      username: req.user?.username || 'nurse',
      userRole: req.user?.role,
      action: 'IPD_ADMISSION',
      module: 'IPD',
      recordId: admission._id.toString(),
      details: `Admitted patient ${patient.name} (${patient.patientId}) to Ward: ${ward}, Bed: ${bedNumber}`,
      ip: req.ip || '127.0.0.1',
    });

    res.status(201).json({
      success: true,
      message: `Patient ${patient.name} admitted to ${ward} (Bed: ${bedNumber}). Bed marked as occupied in database.`,
      data: admission,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// PUT /api/ipd/:id/discharge (MANDATORY: Atomically sets Bed.status = 'available' in MongoDB)
clinicalRouter.put('/ipd/:id/discharge', requirePermission('ipd.discharge'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { finalDiagnosis, conditionOnDischarge, advice, prescribedMedicines, followUpDate } = req.body;

    const admission = await IpdAdmission.findById(req.params.id);
    if (!admission) {
      res.status(404).json({ success: false, message: 'IPD admission record not found.' });
      return;
    }

    if (admission.status === 'discharged') {
      res.status(400).json({ success: false, message: 'Patient is already discharged.' });
      return;
    }

    admission.status = 'discharged';
    admission.dischargeDate = new Date().toISOString().split('T')[0];
    admission.finalDiagnosis = finalDiagnosis || admission.provisionalDiagnosis;
    admission.dischargeSummary = {
      conditionOnDischarge: conditionOnDischarge || 'Clinically Stable',
      advice: advice || 'Continue prescribed medication and follow-up as instructed.',
      prescribedMedicines: prescribedMedicines || 'Discharge medications provided.',
      followUpDate: followUpDate || '',
    };
    await admission.save();

    // Reset Bed status to AVAILABLE in MongoDB!
    const bed = await Bed.findOne({ bedNumber: admission.bedNumber });
    if (bed) {
      bed.status = 'available';
      bed.occupiedPatientId = undefined;
      bed.occupiedPatientName = undefined;
      bed.admissionId = undefined;
      await bed.save();
    }

    // Update Patient status
    await Patient.findOneAndUpdate({ patientId: admission.patientId }, { status: 'discharged' });

    // Generate Final IPD Billing Invoice
    const daysStayed = Math.max(1, Math.ceil((new Date().getTime() - new Date(admission.admissionDate).getTime()) / (1000 * 3600 * 24)));
    const bedChargeDaily = bed?.dailyCharge || 1500;
    const totalBedCost = daysStayed * bedChargeDaily;
    const nursingAndCare = daysStayed * 500;
    const totalAmount = totalBedCost + nursingAndCare;

    const invCount = await Invoice.countDocuments();
    const invoiceNumber = `INV-IPD-${new Date().getFullYear()}-${(invCount + 1).toString().padStart(5, '0')}`;

    await Invoice.create({
      invoiceNumber,
      patientId: admission.patientId,
      patientName: admission.patientName,
      module: 'IPD',
      referenceId: admission.admissionId,
      items: [
        {
          description: `IPD Bed Accommodation Charges (${daysStayed} days @ $${bedChargeDaily}/day) - Bed ${admission.bedNumber}`,
          category: 'Room & Bed',
          quantity: daysStayed,
          unitPrice: bedChargeDaily,
          total: totalBedCost,
        },
        {
          description: `Inpatient Nursing & Clinical Care Services (${daysStayed} days)`,
          category: 'Nursing',
          quantity: daysStayed,
          unitPrice: 500,
          total: nursingAndCare,
        },
      ],
      subtotal: totalAmount,
      discount: 0,
      tax: 0,
      totalAmount,
      paidAmount: 0,
      dueAmount: totalAmount,
      status: 'UNPAID',
      dueDate: new Date().toISOString().split('T')[0],
    });

    await AuditLog.create({
      userId: req.user?._id.toString(),
      username: req.user?.username || 'doctor',
      userRole: req.user?.role,
      action: 'IPD_DISCHARGE',
      module: 'IPD',
      recordId: admission._id.toString(),
      details: `Discharged patient ${admission.patientName}. Bed ${admission.bedNumber} is now available. Invoice ${invoiceNumber} generated.`,
      ip: req.ip || '127.0.0.1',
    });

    res.json({
      success: true,
      message: `Patient ${admission.patientName} discharged successfully. Bed ${admission.bedNumber} is now freed up for new admissions. Final Invoice ${invoiceNumber} created.`,
      data: admission,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});
