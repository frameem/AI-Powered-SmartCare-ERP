import mongoose, { Schema, Document } from 'mongoose';

export interface IPayroll extends Document {
  payrollId: string;
  employeeId: string;
  employeeName: string;
  department: string;
  designation: string;
  month: string; // "2026-08"
  year: number;
  // Basic & Allowances
  basicSalary: number;
  allowances: {
    houseRent: number;
    medical: number;
    transport: number;
    food: number;
    other: number;
  };
  overtime: {
    hours: number;
    ratePerHour: number;
    amount: number;
  };
  bonus: number;
  grossSalary: number;
  // Deductions
  deductions: {
    tax: number;
    providentFund: number;
    loanDeduction: number;
    advanceDeduction: number;
    lateDeduction: number;
    absenceDeduction: number;
    other: number;
  };
  totalDeductions: number;
  netSalary: number;
  paymentStatus: 'pending' | 'approved' | 'paid';
  paymentMethod?: string;
  paidAt?: Date;
  generatedBy: string;
  createdAt: Date;
  updatedAt: Date;
}

const PayrollSchema = new Schema<IPayroll>(
  {
    payrollId: { type: String, required: true, unique: true, index: true },
    employeeId: { type: String, required: true, index: true },
    employeeName: { type: String, required: true },
    department: { type: String, required: true },
    designation: { type: String, required: true },
    month: { type: String, required: true, index: true },
    year: { type: Number, required: true },
    basicSalary: { type: Number, required: true },
    allowances: {
      houseRent: { type: Number, default: 0 },
      medical: { type: Number, default: 0 },
      transport: { type: Number, default: 0 },
      food: { type: Number, default: 0 },
      other: { type: Number, default: 0 },
    },
    overtime: {
      hours: { type: Number, default: 0 },
      ratePerHour: { type: Number, default: 0 },
      amount: { type: Number, default: 0 },
    },
    bonus: { type: Number, default: 0 },
    grossSalary: { type: Number, required: true },
    deductions: {
      tax: { type: Number, default: 0 },
      providentFund: { type: Number, default: 0 },
      loanDeduction: { type: Number, default: 0 },
      advanceDeduction: { type: Number, default: 0 },
      lateDeduction: { type: Number, default: 0 },
      absenceDeduction: { type: Number, default: 0 },
      other: { type: Number, default: 0 },
    },
    totalDeductions: { type: Number, required: true },
    netSalary: { type: Number, required: true },
    paymentStatus: {
      type: String,
      enum: ['pending', 'approved', 'paid'],
      default: 'pending',
    },
    paymentMethod: { type: String },
    paidAt: { type: Date },
    generatedBy: { type: String, default: 'System Admin' },
  },
  { timestamps: true }
);

PayrollSchema.index({ employeeId: 1, month: 1 }, { unique: true });

export const Payroll = (mongoose.models.Payroll as mongoose.Model<IPayroll>) || mongoose.model<IPayroll>('Payroll', PayrollSchema);

// Loans
export interface IEmployeeLoan extends Document {
  loanId: string;
  employeeId: string;
  amount: number;
  monthlyDeduction: number;
  paidAmount: number;
  remainingAmount: number;
  purpose: string;
  status: 'pending' | 'approved' | 'active' | 'completed' | 'rejected';
  appliedDate: Date;
  approvedDate?: Date;
}

const EmployeeLoanSchema = new Schema<IEmployeeLoan>(
  {
    loanId: { type: String, required: true, unique: true },
    employeeId: { type: String, required: true, index: true },
    amount: { type: Number, required: true },
    monthlyDeduction: { type: Number, required: true },
    paidAmount: { type: Number, default: 0 },
    remainingAmount: { type: Number, required: true },
    purpose: { type: String, required: true },
    status: {
      type: String,
      enum: ['pending', 'approved', 'active', 'completed', 'rejected'],
      default: 'pending',
    },
    appliedDate: { type: Date, default: Date.now },
    approvedDate: { type: Date },
  },
  { timestamps: true }
);

export const EmployeeLoan = (mongoose.models.EmployeeLoan as mongoose.Model<IEmployeeLoan>) || mongoose.model<IEmployeeLoan>('EmployeeLoan', EmployeeLoanSchema);

// Salary Advance
export interface ISalaryAdvance extends Document {
  advanceId: string;
  employeeId: string;
  amount: number;
  targetMonth: string; // "2026-08"
  reason: string;
  status: 'pending' | 'approved' | 'deducted' | 'rejected';
  requestedDate: Date;
  approvedDate?: Date;
}

const SalaryAdvanceSchema = new Schema<ISalaryAdvance>(
  {
    advanceId: { type: String, required: true, unique: true },
    employeeId: { type: String, required: true, index: true },
    amount: { type: Number, required: true },
    targetMonth: { type: String, required: true },
    reason: { type: String, required: true },
    status: {
      type: String,
      enum: ['pending', 'approved', 'deducted', 'rejected'],
      default: 'pending',
    },
    requestedDate: { type: Date, default: Date.now },
    approvedDate: { type: Date },
  },
  { timestamps: true }
);

export const SalaryAdvance = (mongoose.models.SalaryAdvance as mongoose.Model<ISalaryAdvance>) || mongoose.model<ISalaryAdvance>('SalaryAdvance', SalaryAdvanceSchema);
