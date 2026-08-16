import mongoose, { Schema, Document } from 'mongoose';

export interface IBed extends Document {
  bedNumber: string; // e.g. "ICU-01", "GEN-102"
  ward: 'General Ward' | 'Semi-Private' | 'Private VIP' | 'ICU' | 'CCU' | 'Emergency' | 'Pediatric' | 'Maternity';
  bedType: 'standard' | 'electric-icu' | 'deluxe';
  dailyCharge: number;
  status: 'available' | 'occupied' | 'maintenance' | 'cleaning';
  occupiedPatientId?: string;
  occupiedPatientName?: string;
  admissionId?: string;
}

const BedSchema = new Schema<IBed>(
  {
    bedNumber: { type: String, required: true, unique: true, index: true },
    ward: {
      type: String,
      enum: ['General Ward', 'Semi-Private', 'Private VIP', 'ICU', 'CCU', 'Emergency', 'Pediatric', 'Maternity'],
      required: true,
    },
    bedType: {
      type: String,
      enum: ['standard', 'electric-icu', 'deluxe'],
      default: 'standard',
    },
    dailyCharge: { type: Number, required: true, default: 1500 },
    status: {
      type: String,
      enum: ['available', 'occupied', 'maintenance', 'cleaning'],
      default: 'available',
    },
    occupiedPatientId: { type: String },
    occupiedPatientName: { type: String },
    admissionId: { type: String },
  },
  { timestamps: true }
);

export const Bed = (mongoose.models.Bed as mongoose.Model<IBed>) || mongoose.model<IBed>('Bed', BedSchema);

export interface IIpdAdmission extends Document {
  admissionId: string;
  patientId: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  ward: string;
  bedNumber: string;
  admissionDate: string;
  dischargeDate?: string;
  provisionalDiagnosis: string;
  finalDiagnosis?: string;
  vitalSignsHistory: Array<{
    recordedAt: Date;
    bp: string;
    pulse: number;
    temp: number;
    spo2: number;
    recordedBy: string;
  }>;
  doctorVisits: Array<{
    visitedAt: Date;
    doctorName: string;
    notes: string;
    instructions: string;
  }>;
  treatments: Array<{
    administeredAt: Date;
    medication: string;
    dosage: string;
    nurseName: string;
  }>;
  dailyBedChargesTotal: number;
  status: 'admitted' | 'discharged' | 'transferred';
  dischargeSummary?: {
    conditionOnDischarge: string;
    advice: string;
    prescribedMedicines: string;
    followUpDate: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

const IpdAdmissionSchema = new Schema<IIpdAdmission>(
  {
    admissionId: { type: String, required: true, unique: true, index: true },
    patientId: { type: String, required: true, index: true },
    patientName: { type: String, required: true },
    doctorId: { type: String, required: true },
    doctorName: { type: String, required: true },
    ward: { type: String, required: true },
    bedNumber: { type: String, required: true },
    admissionDate: { type: String, required: true },
    dischargeDate: { type: String },
    provisionalDiagnosis: { type: String, required: true },
    finalDiagnosis: { type: String },
    vitalSignsHistory: [
      {
        recordedAt: { type: Date, default: Date.now },
        bp: { type: String },
        pulse: { type: Number },
        temp: { type: Number },
        spo2: { type: Number },
        recordedBy: { type: String },
      },
    ],
    doctorVisits: [
      {
        visitedAt: { type: Date, default: Date.now },
        doctorName: { type: String },
        notes: { type: String },
        instructions: { type: String },
      },
    ],
    treatments: [
      {
        administeredAt: { type: Date, default: Date.now },
        medication: { type: String },
        dosage: { type: String },
        nurseName: { type: String },
      },
    ],
    dailyBedChargesTotal: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ['admitted', 'discharged', 'transferred'],
      default: 'admitted',
    },
    dischargeSummary: {
      conditionOnDischarge: { type: String },
      advice: { type: String },
      prescribedMedicines: { type: String },
      followUpDate: { type: String },
    },
  },
  { timestamps: true }
);

export const IpdAdmission = (mongoose.models.IpdAdmission as mongoose.Model<IIpdAdmission>) || mongoose.model<IIpdAdmission>('IpdAdmission', IpdAdmissionSchema);
