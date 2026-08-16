import mongoose, { Schema, Document } from 'mongoose';

export interface IAccountTransaction extends Document {
  transactionId: string;
  type: 'income' | 'expense' | 'transfer';
  category: 'Patient Billing' | 'Pharmacy Sales' | 'Lab Tests' | 'Staff Payroll' | 'Medical Supplies Purchase' | 'Utilities & Facility' | 'Maintenance' | 'Equipment' | 'Other';
  amount: number;
  paymentMethod: 'cash' | 'bank' | 'card' | 'mfs';
  description: string;
  referenceId?: string; // invoiceId, payrollId, purchaseId
  bankAccount?: string;
  branch: string;
  date: string; // YYYY-MM-DD
  recordedBy: string;
  createdAt: Date;
  updatedAt: Date;
}

const AccountTransactionSchema = new Schema<IAccountTransaction>(
  {
    transactionId: { type: String, required: true, unique: true, index: true },
    type: { type: String, enum: ['income', 'expense', 'transfer'], required: true },
    category: {
      type: String,
      enum: [
        'Patient Billing',
        'Pharmacy Sales',
        'Lab Tests',
        'Staff Payroll',
        'Medical Supplies Purchase',
        'Utilities & Facility',
        'Maintenance',
        'Equipment',
        'Other',
      ],
      required: true,
    },
    amount: { type: Number, required: true },
    paymentMethod: { type: String, enum: ['cash', 'bank', 'card', 'mfs'], default: 'cash' },
    description: { type: String, required: true },
    referenceId: { type: String },
    bankAccount: { type: String },
    branch: { type: String, default: 'Main Campus Hospital' },
    date: { type: String, required: true, index: true },
    recordedBy: { type: String, required: true },
  },
  { timestamps: true }
);

export const AccountTransaction = (mongoose.models.AccountTransaction as mongoose.Model<IAccountTransaction>) || mongoose.model<IAccountTransaction>('AccountTransaction', AccountTransactionSchema);
