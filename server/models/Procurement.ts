import mongoose, { Schema, Document } from 'mongoose';

export interface IProcurementItem {
  itemName: string;
  category: string;
  quantity: number;
  unit: string;
  estimatedCost: number;
}

export interface IProcurement extends Document {
  requestNumber: string;
  department: string;
  requesterName: string;
  items: IProcurementItem[];
  totalEstimatedCost: number;
  urgency: 'routine' | 'urgent' | 'emergency';
  justification: string;
  status: 'draft' | 'pending-approval' | 'approved' | 'rejected' | 'po-issued' | 'goods-received' | 'completed';
  approverComments?: string;
  approvedBy?: string;
  poNumber?: string;
  supplierName?: string;
  receivedDate?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ProcurementSchema = new Schema<IProcurement>(
  {
    requestNumber: { type: String, required: true, unique: true, index: true },
    department: { type: String, required: true },
    requesterName: { type: String, required: true },
    items: [
      {
        itemName: { type: String, required: true },
        category: { type: String, required: true },
        quantity: { type: Number, required: true },
        unit: { type: String, default: 'pcs' },
        estimatedCost: { type: Number, required: true },
      },
    ],
    totalEstimatedCost: { type: Number, required: true, default: 0 },
    urgency: {
      type: String,
      enum: ['routine', 'urgent', 'emergency'],
      default: 'routine',
    },
    justification: { type: String, required: true },
    status: {
      type: String,
      enum: ['draft', 'pending-approval', 'approved', 'rejected', 'po-issued', 'goods-received', 'completed'],
      default: 'pending-approval',
    },
    approverComments: { type: String },
    approvedBy: { type: String },
    poNumber: { type: String },
    supplierName: { type: String },
    receivedDate: { type: String },
  },
  { timestamps: true }
);

export const Procurement =
  (mongoose.models.Procurement as mongoose.Model<IProcurement>) ||
  mongoose.model<IProcurement>('Procurement', ProcurementSchema);
