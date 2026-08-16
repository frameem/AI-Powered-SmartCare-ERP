import mongoose, { Schema, Document } from 'mongoose';

export interface IMedicine extends Document {
  medicineId: string;
  name: string;
  genericName: string;
  category: string; // 'Antibiotic', 'Analgesic', 'Antihypertensive', 'Antidiabetic', 'IV Fluid', etc.
  manufacturer: string;
  batchNumber: string;
  expiryDate: string; // YYYY-MM-DD
  unitPrice: number;
  costPrice: number;
  stockQuantity: number;
  minStockLevel: number;
  rackLocation: string;
  createdAt: Date;
  updatedAt: Date;
}

const MedicineSchema = new Schema<IMedicine>(
  {
    medicineId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    genericName: { type: String, required: true },
    category: { type: String, required: true },
    manufacturer: { type: String, required: true },
    batchNumber: { type: String, required: true },
    expiryDate: { type: String, required: true },
    unitPrice: { type: Number, required: true },
    costPrice: { type: Number, required: true },
    stockQuantity: { type: Number, required: true, default: 0 },
    minStockLevel: { type: Number, default: 20 },
    rackLocation: { type: String, default: 'Rack A1' },
  },
  { timestamps: true }
);

export const Medicine = (mongoose.models.Medicine as mongoose.Model<IMedicine>) || mongoose.model<IMedicine>('Medicine', MedicineSchema);

export interface IPharmacySale extends Document {
  saleId: string;
  patientId?: string;
  customerName: string;
  customerPhone?: string;
  items: Array<{
    medicineId: string;
    medicineName: string;
    unitPrice: number;
    quantity: number;
    total: number;
  }>;
  subtotal: number;
  discount: number;
  tax: number;
  totalAmount: number;
  paymentMethod: 'cash' | 'card' | 'mfs' | 'insurance';
  paymentStatus: 'paid' | 'unpaid' | 'partial';
  soldBy: string;
  createdAt: Date;
  updatedAt: Date;
}

const PharmacySaleSchema = new Schema<IPharmacySale>(
  {
    saleId: { type: String, required: true, unique: true, index: true },
    patientId: { type: String },
    customerName: { type: String, required: true },
    customerPhone: { type: String },
    items: [
      {
        medicineId: { type: String, required: true },
        medicineName: { type: String, required: true },
        unitPrice: { type: Number, required: true },
        quantity: { type: Number, required: true },
        total: { type: Number, required: true },
      },
    ],
    subtotal: { type: Number, required: true },
    discount: { type: Number, default: 0 },
    tax: { type: Number, default: 0 },
    totalAmount: { type: Number, required: true },
    paymentMethod: {
      type: String,
      enum: ['cash', 'card', 'mfs', 'insurance'],
      default: 'cash',
    },
    paymentStatus: {
      type: String,
      enum: ['paid', 'unpaid', 'partial'],
      default: 'paid',
    },
    soldBy: { type: String, default: 'Pharmacist' },
  },
  { timestamps: true }
);

export const PharmacySale = (mongoose.models.PharmacySale as mongoose.Model<IPharmacySale>) || mongoose.model<IPharmacySale>('PharmacySale', PharmacySaleSchema);
