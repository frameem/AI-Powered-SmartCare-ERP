import mongoose, { Schema, Document } from 'mongoose';

export interface IAttendance extends Document {
  employeeId: string;
  date: string; // YYYY-MM-DD
  checkIn: string; // HH:mm
  checkOut?: string; // HH:mm
  status: 'present' | 'absent' | 'late' | 'half-day' | 'on-leave';
  lateMinutes: number;
  workingHours: number;
  overtimeHours: number;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const AttendanceSchema = new Schema<IAttendance>(
  {
    employeeId: { type: String, required: true, index: true },
    date: { type: String, required: true, index: true },
    checkIn: { type: String, required: true },
    checkOut: { type: String },
    status: {
      type: String,
      enum: ['present', 'absent', 'late', 'half-day', 'on-leave'],
      default: 'present',
    },
    lateMinutes: { type: Number, default: 0 },
    workingHours: { type: Number, default: 0 },
    overtimeHours: { type: Number, default: 0 },
    notes: { type: String },
  },
  { timestamps: true }
);

AttendanceSchema.index({ employeeId: 1, date: 1 }, { unique: true });

export const Attendance = (mongoose.models.Attendance as mongoose.Model<IAttendance>) || mongoose.model<IAttendance>('Attendance', AttendanceSchema);
