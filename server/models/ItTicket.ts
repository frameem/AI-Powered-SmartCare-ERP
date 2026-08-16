import mongoose, { Schema, Document } from 'mongoose';

export interface IItTicket extends Document {
  ticketNumber: string;
  title: string;
  description: string;
  category: 'hardware' | 'software' | 'network' | 'his-erp' | 'printer' | 'access' | 'security' | 'other';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: 'open' | 'in-progress' | 'pending-parts' | 'resolved' | 'closed';
  requesterId: string;
  requesterName: string;
  requesterDepartment: string;
  assignedTechnician?: string;
  assetId?: string;
  resolutionNotes?: string;
  resolvedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const ItTicketSchema = new Schema<IItTicket>(
  {
    ticketNumber: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    category: {
      type: String,
      enum: ['hardware', 'software', 'network', 'his-erp', 'printer', 'access', 'security', 'other'],
      default: 'his-erp',
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'urgent'],
      default: 'medium',
    },
    status: {
      type: String,
      enum: ['open', 'in-progress', 'pending-parts', 'resolved', 'closed'],
      default: 'open',
    },
    requesterId: { type: String, required: true },
    requesterName: { type: String, required: true },
    requesterDepartment: { type: String, default: 'General' },
    assignedTechnician: { type: String, default: 'Unassigned' },
    assetId: { type: String },
    resolutionNotes: { type: String },
    resolvedAt: { type: Date },
  },
  { timestamps: true }
);

export const ItTicket =
  (mongoose.models.ItTicket as mongoose.Model<IItTicket>) ||
  mongoose.model<IItTicket>('ItTicket', ItTicketSchema);
