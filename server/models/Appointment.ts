import mongoose, { Schema, Document } from 'mongoose';

export interface IAppointment extends Document {
  appointmentId: string;
  patientId: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  department: string;
  appointmentDate: string; // YYYY-MM-DD
  timeSlot: string; // HH:mm
  tokenNumber: number;
  type: 'general' | 'follow-up' | 'emergency' | 'consultation';
  status: 'booked' | 'confirmed' | 'in-consultation' | 'completed' | 'cancelled';
  symptoms: string;
  fee: number;
  paymentStatus: 'unpaid' | 'paid';
  createdAt: Date;
  updatedAt: Date;
}

const AppointmentSchema = new Schema<IAppointment>(
  {
    appointmentId: { type: String, required: true, unique: true, index: true },
    patientId: { type: String, required: true, index: true },
    patientName: { type: String, required: true },
    doctorId: { type: String, required: true, index: true },
    doctorName: { type: String, required: true },
    department: { type: String, required: true },
    appointmentDate: { type: String, required: true, index: true },
    timeSlot: { type: String, required: true },
    tokenNumber: { type: Number, required: true },
    type: {
      type: String,
      enum: ['general', 'follow-up', 'emergency', 'consultation'],
      default: 'consultation',
    },
    status: {
      type: String,
      enum: ['booked', 'confirmed', 'in-consultation', 'completed', 'cancelled'],
      default: 'booked',
    },
    symptoms: { type: String, default: '' },
    fee: { type: Number, default: 500 },
    paymentStatus: {
      type: String,
      enum: ['unpaid', 'paid'],
      default: 'unpaid',
    },
  },
  { timestamps: true }
);

// Prevent duplicate bookings for same doctor, date and timeSlot
AppointmentSchema.index({ doctorId: 1, appointmentDate: 1, timeSlot: 1 }, { unique: true });

export const Appointment = (mongoose.models.Appointment as mongoose.Model<IAppointment>) || mongoose.model<IAppointment>('Appointment', AppointmentSchema);
