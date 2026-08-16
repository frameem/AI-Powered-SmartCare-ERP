import mongoose, { Schema, Document } from 'mongoose';

export interface IInventoryItem extends Document {
  itemId: string;
  name: string;
  category: 'Medical Equipment' | 'Surgical Consumable' | 'PPE & Hygiene' | 'Linens' | 'Diagnostic Reagents' | 'General Supplies';
  quantity: number;
  unit: string; // 'pcs', 'boxes', 'liters', 'packs'
  minQuantity: number;
  unitCost: number;
  supplier: string;
  location: string;
  lastRestocked: Date;
  createdAt: Date;
  updatedAt: Date;
}

const InventoryItemSchema = new Schema<IInventoryItem>(
  {
    itemId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    category: {
      type: String,
      enum: ['Medical Equipment', 'Surgical Consumable', 'PPE & Hygiene', 'Linens', 'Diagnostic Reagents', 'General Supplies'],
      required: true,
    },
    quantity: { type: Number, required: true, default: 0 },
    unit: { type: String, required: true, default: 'pcs' },
    minQuantity: { type: Number, default: 10 },
    unitCost: { type: Number, default: 0 },
    supplier: { type: String, default: 'National Medical Supply' },
    location: { type: String, default: 'Central Store - Zone B' },
    lastRestocked: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export const InventoryItem = (mongoose.models.InventoryItem as mongoose.Model<IInventoryItem>) || mongoose.model<IInventoryItem>('InventoryItem', InventoryItemSchema);

export interface IInventoryTransaction extends Document {
  transactionId: string;
  itemId: string;
  itemName: string;
  type: 'purchase' | 'stock-in' | 'stock-out' | 'transfer' | 'damage' | 'adjustment';
  quantity: number;
  previousQuantity: number;
  newQuantity: number;
  reason: string;
  performedBy: string;
  referenceNo?: string;
  createdAt: Date;
}

const InventoryTransactionSchema = new Schema<IInventoryTransaction>(
  {
    transactionId: { type: String, required: true, unique: true, index: true },
    itemId: { type: String, required: true, index: true },
    itemName: { type: String, required: true },
    type: {
      type: String,
      enum: ['purchase', 'stock-in', 'stock-out', 'transfer', 'damage', 'adjustment'],
      required: true,
    },
    quantity: { type: Number, required: true },
    previousQuantity: { type: Number, required: true },
    newQuantity: { type: Number, required: true },
    reason: { type: String, required: true },
    performedBy: { type: String, required: true },
    referenceNo: { type: String },
  },
  { timestamps: true }
);

export const InventoryTransaction = (mongoose.models.InventoryTransaction as mongoose.Model<IInventoryTransaction>) || mongoose.model<IInventoryTransaction>('InventoryTransaction', InventoryTransactionSchema);
