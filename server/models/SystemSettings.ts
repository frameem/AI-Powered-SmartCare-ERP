import mongoose, { Schema, Document } from 'mongoose';

export interface ISystemSettings extends Document {
  forceDefaultPasswordChange: boolean;
  maxFailedLoginAttempts: number;
  lockoutDurationMinutes: number;
  sessionTimeoutMinutes: number;
  hospitalName: string;
  hospitalLogo: string;
  hospitalAddress: string;
  hospitalPhone: string;
  hospitalEmail: string;
  currency: string;
  taxRate: number;
  allowTemporaryAccess: boolean;
  allowAccessRequests: boolean;
}

const SystemSettingsSchema = new Schema<ISystemSettings>(
  {
    forceDefaultPasswordChange: { type: Boolean, default: true },
    maxFailedLoginAttempts: { type: Number, default: 5 },
    lockoutDurationMinutes: { type: Number, default: 15 },
    sessionTimeoutMinutes: { type: Number, default: 60 },
    hospitalName: { type: String, default: 'Smart Care Memorial Hospital & Research Institute' },
    hospitalLogo: { type: String, default: '🏥' },
    hospitalAddress: { type: String, default: '742 Healthcare Boulevard, Medical District, NY 10016' },
    hospitalPhone: { type: String, default: '+1 (800) 555-CARE' },
    hospitalEmail: { type: String, default: 'contact@smartcare.hospital' },
    currency: { type: String, default: 'USD ($)' },
    taxRate: { type: Number, default: 5 },
    allowTemporaryAccess: { type: Boolean, default: true },
    allowAccessRequests: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const SystemSettings =
  (mongoose.models.SystemSettings as mongoose.Model<ISystemSettings>) ||
  mongoose.model<ISystemSettings>('SystemSettings', SystemSettingsSchema);
