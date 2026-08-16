export interface ModulePermissionActions {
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

export interface TemporaryAccess {
  module: string;
  permissions: string[];
  validFrom: string;
  validTo: string;
  active: boolean;
  note?: string;
}

export interface User {
  id: string;
  _id?: string;
  name: string;
  email: string;
  username: string;
  role: string;
  department: string;
  designation?: string;
  employeeId?: string;
  branch?: string;
  status: 'active' | 'inactive' | 'locked';
  accessLevel?: 'own' | 'department' | 'branch' | 'all';
  permissions: string[];
  modulePermissions?: Record<string, ModulePermissionActions>;
  temporaryAccess?: TemporaryAccess[];
  mustChangePassword?: boolean;
  isDefaultPassword?: boolean;
  lastLogin?: string;
  phone?: string;
  avatar?: string;
}

export interface AccessRequest {
  _id?: string;
  id?: string;
  userId: string;
  userName: string;
  userRole: string;
  department: string;
  module: string;
  requestedPermissions: string[];
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  reviewedBy?: string;
  reviewedAt?: string;
  adminNote?: string;
  createdAt?: string;
}

export interface SystemSettings {
  _id?: string;
  forceDefaultPasswordChange: boolean;
  maxFailedLoginAttempts: number;
  lockoutDurationMinutes: number;
  sessionTimeoutMinutes: number;
  hospitalName: string;
  hospitalLogo: string;
  hospitalAddress: string;
  hospitalPhone: string;
  hospitalEmail: string;
  currency: string;
  taxRate: number;
  allowTemporaryAccess: boolean;
  allowAccessRequests: boolean;
}

export interface AuditLogEntry {
  _id?: string;
  userId?: string;
  username: string;
  userRole?: string;
  action: string;
  module: string;
  recordId?: string;
  details: string;
  ip: string;
  timestamp: string;
}

export interface Patient {
  _id?: string;
  patientId: string;
  name: string;
  dateOfBirth: string;
  gender: 'male' | 'female' | 'other';
  bloodGroup: 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-';
  phone: string;
  email?: string;
  address: string;
  emergencyContact: {
    name: string;
    relationship: string;
    phone: string;
  };
  allergies?: string[];
  medicalHistory?: string[];
  insurance?: {
    provider?: string;
    policyNumber?: string;
    coverageAmount?: number;
    validUntil?: string;
  };
  status: 'active' | 'admitted' | 'discharged' | 'archived';
  createdAt?: string;
  updatedAt?: string;
}

export interface Doctor {
  _id?: string;
  doctorId: string;
  name: string;
  department: string;
  specialization: string;
  qualification: string;
  experienceYears: number;
  consultationFee: number;
  roomNumber: string;
  phone: string;
  email: string;
  schedule: Array<{
    day: string;
    startTime: string;
    endTime: string;
    maxPatients: number;
  }>;
  availabilityStatus: 'available' | 'in-consultation' | 'on-leave' | 'emergency';
}

export interface Appointment {
  _id?: string;
  appointmentId: string;
  patientId: string;
  patientName: string;
  patientPhone: string;
  doctorId: string;
  doctorName: string;
  department: string;
  appointmentDate: string;
  timeSlot: string;
  tokenNumber: number;
  type: 'general' | 'follow-up' | 'emergency' | 'consultation';
  status: 'booked' | 'confirmed' | 'in-consultation' | 'completed' | 'cancelled';
  symptoms?: string;
  fee: number;
  paymentStatus: 'unpaid' | 'paid';
  createdAt?: string;
}

export interface OpdVisit {
  _id?: string;
  opdId: string;
  patientId: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  appointmentId?: string;
  visitDate: string;
  symptoms: string[];
  vitalSigns: {
    bloodPressure?: string;
    pulseRate?: number;
    temperature?: number;
    spO2?: number;
    respiratoryRate?: number;
    weightKg?: number;
    heightCm?: number;
    bmi?: number;
  };
  diagnosis: string;
  clinicalNotes?: string;
  prescription: Array<{
    medicineName: string;
    dosage: string;
    frequency: string;
    duration: string;
    instructions: string;
  }>;
  labTestsAdvised: string[];
  followUpDate?: string;
  status: 'draft' | 'completed';
  createdAt?: string;
}

export interface Bed {
  _id?: string;
  bedNumber: string;
  ward: string;
  bedType: 'standard' | 'semi-electric' | 'electric-icu' | 'deluxe';
  dailyCharge: number;
  status: 'available' | 'occupied' | 'maintenance' | 'reserved';
  patientId?: string;
  patientName?: string;
  admissionId?: string;
}

export interface IpdAdmission {
  _id?: string;
  admissionId: string;
  patientId: string;
  patientName: string;
  age?: number;
  gender?: string;
  bedId?: string;
  bedNumber: string;
  ward: string;
  attendingDoctorId: string;
  attendingDoctorName: string;
  admissionDate: string;
  dischargeDate?: string;
  diagnosisAtAdmission: string;
  dailyBedChargesTotal: number;
  status: 'admitted' | 'discharged' | 'transferred';
  dischargeSummary?: {
    conditionOnDischarge?: string;
    advice?: string;
    prescribedMedicines?: string;
    followUpDate?: string;
  };
  createdAt?: string;
}

export interface LabTest {
  _id?: string;
  testCode: string;
  name: string;
  category: string;
  price: number;
  normalRange: string;
  unit: string;
  sampleType: string;
}

export interface LabReport {
  _id?: string;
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
  sampleCollectedAt?: string;
  completedAt?: string;
  doctorNotes?: string;
  aiAnalysis?: {
    summary?: string;
    riskIndicators?: string[];
    recommendations?: string[];
    evaluatedAt?: string;
  };
  verifiedBy?: string;
  createdAt?: string;
}

export interface Medicine {
  _id?: string;
  medicineId: string;
  name: string;
  genericName: string;
  category: string;
  manufacturer: string;
  batchNumber: string;
  expiryDate: string;
  unitPrice: number;
  costPrice: number;
  stockQuantity: number;
  minStockLevel: number;
  rackLocation: string;
}

export interface PharmacySale {
  _id?: string;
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
  createdAt?: string;
}

export interface InventoryItem {
  _id?: string;
  itemId: string;
  name: string;
  category: 'Medical Equipment' | 'Surgical Consumable' | 'PPE & Hygiene' | 'Linens' | 'Diagnostic Reagents' | 'General Supplies';
  quantity: number;
  unit: string;
  minQuantity: number;
  unitCost: number;
  supplier: string;
  location: string;
  lastRestocked: string;
}

export interface Employee {
  _id?: string;
  employeeId: string;
  name: string;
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
}

export interface Attendance {
  _id?: string;
  employeeId: string;
  employeeName: string;
  department: string;
  date: string;
  clockIn?: string;
  clockOut?: string;
  status: 'present' | 'absent' | 'late' | 'half-day' | 'on-leave';
  overtimeHours?: number;
  notes?: string;
}

export interface LeaveRequest {
  _id?: string;
  employeeId: string;
  employeeName: string;
  department: string;
  leaveType: 'casual' | 'sick' | 'annual' | 'maternity' | 'unpaid';
  startDate: string;
  endDate: string;
  totalDays: number;
  reason: string;
  status: 'pending' | 'approved' | 'rejected' | 'cancelled';
  appliedAt?: string;
  reviewedBy?: string;
  remarks?: string;
}

export interface PayrollRecord {
  _id?: string;
  payrollId: string;
  employeeId: string;
  employeeName: string;
  department: string;
  designation: string;
  month: string; // '2026-08'
  basicSalary: number;
  allowances: {
    houseRent: number;
    medical: number;
    conveyance: number;
    specialBonus: number;
  };
  deductions: {
    tax: number;
    providentFund: number;
    loanDeduction: number;
    advanceSalary: number;
    absentFine: number;
  };
  totalEarnings: number;
  totalDeductions: number;
  netSalary: number;
  paymentStatus: 'pending' | 'approved' | 'paid';
  paymentMethod?: string;
  paidAt?: string;
  generatedBy?: string;
}

export interface Invoice {
  _id?: string;
  invoiceNumber: string;
  patientId: string;
  patientName: string;
  module: 'OPD' | 'IPD' | 'Emergency' | 'Laboratory' | 'Pharmacy' | 'General';
  referenceId?: string;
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
    paidAt: string;
    receivedBy: string;
  }>;
  insuranceClaim?: {
    claimed: boolean;
    policyNumber?: string;
    provider?: string;
    approvedAmount?: number;
    claimStatus: 'pending' | 'approved' | 'rejected';
  };
  dueDate?: string;
  createdAt?: string;
}

