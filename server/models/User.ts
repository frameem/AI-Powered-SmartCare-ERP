import mongoose, { Schema, Document } from 'mongoose';

export interface ITemporaryAccess {
  module: string;
  permissions: string[];
  validFrom: Date;
  validTo: Date;
  active: boolean;
  note?: string;
}

export interface IModulePermissions {
  view?: boolean;
  create?: boolean;
  edit?: boolean;
  delete?: boolean;
  approve?: boolean;
  reject?: boolean;
  print?: boolean;
  download?: boolean;
  export?: boolean;
  import?: boolean;
  manage?: boolean;
  configure?: boolean;
}

export interface IUser extends Document {
  name: string;
  email: string;
  username: string;
  passwordHash: string;
  role: string;
  department: string;
  designation: string;
  employeeId: string;
  branch: string;
  status: 'active' | 'inactive' | 'locked';
  accessLevel: 'own' | 'department' | 'branch' | 'all';
  permissions: string[];
  modulePermissions: Record<string, IModulePermissions>;
  temporaryAccess: ITemporaryAccess[];
  mustChangePassword: boolean;
  isDefaultPassword: boolean;
  failedLoginAttempts: number;
  lockUntil?: Date;
  lastLogin?: Date;
  lastLoginIp?: string;
  phone?: string;
  avatar?: string;
  createdAt: Date;
  updatedAt: Date;
}

const TemporaryAccessSchema = new Schema<ITemporaryAccess>({
  module: { type: String, required: true },
  permissions: [{ type: String }],
  validFrom: { type: Date, required: true },
  validTo: { type: Date, required: true },
  active: { type: Boolean, default: true },
  note: { type: String },
});

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, index: true },
    username: { type: String, required: true, unique: true, index: true },
    passwordHash: { type: String, required: true },
    role: { type: String, required: true, default: 'Employee' },
    department: { type: String, default: 'General' },
    designation: { type: String, default: 'Healthcare Staff' },
    employeeId: { type: String, default: 'EMP-001' },
    branch: { type: String, default: 'Main Medical Campus' },
    status: {
      type: String,
      enum: ['active', 'inactive', 'locked'],
      default: 'active',
      index: true,
    },
    accessLevel: {
      type: String,
      enum: ['own', 'department', 'branch', 'all'],
      default: 'all',
    },
    permissions: [{ type: String }],
    modulePermissions: {
      type: Map,
      of: Schema.Types.Mixed,
      default: {},
    },
    temporaryAccess: [TemporaryAccessSchema],
    mustChangePassword: { type: Boolean, default: false },
    isDefaultPassword: { type: Boolean, default: true },
    failedLoginAttempts: { type: Number, default: 0 },
    lockUntil: { type: Date },
    lastLogin: { type: Date },
    lastLoginIp: { type: String },
    phone: { type: String, default: '+1 (555) 019-2834' },
    avatar: { type: String },
  },
  { timestamps: true }
);

export const User = (mongoose.models.User as mongoose.Model<IUser>) || mongoose.model<IUser>('User', UserSchema);
