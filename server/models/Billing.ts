import mongoose, { Schema, Document } from 'mongoose';

export interface IInvoice extends Document {
  invoiceNumber: string;
  patientId: string;
  patientName: string;
  module: 'OPD' | 'IPD' | 'Emergency' | 'Laboratory' | 'Pharmacy' | 'General';
  referenceId?: string; // opdId, admissionId, saleId, etc.
  items: Array<{
    description: string;
    category: string;
    quantity: number;
    unitPrice: number;
    total: number;
  }>;
  subtotal: number;
  discount: number;
  tax: number;
  totalAmount: number;
  paidAmount: number;
  dueAmount: number;
  status: 'UNPAID' | 'PARTIAL' | 'PAID' | 'CANCELLED';
  paymentHistory: Array<{
    amount: number;
    paymentMethod: 'cash' | 'card' | 'mfs' | 'bank-transfer' | 'insurance';
    transactionRef?: string;
    paidAt: Date;
    receivedBy: string;
  }>;
  insuranceClaim?: {
    claimed: boolean;
    policyNumber: string;
    provider: string;
    approvedAmount: number;
    claimStatus: 'pending' | 'approved' | 'rejected';
  };
  dueDate: string;
  createdAt: Date;
  updatedAt: Date;
}

const InvoiceSchema = new Schema<IInvoice>(
  {
    invoiceNumber: { type: String, required: true, unique: true, index: true },
    patientId: { type: String, required: true, index: true },
    patientName: { type: String, required: true },
    module: {
      type: String,
      enum: ['OPD', 'IPD', 'Emergency', 'Laboratory', 'Pharmacy', 'General'],
      default: 'General',
    },
    referenceId: { type: String },
    items: [
      {
        description: { type: String, required: true },
        category: { type: String, required: true },
        quantity: { type: Number, required: true },
        unitPrice: { type: Number, required: true },
        total: { type: Number, required: true },
      },
    ],
    subtotal: { type: Number, required: true },
    discount: { type: Number, default: 0 },
    tax: { type: Number, default: 0 },
    totalAmount: { type: Number, required: true },
    paidAmount: { type: Number, default: 0 },
    dueAmount: { type: Number, required: true },
    status: {
      type: String,
      enum: ['UNPAID', 'PARTIAL', 'PAID', 'CANCELLED'],
      default: 'UNPAID',
    },
    paymentHistory: [
      {
        amount: { type: Number, required: true },
        paymentMethod: {
          type: String,
          enum: ['cash', 'card', 'mfs', 'bank-transfer', 'insurance'],
          default: 'cash',
        },
        transactionRef: { type: String },
        paidAt: { type: Date, default: Date.now },
        receivedBy: { type: String, default: 'Billing Counter' },
      },
    ],
    insuranceClaim: {
      claimed: { type: Boolean, default: false },
      policyNumber: { type: String },
      provider: { type: String },
      approvedAmount: { type: Number, default: 0 },
      claimStatus: {
        type: String,
        enum: ['pending', 'approved', 'rejected'],
        default: 'pending',
      },
    },
    dueDate: { type: String },
  },
  { timestamps: true }
);

export const Invoice = (mongoose.models.Invoice as mongoose.Model<IInvoice>) || mongoose.model<IInvoice>('Invoice', InvoiceSchema);
