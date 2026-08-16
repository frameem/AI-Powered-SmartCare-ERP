import mongoose, { Schema, Document } from 'mongoose';

export interface IAuditLog extends Document {
  userId?: string;
  username: string;
  userRole?: string;
  action: string;
  module: string;
  recordId?: string;
  details: string;
  ip: string;
  timestamp: Date;
}

const AuditLogSchema = new Schema<IAuditLog>(
  {
    userId: { type: String },
    username: { type: String, required: true },
    userRole: { type: String },
    action: { type: String, required: true },
    module: { type: String, required: true },
    recordId: { type: String },
    details: { type: String, required: true },
    ip: { type: String, default: '127.0.0.1' },
    timestamp: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

AuditLogSchema.index({ module: 1, timestamp: -1 });

export const AuditLog = (mongoose.models.AuditLog as mongoose.Model<IAuditLog>) || mongoose.model<IAuditLog>('AuditLog', AuditLogSchema);

export interface INotification extends Document {
  recipientRole?: string; // 'all', 'Super Admin', 'Doctor', 'Nurse', 'Pharmacist', 'HR', etc.
  recipientUserId?: string;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'emergency' | 'success' | 'alert';
  link?: string;
  isRead: boolean;
  createdAt: Date;
}

const NotificationSchema = new Schema<INotification>(
  {
    recipientRole: { type: String, default: 'all' },
    recipientUserId: { type: String },
    title: { type: String, required: true },
    message: { type: String, required: true },
    type: {
      type: String,
      enum: ['info', 'warning', 'emergency', 'success', 'alert'],
      default: 'info',
    },
    link: { type: String },
    isRead: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export const Notification = (mongoose.models.Notification as mongoose.Model<INotification>) || mongoose.model<INotification>('Notification', NotificationSchema);