export interface AccountTransaction {
  _id?: string;
  transactionId: string;
  type: 'income' | 'expense' | 'transfer';
  category: string;
  amount: number;
  paymentMethod: 'cash' | 'bank' | 'card' | 'mfs';
  description: string;
  referenceId?: string;
  bankAccount?: string;
  branch: string;
  date: string;
  recordedBy: string;
  createdAt?: string;
}

export interface SystemNotification {
  _id?: string;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'alert' | 'success';
  isRead: boolean;
  link?: string;
  createdAt?: string;
}

export interface AuditLog {
  _id?: string;
  userId: string;
  username: string;
  action: string;
  module: string;
  details: string;
  ipAddress: string;
  createdAt: string;
}

export interface ItAsset {
  _id?: string;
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
  createdAt?: string;
}

export interface ItTicket {
  _id?: string;
  ticketNumber: string;
  title: string;
  description: string;
  category: 'hardware' | 'software' | 'network' | 'his-erp' | 'printer' | 'access' | 'security' | 'other';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: 'open' | 'in-progress' | 'pending-parts' | 'resolved' | 'closed';
  requesterId: string;
  requesterName: string;
  requesterDepartment: string;
  assignedTechnician?: string;
  assetId?: string;
  resolutionNotes?: string;
  resolvedAt?: string;
  createdAt?: string;
}

export interface ProcurementItem {
  itemName: string;
  category: string;
  quantity: number;
  unit: string;
  estimatedCost: number;
}

export interface ProcurementRequest {
  _id?: string;
  requestNumber: string;
  department: string;
  requesterName: string;
  items: ProcurementItem[];
  totalEstimatedCost: number;
  urgency: 'routine' | 'urgent' | 'emergency';
  justification: string;
  status: 'draft' | 'pending-approval' | 'approved' | 'rejected' | 'po-issued' | 'goods-received' | 'completed';
  approverComments?: string;
  approvedBy?: string;
  poNumber?: string;
  supplierName?: string;
  receivedDate?: string;
  createdAt?: string;
}

