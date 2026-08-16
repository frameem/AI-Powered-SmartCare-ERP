import mongoose, { Schema, Document } from 'mongoose';

export interface IItAsset {
  assetId: string;
  name: string;
  category: 'laptop' | 'desktop' | 'server' | 'printer' | 'router' | 'switch' | 'ups' | 'medical-monitor' | 'software-license';
  brand: string;
  model: string;
  serialNumber: string;
  purchaseDate: string;
  warrantyExpiry: string;
  cost: number;
  assignedToEmployeeId?: string;
  assignedToName?: string;
  department: string;
  location: string;
  ipAddress?: string;
  macAddress?: string;
  status: 'active' | 'in-maintenance' | 'retired' | 'in-stock';
  notes?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

const ItAssetSchema = new Schema<IItAsset>(
  {
    assetId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    category: {
      type: String,
      enum: ['laptop', 'desktop', 'server', 'printer', 'router', 'switch', 'ups', 'medical-monitor', 'software-license'],
      default: 'desktop',
    },
    brand: { type: String, required: true },
    model: { type: String, required: true },
    serialNumber: { type: String, required: true, unique: true },
    purchaseDate: { type: String, required: true },
    warrantyExpiry: { type: String, required: true },
    cost: { type: Number, required: true, default: 0 },
    assignedToEmployeeId: { type: String },
    assignedToName: { type: String },
    department: { type: String, default: 'IT' },
    location: { type: String, default: 'Main Hospital Building' },
    ipAddress: { type: String },
    macAddress: { type: String },
    status: {
      type: String,
      enum: ['active', 'in-maintenance', 'retired', 'in-stock'],
      default: 'active',
    },
    notes: { type: String },
  },
  { timestamps: true }
);

export const ItAsset =
  (mongoose.models.ItAsset as mongoose.Model<IItAsset>) ||
  mongoose.model<IItAsset>('ItAsset', ItAssetSchema);
