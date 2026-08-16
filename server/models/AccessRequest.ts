import mongoose, { Schema, Document } from 'mongoose';

export interface IAccessRequest extends Document {
  userId: string;
  userName: string;
  userRole: string;
  department: string;
  module: string;
  requestedPermissions: string[];
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  reviewedBy?: string;
  reviewedAt?: Date;
  adminNote?: string;
  createdAt: Date;
  updatedAt: Date;
}

const AccessRequestSchema = new Schema<IAccessRequest>(
  {
    userId: { type: String, required: true },
    userName: { type: String, required: true },
    userRole: { type: String, required: true },
    department: { type: String, default: 'General' },
    module: { type: String, required: true },
    requestedPermissions: [{ type: String }],
    reason: { type: String, required: true },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
      index: true,
    },
    reviewedBy: { type: String },
    reviewedAt: { type: Date },
    adminNote: { type: String },
  },
  { timestamps: true }
);

export const AccessRequest =
  (mongoose.models.AccessRequest as mongoose.Model<IAccessRequest>) ||
  mongoose.model<IAccessRequest>('AccessRequest', AccessRequestSchema);
