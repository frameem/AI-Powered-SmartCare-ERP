import mongoose, { Schema, Document } from 'mongoose';

export interface IPatient extends Document {
  patientId: string;
  name: string;
  dateOfBirth: string;
  gender: 'male' | 'female' | 'other';
  bloodGroup: 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-';
  phone: string;
  email?: string;
  address: string;
  emergencyContact: {
    name: string;
    relationship: string;
    phone: string;
  };
  allergies: string[];
  medicalHistory: string[];
  insurance?: {
    provider: string;
    policyNumber: string;
    coverageAmount: number;
    validUntil: string;
  };
  status: 'active' | 'admitted' | 'discharged' | 'archived';
  createdAt: Date;
  updatedAt: Date;
}

const PatientSchema = new Schema<IPatient>(
  {
    patientId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    dateOfBirth: { type: String, required: true },
    gender: { type: String, enum: ['male', 'female', 'other'], required: true },
    bloodGroup: { type: String, enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'], required: true },
    phone: { type: String, required: true },
    email: { type: String },
    address: { type: String, required: true },
    emergencyContact: {
      name: { type: String, required: true },
      relationship: { type: String, required: true },
      phone: { type: String, required: true },
    },
    allergies: [{ type: String }],
    medicalHistory: [{ type: String }],
    insurance: {
      provider: { type: String },
      policyNumber: { type: String },
      coverageAmount: { type: Number, default: 0 },
      validUntil: { type: String },
    },
    status: {
      type: String,
      enum: ['active', 'admitted', 'discharged', 'archived'],
      default: 'active',
    },
  },
  { timestamps: true }
);

export const Patient = (mongoose.models.Patient as mongoose.Model<IPatient>) || mongoose.model<IPatient>('Patient', PatientSchema);
