import mongoose, { Schema, Document } from 'mongoose';

export interface IEmployee extends Document {
  employeeId: string;
  name: string;
  photo?: string;
  phone: string;
  email: string;
  NID: string;
  dateOfBirth: string;
  address: string;
  department: string;
  designation: string;
  joiningDate: string;
  employmentType: 'full-time' | 'part-time' | 'contract' | 'intern';
  basicSalary: number;
  bankAccount: {
    bankName: string;
    accountNumber: string;
    branchName: string;
    routingNumber?: string;
  };
  emergencyContact: {
    name: string;
    relation: string;
    phone: string;
  };
  status: 'active' | 'on-leave' | 'resigned' | 'terminated';
  leaveBalance: {
    casual: number;
    sick: number;
    annual: number;
  };
  documents: Array<{
    title: string;
    fileUrl: string;
    uploadedAt: Date;
  }>;
  createdAt: Date;
  updatedAt: Date;
}

const EmployeeSchema = new Schema<IEmployee>(
  {
    employeeId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    photo: { type: String },
    phone: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    NID: { type: String, required: true },
    dateOfBirth: { type: String, required: true },
    address: { type: String, required: true },
    department: { type: String, required: true },
    designation: { type: String, required: true },
    joiningDate: { type: String, required: true },
    employmentType: {
      type: String,
      enum: ['full-time', 'part-time', 'contract', 'intern'],
      default: 'full-time',
    },
    basicSalary: { type: Number, required: true, default: 0 },
    bankAccount: {
      bankName: { type: String, required: true },
      accountNumber: { type: String, required: true },
      branchName: { type: String, required: true },
      routingNumber: { type: String },
    },
    emergencyContact: {
      name: { type: String, required: true },
      relation: { type: String, required: true },
      phone: { type: String, required: true },
    },
    status: {
      type: String,
      enum: ['active', 'on-leave', 'resigned', 'terminated'],
      default: 'active',
    },
    leaveBalance: {
      casual: { type: Number, default: 12 },
      sick: { type: Number, default: 14 },
      annual: { type: Number, default: 18 },
    },
    documents: [
      {
        title: { type: String },
        fileUrl: { type: String },
        uploadedAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

export const Employee = (mongoose.models.Employee as mongoose.Model<IEmployee>) || mongoose.model<IEmployee>('Employee', EmployeeSchema);
