import {
  User,
  Patient,
  Doctor,
  Appointment,
  OpdVisit,
  Bed,
  IpdAdmission,
  LabTest,
  LabReport,
  Medicine,
  PharmacySale,
  InventoryItem,
  Employee,
  Attendance,
  LeaveRequest,
  PayrollRecord,
  Invoice,
  AccountTransaction,
  SystemNotification,
  AuditLog,
  ItAsset,
  ItTicket,
  ProcurementRequest,
} from '../types';

const TOKEN_KEY = 'smartcare_auth_token';
const USER_KEY = 'smartcare_user';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredAuth(token: string, user: User) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearStoredAuth() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export function getStoredUser(): User | null {
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(endpoint, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || data.error || `HTTP error ${response.status}`);
  }

  // If server responded with an envelope containing `data`, extract `data.data`
  if (data && typeof data === 'object' && 'data' in data && data.data !== undefined) {
    return data.data as T;
  }

  return data as T;
}

export const api = {
  // System Health & MongoDB Connection check
  checkHealth: () => request<{ status: string; database: { status: string; connected: boolean; host: string; name: string } }>('/api/health'),

  // Auth & Users
  login: (credentials: { username?: string; email?: string; password: string }) =>
    request<{ token: string; user: User; mustChangePassword?: boolean }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    }),
  logout: () =>
    request<{ success: boolean; message: string }>('/api/auth/logout', {
      method: 'POST',
    }),
  getProfile: () => request<{ user: User }>('/api/auth/me'),
  getUsers: () => request<User[]>('/api/auth/users'),
  createUser: (userData: Partial<User>) =>
    request<User>('/api/auth/users', {
      method: 'POST',
      body: JSON.stringify(userData),
    }),
  updateUser: (id: string, updates: Partial<User>) =>
    request<User>(`/api/auth/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    }),
  deleteUser: (id: string) =>
    request<{ success: boolean; message: string }>(`/api/auth/users/${id}`, {
      method: 'DELETE',
    }),
  manageUserAccess: (
    id: string,
    accessData: {
      accessLevel?: string;
      modulePermissions?: any;
      permissions?: string[];
      temporaryAccess?: any[];
    }
  ) =>
    request<{ success: boolean; message: string; data: User }>(`/api/auth/users/${id}/access`, {
      method: 'POST',
      body: JSON.stringify(accessData),
    }),
  resetUserPassword: (id: string, newPassword?: string) =>
    request<{ success: boolean; message: string }>(`/api/auth/users/${id}/reset-password`, {
      method: 'POST',
      body: JSON.stringify({ newPassword }),
    }),
  toggleUserStatus: (id: string, action: 'lock' | 'unlock' | 'activate' | 'deactivate') =>
    request<{ success: boolean; message: string; status: string }>(`/api/auth/users/${id}/toggle-status`, {
      method: 'POST',
      body: JSON.stringify({ action }),
    }),
  changePassword: (currentPassword: string, newPassword: string) =>
    request<{ success: boolean; message: string; user?: any }>('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    }),
  getRoles: () => request<Array<{ roleName: string; description: string; permissions: string[] }>>('/api/auth/roles'),
  getAccessRequests: () => request<any[]>('/api/auth/access-requests'),
  submitAccessRequest: (data: { module: string; requestedPermissions: string[]; reason: string }) =>
    request<any>('/api/auth/access-requests', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  approveAccessRequest: (id: string, adminNote?: string) =>
    request<any>(`/api/auth/access-requests/${id}/approve`, {
      method: 'POST',
      body: JSON.stringify({ adminNote }),
    }),
  rejectAccessRequest: (id: string, adminNote?: string) =>
    request<any>(`/api/auth/access-requests/${id}/reject`, {
      method: 'POST',
      body: JSON.stringify({ adminNote }),
    }),
  getSystemSettings: () => request<any>('/api/auth/settings'),
  updateSystemSettings: (settings: any) =>
    request<any>('/api/auth/settings', {
      method: 'PUT',
      body: JSON.stringify(settings),
    }),

  // Patients
  getPatients: (params?: { search?: string; status?: string }) => {
    const query = new URLSearchParams();
    if (params?.search) query.append('search', params.search);
    if (params?.status) query.append('status', params.status);
    return request<Patient[]>(`/api/patients?${query.toString()}`);
  },
  getPatientById: (id: string) => request<Patient>(`/api/patients/${id}`),
  createPatient: (patient: Partial<Patient>) =>
    request<Patient>('/api/patients', {
      method: 'POST',
      body: JSON.stringify(patient),
    }),
  updatePatient: (id: string, updates: Partial<Patient>) =>
    request<Patient>(`/api/patients/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    }),

  // Doctors
  getDoctors: (params?: { department?: string; availability?: string }) => {
    const query = new URLSearchParams();
    if (params?.department) query.append('department', params.department);
    if (params?.availability) query.append('availability', params.availability);
    return request<Doctor[]>(`/api/doctors?${query.toString()}`);
  },
  createDoctor: (doctor: Partial<Doctor>) =>
    request<Doctor>('/api/doctors', {
      method: 'POST',
      body: JSON.stringify(doctor),
    }),
  updateDoctorStatus: (id: string, availabilityStatus: string) =>
    request<Doctor>(`/api/doctors/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ availabilityStatus }),
    }),

  // Appointments
  getAppointments: (params?: { date?: string; doctorId?: string; status?: string }) => {
    const query = new URLSearchParams();
    if (params?.date) query.append('date', params.date);
    if (params?.doctorId) query.append('doctorId', params.doctorId);
    if (params?.status) query.append('status', params.status);
    return request<Appointment[]>(`/api/appointments?${query.toString()}`);
  },
  createAppointment: (appointment: Partial<Appointment>) =>
    request<Appointment>('/api/appointments', {
      method: 'POST',
      body: JSON.stringify(appointment),
    }),
  updateAppointmentStatus: (id: string, status: string, paymentStatus?: string) =>
    request<Appointment>(`/api/appointments/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, paymentStatus }),
    }),

  // OPD Visits
  getOpdVisits: (params?: { patientId?: string; date?: string }) => {
    const query = new URLSearchParams();
    if (params?.patientId) query.append('patientId', params.patientId);
    if (params?.date) query.append('date', params.date);
    return request<OpdVisit[]>(`/api/opd?${query.toString()}`);
  },
  createOpdVisit: (visit: Partial<OpdVisit>) =>
    request<OpdVisit>('/api/opd', {
      method: 'POST',
      body: JSON.stringify(visit),
    }),

  // IPD & Beds
  getBeds: (params?: { ward?: string; status?: string }) => {
    const query = new URLSearchParams();
    if (params?.ward) query.append('ward', params.ward);
    if (params?.status) query.append('status', params.status);
    return request<Bed[]>(`/api/ipd/beds?${query.toString()}`);
  },
  createBed: (bed: Partial<Bed>) =>
    request<Bed>('/api/ipd/beds', {
      method: 'POST',
      body: JSON.stringify(bed),
    }),
  getAdmissions: (params?: { status?: string }) => {
    const query = new URLSearchParams();
    if (params?.status) query.append('status', params.status);
    return request<IpdAdmission[]>(`/api/ipd/admissions?${query.toString()}`);
  },
  admitPatient: (admission: {
    patientId: string;
    bedId: string;
    attendingDoctorId: string;
    attendingDoctorName: string;
    diagnosisAtAdmission: string;
  }) =>
    request<IpdAdmission>('/api/ipd/admit', {
      method: 'POST',
      body: JSON.stringify(admission),
    }),
  dischargePatient: (admissionId: string, dischargeData: {
    conditionOnDischarge: string;
    advice: string;
    prescribedMedicines?: string;
    followUpDate?: string;
  }) =>
    request<IpdAdmission>(`/api/ipd/discharge/${admissionId}`, {
      method: 'POST',
      body: JSON.stringify(dischargeData),
    }),

  // Laboratory
  getLabTests: () => request<LabTest[]>('/api/laboratory/tests'),
  createLabTest: (test: Partial<LabTest>) =>
    request<LabTest>('/api/laboratory/tests', {
      method: 'POST',
      body: JSON.stringify(test),
    }),
  getLabReports: (params?: { patientId?: string; status?: string }) => {
    const query = new URLSearchParams();
    if (params?.patientId) query.append('patientId', params.patientId);
    if (params?.status) query.append('status', params.status);
    return request<LabReport[]>(`/api/laboratory/reports?${query.toString()}`);
  },
  createLabReport: (report: Partial<LabReport>) =>
    request<LabReport>('/api/laboratory/reports', {
      method: 'POST',
      body: JSON.stringify(report),
    }),
  updateLabResult: (id: string, resultData: { resultValue: string; isAbnormal: boolean; doctorNotes?: string; status?: string }) =>
    request<LabReport>(`/api/laboratory/reports/${id}/result`, {
      method: 'PATCH',
      body: JSON.stringify(resultData),
    }),

  // Pharmacy
  getMedicines: (params?: { search?: string; category?: string; lowStock?: boolean }) => {
    const query = new URLSearchParams();
    if (params?.search) query.append('search', params.search);
    if (params?.category) query.append('category', params.category);
    if (params?.lowStock) query.append('lowStock', 'true');
    return request<Medicine[]>(`/api/pharmacy/medicines?${query.toString()}`);
  },
  createMedicine: (med: Partial<Medicine>) =>
    request<Medicine>('/api/pharmacy/medicines', {
      method: 'POST',
      body: JSON.stringify(med),
    }),
  recordPharmacySale: (sale: Partial<PharmacySale>) =>
    request<PharmacySale>('/api/pharmacy/sales', {
      method: 'POST',
      body: JSON.stringify(sale),
    }),
  getPharmacySales: () => request<PharmacySale[]>('/api/pharmacy/sales'),

  // Inventory
  getInventory: (params?: { category?: string; lowStock?: boolean }) => {
    const query = new URLSearchParams();
    if (params?.category) query.append('category', params.category);
    if (params?.lowStock) query.append('lowStock', 'true');
    return request<InventoryItem[]>(`/api/inventory?${query.toString()}`);
  },
  createInventoryItem: (item: Partial<InventoryItem>) =>
    request<InventoryItem>('/api/inventory', {
      method: 'POST',
      body: JSON.stringify(item),
    }),
  adjustInventoryStock: (itemId: string, adjustment: { type: 'stock-in' | 'stock-out' | 'adjustment'; quantity: number; reason: string }) =>
    request<InventoryItem>(`/api/inventory/${itemId}/adjust`, {
      method: 'POST',
      body: JSON.stringify(adjustment),
    }),

  // HRM
  getEmployees: (params?: { department?: string; status?: string }) => {
    const query = new URLSearchParams();
    if (params?.department) query.append('department', params.department);
    if (params?.status) query.append('status', params.status);
    return request<Employee[]>(`/api/hrm/employees?${query.toString()}`);
  },
  createEmployee: (emp: Partial<Employee>) =>
    request<Employee>('/api/hrm/employees', {
      method: 'POST',
      body: JSON.stringify(emp),
    }),
  getAttendance: (params?: { date?: string; employeeId?: string }) => {
    const query = new URLSearchParams();
    if (params?.date) query.append('date', params.date);
    if (params?.employeeId) query.append('employeeId', params.employeeId);
    return request<Attendance[]>(`/api/hrm/attendance?${query.toString()}`);
  },
  recordAttendance: (attendance: Partial<Attendance>) =>
    request<Attendance>('/api/hrm/attendance', {
      method: 'POST',
      body: JSON.stringify(attendance),
    }),
  getLeaves: () => request<LeaveRequest[]>('/api/hrm/leaves'),
  applyLeave: (leave: Partial<LeaveRequest>) =>
    request<LeaveRequest>('/api/hrm/leaves', {
      method: 'POST',
      body: JSON.stringify(leave),
    }),
  reviewLeave: (leaveId: string, status: 'approved' | 'rejected', remarks?: string) =>
    request<LeaveRequest>(`/api/hrm/leaves/${leaveId}/review`, {
      method: 'PATCH',
      body: JSON.stringify({ status, remarks }),
    }),

  // Payroll
  getPayroll: (params?: { month?: string; status?: string }) => {
    const query = new URLSearchParams();
    if (params?.month) query.append('month', params.month);
    if (params?.status) query.append('status', params.status);
    return request<PayrollRecord[]>(`/api/payroll?${query.toString()}`);
  },
  generatePayroll: (data: { month: string; employeeId?: string }) =>
    request<{ count: number; records: PayrollRecord[] }>('/api/payroll/generate', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  disbursePayroll: (id: string, paymentMethod: string) =>
    request<PayrollRecord>(`/api/payroll/${id}/disburse`, {
      method: 'POST',
      body: JSON.stringify({ paymentMethod }),
    }),

  // Billing & Accounts
  getInvoices: (params?: { patientId?: string; status?: string; module?: string }) => {
    const query = new URLSearchParams();
    if (params?.patientId) query.append('patientId', params.patientId);
    if (params?.status) query.append('status', params.status);
    if (params?.module) query.append('module', params.module);
    return request<Invoice[]>(`/api/billing/invoices?${query.toString()}`);
  },
  createInvoice: (invoice: Partial<Invoice>) =>
    request<Invoice>('/api/billing/invoices', {
      method: 'POST',
      body: JSON.stringify(invoice),
    }),
  recordPayment: (invoiceId: string, payment: { amount: number; paymentMethod: string; transactionRef?: string }) =>
    request<Invoice>(`/api/billing/invoices/${invoiceId}/payments`, {
      method: 'POST',
      body: JSON.stringify(payment),
    }),
  getTransactions: () => request<AccountTransaction[]>('/api/accounts/transactions'),
  createTransaction: (txn: Partial<AccountTransaction>) =>
    request<AccountTransaction>('/api/accounts/transactions', {
      method: 'POST',
      body: JSON.stringify(txn),
    }),
  getFinancialSummary: () => request<{ totalIncome: number; totalExpense: number; netBalance: number; departmentWise: Record<string, number> }>('/api/accounts/summary'),

  // AI Medical Assistant & Clinical Decision Support
  aiClinicalAssist: (payload: { symptoms: string[]; patientAge?: number; patientGender?: string; medicalHistory?: string[]; vitalSigns?: Record<string, any>; labFindings?: string }) =>
    request<{
      differentialDiagnosis: Array<{ condition: string; probability: string; reasoning: string }>;
      recommendedTests: string[];
      treatmentRecommendations: string[];
      emergencyRedFlags: string[];
      clinicalSummary: string;
    }>('/api/ai/clinical-assist', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  aiCheckDrugInteractions: (payload: { medicines: string[]; patientAllergies?: string[]; patientAge?: number }) =>
    request<{
      safe: boolean;
      severeInteractions: Array<{ drugs: string[]; description: string; recommendation: string }>;
      moderateInteractions: Array<{ drugs: string[]; description: string; recommendation: string }>;
      allergyWarnings: string[];
      dosageGuidance: string[];
    }>('/api/ai/drug-interactions', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  aiDischargeSummary: (payload: { patientName: string; admissionDiagnosis: string; proceduresDone?: string[]; hospitalCourse?: string; dischargeCondition: string; medicinesPrescribed?: string }) =>
    request<{ dischargeSummaryText: string; lifestyleAdvice: string[]; followUpRecommendations: string }>('/api/ai/discharge-summary', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  aiEvaluateLabResult: (payload: { testName: string; resultValue: string; normalRange: string; unit: string; patientAge?: number; patientGender?: string; clinicalContext?: string }) =>
    request<{ isAbnormal: boolean; summary: string; riskIndicators: string[]; recommendations: string[] }>('/api/ai/lab-evaluate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  checkInAttendance: (data: { employeeId: string; date?: string; checkInTime?: string; notes?: string }) =>
    request<Attendance>('/api/attendance/check-in', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  checkOutAttendance: (data: { employeeId: string; date?: string; checkOutTime?: string }) =>
    request<Attendance>('/api/attendance/check-out', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  getMyAttendanceToday: (employeeId: string) =>
    request<Attendance | null>(`/api/attendance/today/${employeeId}`),

  // IT Management
  getItStats: () => request<{
    totalAssets: number;
    activeAssets: number;
    inMaintenanceAssets: number;
    totalTickets: number;
    openTickets: number;
    inProgressTickets: number;
    resolvedTickets: number;
    urgentTickets: number;
  }>('/api/it/stats'),
  getItAssets: (params?: { category?: string; status?: string; search?: string }) => {
    const query = new URLSearchParams();
    if (params?.category) query.append('category', params.category);
    if (params?.status) query.append('status', params.status);
    if (params?.search) query.append('search', params.search);
    return request<ItAsset[]>(`/api/it/assets?${query.toString()}`);
  },
  createItAsset: (asset: Partial<ItAsset>) =>
    request<ItAsset>('/api/it/assets', {
      method: 'POST',
      body: JSON.stringify(asset),
    }),
  updateItAsset: (id: string, asset: Partial<ItAsset>) =>
    request<ItAsset>(`/api/it/assets/${id}`, {
      method: 'PUT',
      body: JSON.stringify(asset),
    }),
  deleteItAsset: (id: string) =>
    request<{ success: boolean; message: string }>(`/api/it/assets/${id}`, {
      method: 'DELETE',
    }),
  getItTickets: (params?: { category?: string; status?: string; priority?: string }) => {
    const query = new URLSearchParams();
    if (params?.category) query.append('category', params.category);
    if (params?.status) query.append('status', params.status);
    if (params?.priority) query.append('priority', params.priority);
    return request<ItTicket[]>(`/api/it/tickets?${query.toString()}`);
  },
  createItTicket: (ticket: Partial<ItTicket>) =>
    request<ItTicket>('/api/it/tickets', {
      method: 'POST',
      body: JSON.stringify(ticket),
    }),
  updateItTicket: (id: string, ticket: Partial<ItTicket>) =>
    request<ItTicket>(`/api/it/tickets/${id}`, {
      method: 'PUT',
      body: JSON.stringify(ticket),
    }),

  // Procurement Management
  getProcurementList: (params?: { status?: string }) => {
    const query = new URLSearchParams();
    if (params?.status) query.append('status', params.status);
    return request<ProcurementRequest[]>(`/api/procurement?${query.toString()}`);
  },
  createProcurementRequest: (reqData: Partial<ProcurementRequest>) =>
    request<ProcurementRequest>('/api/procurement', {
      method: 'POST',
      body: JSON.stringify(reqData),
    }),
  approveProcurementRequest: (id: string, comments?: string) =>
    request<ProcurementRequest>(`/api/procurement/${id}/approve`, {
      method: 'PUT',
      body: JSON.stringify({ comments }),
    }),
  receiveProcurementGoods: (id: string, supplierName?: string) =>
    request<ProcurementRequest>(`/api/procurement/${id}/receive`, {
      method: 'PUT',
      body: JSON.stringify({ supplierName }),
    }),

  // Centralized Reports
  getReportsSummary: () => request<any>('/api/reports/summary'),

  // Audit Logs & Notifications
  getAuditLogs: (params?: { module?: string; limit?: number }) => {
    const query = new URLSearchParams();
    if (params?.module) query.append('module', params.module);
    if (params?.limit) query.append('limit', params.limit.toString());
    return request<AuditLog[]>(`/api/audit-logs?${query.toString()}`);
  },
  getNotifications: () => request<SystemNotification[]>('/api/notifications'),
  markNotificationRead: (id: string) => request<SystemNotification>(`/api/notifications/${id}/read`, { method: 'PATCH' }),
};
