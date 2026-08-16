import mongoose, { Schema, Document } from 'mongoose';

export interface ILabTest extends Document {
  testCode: string;
  name: string;
  category: string; // 'Hematology', 'Biochemistry', 'Microbiology', 'Serology', 'Radiology/X-Ray'
  price: number;
  normalRange: string;
  unit: string;
  sampleType: string;
}

const LabTestSchema = new Schema<ILabTest>({
  testCode: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  category: { type: String, required: true },
  price: { type: Number, required: true },
  normalRange: { type: String, required: true },
  unit: { type: String, required: true },
  sampleType: { type: String, default: 'Blood' },
});

export const LabTest = (mongoose.models.LabTest as mongoose.Model<ILabTest>) || mongoose.model<ILabTest>('LabTest', LabTestSchema);

export interface ILabReport extends Document {
  reportId: string;
  patientId: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  testCode: string;
  testName: string;
  category: string;
  resultValue: string;
  normalRange: string;
  unit: string;
  isAbnormal: boolean;
  status: 'ordered' | 'sample-collected' | 'processing' | 'completed' | 'verified';
  sampleCollectedAt?: Date;
  completedAt?: Date;
  doctorNotes?: string;
  aiAnalysis?: {
    summary: string;
    riskIndicators: string[];
    recommendations: string[];
    evaluatedAt: Date;
  };
  verifiedBy?: string;
  createdAt: Date;
  updatedAt: Date;
}

const LabReportSchema = new Schema<ILabReport>(
  {
    reportId: { type: String, required: true, unique: true, index: true },
    patientId: { type: String, required: true, index: true },
    patientName: { type: String, required: true },
    doctorId: { type: String, required: true },
    doctorName: { type: String, required: true },
    testCode: { type: String, required: true },
    testName: { type: String, required: true },
    category: { type: String, required: true },
    resultValue: { type: String, default: '' },
    normalRange: { type: String, required: true },
    unit: { type: String, required: true },
    isAbnormal: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ['ordered', 'sample-collected', 'processing', 'completed', 'verified'],
      default: 'ordered',
    },
    sampleCollectedAt: { type: Date },
    completedAt: { type: Date },
    doctorNotes: { type: String },
    aiAnalysis: {
      summary: { type: String },
      riskIndicators: [{ type: String }],
      recommendations: [{ type: String }],
      evaluatedAt: { type: Date },
    },
    verifiedBy: { type: String },
  },
  { timestamps: true }
);

export const LabReport = (mongoose.models.LabReport as mongoose.Model<ILabReport>) || mongoose.model<ILabReport>('LabReport', LabReportSchema);
