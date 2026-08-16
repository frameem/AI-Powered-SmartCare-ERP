import mongoose, { Schema, Document } from 'mongoose';

export interface IDoctor extends Document {
  doctorId: string;
  name: string;
  department: string;
  specialization: string;
  qualification: string;
  experienceYears: number;
  consultationFee: number;
  roomNumber: string;
  phone: string;
  email: string;
  schedule: Array<{
    day: string; // e.g. "Monday", "Tuesday"
    startTime: string; // e.g. "09:00"
    endTime: string; // e.g. "13:00"
    maxPatients: number;
  }>;
  availabilityStatus: 'available' | 'in-consultation' | 'on-leave' | 'emergency';
  createdAt: Date;
  updatedAt: Date;
}

const DoctorSchema = new Schema<IDoctor>(
  {
    doctorId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    department: { type: String, required: true },
    specialization: { type: String, required: true },
    qualification: { type: String, required: true },
    experienceYears: { type: Number, default: 0 },
    consultationFee: { type: Number, required: true, default: 500 },
    roomNumber: { type: String, required: true },
    phone: { type: String, required: true },
    email: { type: String, required: true },
    schedule: [
      {
        day: { type: String, required: true },
        startTime: { type: String, required: true },
        endTime: { type: String, required: true },
        maxPatients: { type: Number, default: 20 },
      },
    ],
    availabilityStatus: {
      type: String,
      enum: ['available', 'in-consultation', 'on-leave', 'emergency'],
      default: 'available',
    },
  },
  { timestamps: true }
);

export const Doctor = (mongoose.models.Doctor as mongoose.Model<IDoctor>) || mongoose.model<IDoctor>('Doctor', DoctorSchema);
