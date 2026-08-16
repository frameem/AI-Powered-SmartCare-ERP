import mongoose, { Schema, Document } from 'mongoose';

export interface IOpdVisit extends Document {
  opdId: string;
  patientId: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  appointmentId?: string;
  visitDate: string;
  symptoms: string[];
  vitalSigns: {
    bloodPressure: string; // e.g. "120/80"
    pulseRate: number; // e.g. 72
    temperature: number; // e.g. 98.6
    spO2: number; // e.g. 98
    respiratoryRate: number; // e.g. 18
    weightKg: number; // e.g. 70
    heightCm: number; // e.g. 175
    bmi?: number;
  };
  diagnosis: string;
  clinicalNotes: string;
  prescription: Array<{
    medicineName: string;
    dosage: string; // e.g. "1-0-1"
    duration: string; // e.g. "5 days"
    instruction: string; // e.g. "After meals"
  }>;
  labTestsAdvised: string[];
  followUpDate?: string;
  status: 'draft' | 'completed';
  createdAt: Date;
  updatedAt: Date;
}

const OpdVisitSchema = new Schema<IOpdVisit>(
  {
    opdId: { type: String, required: true, unique: true, index: true },
    patientId: { type: String, required: true, index: true },
    patientName: { type: String, required: true },
    doctorId: { type: String, required: true, index: true },
    doctorName: { type: String, required: true },
    appointmentId: { type: String },
    visitDate: { type: String, required: true },
    symptoms: [{ type: String }],
    vitalSigns: {
      bloodPressure: { type: String, default: '120/80' },
      pulseRate: { type: Number, default: 75 },
      temperature: { type: Number, default: 98.6 },
      spO2: { type: Number, default: 98 },
      respiratoryRate: { type: Number, default: 18 },
      weightKg: { type: Number, default: 65 },
      heightCm: { type: Number, default: 170 },
      bmi: { type: Number },
    },
    diagnosis: { type: String, required: true },
    clinicalNotes: { type: String, default: '' },
    prescription: [
      {
        medicineName: { type: String, required: true },
        dosage: { type: String, required: true },
        duration: { type: String, required: true },
        instruction: { type: String, default: 'After meal' },
      },
    ],
    labTestsAdvised: [{ type: String }],
    followUpDate: { type: String },
    status: { type: String, enum: ['draft', 'completed'], default: 'completed' },
  },
  { timestamps: true }
);

export const OpdVisit = (mongoose.models.OpdVisit as mongoose.Model<IOpdVisit>) || mongoose.model<IOpdVisit>('OpdVisit', OpdVisitSchema);
