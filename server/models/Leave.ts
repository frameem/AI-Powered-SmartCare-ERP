import mongoose, { Schema, Document } from 'mongoose';

export interface ILeave extends Document {
  leaveId: string;
  employeeId: string;
  leaveType: 'casual' | 'sick' | 'annual' | 'maternity' | 'special';
  startDate: string;
  endDate: string;
  days: number;
  reason: string;
  status: 'pending' | 'approved' | 'rejected' | 'cancelled';
  appliedAt: Date;
  reviewedBy?: string;
  reviewedAt?: Date;
  remarks?: string;
}

const LeaveSchema = new Schema<ILeave>(
  {
    leaveId: { type: String, required: true, unique: true, index: true },
    employeeId: { type: String, required: true, index: true },
    leaveType: {
      type: String,
      enum: ['casual', 'sick', 'annual', 'maternity', 'special'],
      required: true,
    },
    startDate: { type: String, required: true },
    endDate: { type: String, required: true },
    days: { type: Number, required: true },
    reason: { type: String, required: true },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'cancelled'],
      default: 'pending',
    },
    appliedAt: { type: Date, default: Date.now },
    reviewedBy: { type: String },
    reviewedAt: { type: Date },
    remarks: { type: String },
  },
  { timestamps: true }
);

export const Leave = (mongoose.models.Leave as mongoose.Model<ILeave>) || mongoose.model<ILeave>('Leave', LeaveSchema);
