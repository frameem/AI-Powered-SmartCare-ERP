import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { User, AccessRequest, SystemSettings, AuditLogEntry, ModulePermissionActions } from '../types';
import {
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  UserPlus,
  Search,
  Key,
  Trash2,
  Edit2,
  RefreshCw,
  CheckCircle2,
  Lock,
  Unlock,
  AlertCircle,
  Clock,
  Building2,
  Sliders,
  CheckSquare,
  Square,
  Calendar,
  X,
  FileText,
  UserX,
  Database,
  Eye,
  Download,
  Printer,
  Sparkles,
  Send,
  Shield,
  Layers,
  Settings,
  ChevronRight,
  Filter,
} from 'lucide-react';

export const ALL_ERP_MODULES = [
  { id: 'dashboard', label: 'Dashboard & Analytics', desc: 'Executive KPI charts, clinical census & operational summaries' },
  { id: 'hrms', label: 'HRMS (Human Resources)', desc: 'Employee records, biometric attendance, leave approvals, recruitment & payroll' },
  { id: 'it', label: 'IT Management & Assets', desc: 'Hardware inventory, PACS/network telemetry, servers & IT tickets' },
  { id: 'hospital', label: 'Hospital & Clinical Operations', desc: 'General clinical workflow orchestration, wards & departments' },
  { id: 'patients', label: 'Patients Directory & EMR', desc: 'Electronic medical records, admissions history, insurance & vitals' },
  { id: 'doctors', label: 'Doctors & Medical Staff', desc: 'Physician directories, duty rosters, OPD fees & specialty schedules' },
  { id: 'appointments', label: 'Appointments & Scheduling', desc: 'Consultation scheduling, token queues & doctor availability' },
  { id: 'opd', label: 'Outpatient Department (OPD)', desc: 'Clinical consultations, electronic prescriptions, triage & vitals charting' },
  { id: 'ipd', label: 'Inpatient Department (IPD)', desc: 'Ward bed allocation, inpatient admissions, nursing notes & discharge summaries' },
  { id: 'emergency', label: 'Emergency & Trauma Care', desc: 'Triage prioritization, rapid resuscitation & emergency logs' },
  { id: 'nursing', label: 'Nursing & Bed Telemetry', desc: 'Medication administration rounds, vital signs telemetry & nursing shifts' },
  { id: 'laboratory', label: 'Diagnostic Laboratory', desc: 'Specimen intake, analyzer sample processing, critical test results & reports' },
  { id: 'radiology', label: 'Radiology & Imaging', desc: 'X-Ray, CT, MRI, Ultrasound imaging requests & DICOM PACS reports' },
  { id: 'pharmacy', label: 'Pharmacy & Drug POS', desc: 'Prescription dispensing, batch barcode sales, expiry alerts & drug catalog' },
  { id: 'inventory', label: 'Inventory & Medical Supplies', desc: 'Sterile surgical kits, PPE, reorder triggers & central store inventory' },
  { id: 'procurement', label: 'Procurement & Purchase Orders', desc: 'Vendor requisitions, quotation review & PO approval workflows' },
  { id: 'billing', label: 'Billing & Cashier POS', desc: 'Invoicing, cashier receipt generation, discount approvals & cash settlements' },
  { id: 'accounts', label: 'Finance & Accounting Ledger', desc: 'Hospital revenue streams, expense vouchers, cash flow & financial ledgers' },
  { id: 'insurance', label: 'Insurance & Claims Management', desc: 'TPA pre-authorizations, insurance settlement tracking & policy claims' },
  { id: 'surgery', label: 'Operation Theater (OT)', desc: 'Surgery scheduling, surgeon teams, anesthesia records & OT logs' },
  { id: 'bloodbank', label: 'Blood Bank & Transfusion', desc: 'Donor screening, blood group inventory & cross-matching requests' },
  { id: 'ambulance', label: 'Ambulance & Dispatch Fleet', desc: 'Emergency GPS dispatch, vehicle maintenance & driver logs' },
  { id: 'reports', label: 'Reports & Medical Audits', desc: 'Clinical, financial, inventory, HRMS and compliance audit reports' },
  { id: 'ai', label: 'AI Smart Care Assistant', desc: 'Differential diagnosis support, drug interaction checks & AI clinical summaries' },
  { id: 'notifications', label: 'System Notifications', desc: 'Emergency broadcast alerts, department pings & shift notifications' },
  { id: 'settings', label: 'System Settings', desc: 'Hospital configuration, fee structures, departments & security policy' },
  { id: 'accessControl', label: 'Access Control & RBAC', desc: 'Super Admin master controller, role matrices & security permissions' },
];

export const ALL_ACTION_PERMISSIONS = [
  { id: 'view', label: 'View', desc: 'Can view records and pages' },
  { id: 'create', label: 'Create', desc: 'Can create new records' },
  { id: 'edit', label: 'Edit', desc: 'Can modify existing records' },
  { id: 'delete', label: 'Delete', desc: 'Can delete / remove records' },
  { id: 'approve', label: 'Approve', desc: 'Can approve requests / workflows' },
  { id: 'reject', label: 'Reject', desc: 'Can reject requests / workflows' },
  { id: 'print', label: 'Print', desc: 'Can print invoices, reports & prescriptions' },
  { id: 'download', label: 'Download', desc: 'Can download documents & exports' },
  { id: 'export', label: 'Export', desc: 'Can export CSV / PDF data tables' },
  { id: 'import', label: 'Import', desc: 'Can bulk import records' },
  { id: 'manage', label: 'Manage', desc: 'Full administrative management' },
  { id: 'configure', label: 'Configure', desc: 'Can alter module configurations' },
];

export const AccessControl: React.FC = () => {
  const { user: currentUser } = useAuth();
  const [activeTab, setActiveTab] = useState<'users' | 'requests' | 'security' | 'audit'>('users');
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  // Manage Access Modal
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [accessLevel, setAccessLevel] = useState<'own' | 'department' | 'branch' | 'all'>('all');
  const [modulePermissions, setModulePermissions] = useState<Record<string, ModulePermissionActions>>({});
  const [enableTemporaryAccess, setEnableTemporaryAccess] = useState(false);
  const [tempModule, setTempModule] = useState('inventory');
  const [tempActions, setTempActions] = useState<string[]>(['view']);
  const [tempValidFrom, setTempValidFrom] = useState(new Date().toISOString().split('T')[0]);
  const [tempValidTo, setTempValidTo] = useState(
    new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );
  const [tempNote, setTempNote] = useState('');
  const [savingAccess, setSavingAccess] = useState(false);
  const [accessSuccessMsg, setAccessSuccessMsg] = useState('');

  // Add / Edit User Modal
  const [showUserModal, setShowUserModal] = useState(false);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [userFormData, setUserFormData] = useState({
    name: '',
    username: '',
    email: '',
    password: '',
    role: 'Doctor',
    department: 'Cardiology',
    designation: 'Staff Physician',
    employeeId: '',
    branch: 'Main Medical Campus',
    accessLevel: 'all' as 'own' | 'department' | 'branch' | 'all',
  });

  // Access Requests
  const [accessRequests, setAccessRequests] = useState<AccessRequest[]>([]);
  const [reviewingRequest, setReviewingRequest] = useState<AccessRequest | null>(null);
  const [adminReviewNote, setAdminReviewNote] = useState('');

  // Security Settings
  const [settings, setSettings] = useState<SystemSettings>({
    forceDefaultPasswordChange: true,
    maxFailedLoginAttempts: 5,
    lockoutDurationMinutes: 15,
    sessionTimeoutMinutes: 60,
    hospitalName: 'Smart Care Memorial Hospital',
    hospitalLogo: '🏥',
    hospitalAddress: '742 Healthcare Boulevard, Medical District, NY',
    hospitalPhone: '+1 (800) 555-CARE',
    hospitalEmail: 'admin@smartcare.hospital',
    currency: 'USD ($)',
    taxRate: 5,
    allowTemporaryAccess: true,
    allowAccessRequests: true,
  });
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsMsg, setSettingsMsg] = useState('');

  // Audit Logs
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [usersData, requestsData, settingsData, logsData] = await Promise.allSettled([
        api.getUsers(),
        api.getAccessRequests(),
        api.getSystemSettings(),
        api.getAuditLogs(),
      ]);

      if (usersData.status === 'fulfilled' && Array.isArray(usersData.value)) {
        setUsers(usersData.value);
      }
      if (requestsData.status === 'fulfilled' && Array.isArray(requestsData.value)) {
        setAccessRequests(requestsData.value);
      }
      if (settingsData.status === 'fulfilled' && settingsData.value) {
        setSettings(settingsData.value);
      }
      if (logsData.status === 'fulfilled' && Array.isArray(logsData.value)) {
        setAuditLogs(logsData.value);
      }
    } catch (err) {
      console.error('Error loading Access Control data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Open Manage Access Modal
  const handleOpenManageAccess = (user: User) => {
    setSelectedUser(user);
    setAccessLevel(user.accessLevel || (user.role === 'Super Admin' ? 'all' : 'department'));
    setModulePermissions(user.modulePermissions || {});

    // Check if user already has temporary access
    if (user.temporaryAccess && user.temporaryAccess.length > 0) {
      const first = user.temporaryAccess[0];
      setEnableTemporaryAccess(first.active);
      setTempModule(first.module);
      setTempActions(first.permissions || ['view']);
      setTempValidFrom(first.validFrom ? new Date(first.validFrom).toISOString().split('T')[0] : '');
      setTempValidTo(first.validTo ? new Date(first.validTo).toISOString().split('T')[0] : '');
      setTempNote(first.note || '');
    } else {
      setEnableTemporaryAccess(false);
      setTempModule('inventory');
      setTempActions(['view']);
      setTempValidFrom(new Date().toISOString().split('T')[0]);
      setTempValidTo(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]);
      setTempNote('');
    }

    setAccessSuccessMsg('');
  };

  // Toggle all actions for a specific module
  const handleToggleModuleAll = (moduleId: string, enable: boolean) => {
    setModulePermissions((prev) => {
      const updated = { ...prev };
      if (!enable) {
        delete updated[moduleId];
      } else {
        const fullPerms: ModulePermissionActions = {};
        ALL_ACTION_PERMISSIONS.forEach((act) => {
          fullPerms[act.id as keyof ModulePermissionActions] = true;
        });
        updated[moduleId] = fullPerms;
      }
      return updated;
    });
  };

  // Toggle single action permission for a specific module
  const handleToggleModuleAction = (moduleId: string, actionId: keyof ModulePermissionActions) => {
    setModulePermissions((prev) => {
      const current = prev[moduleId] || {};
      const nextVal = !current[actionId];
      return {
        ...prev,
        [moduleId]: {
          ...current,
          [actionId]: nextVal,
        },
      };
    });
  };

  // Save Granular Access
  const handleSaveAccess = async () => {
    if (!selectedUser) return;
    setSavingAccess(true);
    setAccessSuccessMsg('');

    try {
      const tempAccessList = enableTemporaryAccess
        ? [
            {
              module: tempModule,
              permissions: tempActions,
              validFrom: new Date(tempValidFrom),
              validTo: new Date(tempValidTo),
              active: true,
              note: tempNote,
            },
          ]
        : [];

      // Flatten permissions array for backward compatibility
      const flatPermissions: string[] = [];
      Object.entries(modulePermissions).forEach(([mod, perms]) => {
        Object.entries(perms).forEach(([act, val]) => {
          if (val) flatPermissions.push(`${mod}.${act}`);
        });
      });

      await api.manageUserAccess(selectedUser._id || selectedUser.id, {
        accessLevel,
        modulePermissions,
        permissions: flatPermissions,
        temporaryAccess: tempAccessList,
      });

      setAccessSuccessMsg(`Granular access permissions successfully saved for ${selectedUser.username}!`);
      loadData();
      setTimeout(() => {
        setSelectedUser(null);
      }, 1500);
    } catch (err: any) {
      alert('Error updating permissions: ' + (err?.message || 'Check network'));
    } finally {
      setSavingAccess(false);
    }
  };

  // Quick Account Status Actions
  const handleToggleStatus = async (user: User, action: 'lock' | 'unlock' | 'activate' | 'deactivate') => {
    if (user.username === 'Sadmin' && (action === 'lock' || action === 'deactivate')) {
      alert('Cannot lock or deactivate the primary Super Admin account.');
      return;
    }

    try {
      await api.toggleUserStatus(user._id || user.id, action);
      loadData();
    } catch (err: any) {
      alert('Action failed: ' + (err?.message || 'Error'));
    }
  };

  // Reset Password to 1234
  const handleResetPassword = async (user: User) => {
    if (!window.confirm(`Reset password for user "${user.username}" to default "1234"? User will be prompted to change password upon their next login.`)) {
      return;
    }

    try {
      const res = await api.resetUserPassword(user._id || user.id, '1234');
      alert(res.message || `Password for ${user.username} has been reset to 1234.`);
      loadData();
    } catch (err: any) {
      alert('Password reset failed: ' + (err?.message || ''));
    }
  };

  // Delete User
  const handleDeleteUser = async (user: User) => {
    if (user.username === 'Sadmin' || user.username === 'Admin') {
      alert('Cannot delete primary administrative system accounts.');
      return;
    }

    if (!window.confirm(`Permanently remove user account "${user.username}" (${user.name})?`)) return;

    try {
      await api.deleteUser(user._id || user.id);
      loadData();
    } catch (err: any) {
      alert('Delete failed: ' + (err?.message || ''));
    }
  };

  // Save User Create / Edit
  const handleSaveUserForm = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingUserId) {
        await api.updateUser(editingUserId, userFormData);
      } else {
        await api.createUser(userFormData);
      }
      setShowUserModal(false);
      setEditingUserId(null);
      loadData();
    } catch (err: any) {
      alert('Error saving user: ' + (err?.message || 'Check inputs'));
    }
  };

  // Approve Access Request
  const handleApproveRequest = async (req: AccessRequest) => {
    try {
      await api.approveAccessRequest(req._id || req.id || '', adminReviewNote);
      setReviewingRequest(null);
      setAdminReviewNote('');
      loadData();
    } catch (err: any) {
      alert('Approval failed: ' + (err?.message || ''));
    }
  };

  // Reject Access Request
  const handleRejectRequest = async (req: AccessRequest) => {
    try {
      await api.rejectAccessRequest(req._id || req.id || '', adminReviewNote);
      setReviewingRequest(null);
      setAdminReviewNote('');
      loadData();
    } catch (err: any) {
      alert('Rejection failed: ' + (err?.message || ''));
    }
  };

  // Save System Settings
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setSettingsMsg('');
    try {
      await api.updateSystemSettings(settings);
      setSettingsMsg('Security configuration saved and applied across ERP.');
      setTimeout(() => setSettingsMsg(''), 3000);
    } catch (err: any) {
      alert('Failed to save settings: ' + (err?.message || ''));
    } finally {
      setSavingSettings(false);
    }
  };

  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      u.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.username?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.department?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.employeeId?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesRole = roleFilter === 'all' || u.role === roleFilter;
    const matchesStatus = statusFilter === 'all' || u.status === statusFilter;
    return matchesSearch && matchesRole && matchesStatus;
  });

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 font-['Plus_Jakarta_Sans',sans-serif]">
      {/* Top Banner */}
      <div className="bg-slate-900 text-white rounded-2xl p-6 shadow-xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4 relative overflow-hidden">
        <div className="absolute right-0 top-0 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex items-center gap-4 relative z-10">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-lg shadow-blue-600/30">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-extrabold tracking-tight">Super Admin Access Control</h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-500/20 text-blue-300 border border-blue-500/30">
                Master Governance Hub
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-1">
              Granular permission matrices, role provisioning, data scopes, account security & audit trails.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 relative z-10">
          <button
            onClick={() => {
              setEditingUserId(null);
              setUserFormData({
                name: '',
                username: '',
                email: '',
                password: '1234',
                role: 'Doctor',
                department: 'Cardiology',
                designation: 'Senior Consultant Physician',
                employeeId: `EMP-${String(users.length + 1).padStart(3, '0')}`,
                branch: 'Main Medical Campus',
                accessLevel: 'department',
              });
              setShowUserModal(true);
            }}
            className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-600/30 flex items-center gap-2 transition-all cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            Provision New User
          </button>

          <button
            onClick={loadData}
            className="p-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition-colors cursor-pointer"
            title="Refresh All Data"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 bg-white p-2 rounded-2xl shadow-xs">
        <button
          onClick={() => setActiveTab('users')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'users'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <UserCheck className="w-4 h-4" />
          <span>User Accounts & Permissions ({users.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('requests')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer relative ${
            activeTab === 'requests'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <Send className="w-4 h-4" />
          <span>Access Requests</span>
          {accessRequests.filter((r) => r.status === 'pending').length > 0 && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500 text-white animate-pulse">
              {accessRequests.filter((r) => r.status === 'pending').length}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('security')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'security'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <Sliders className="w-4 h-4" />
          <span>Security & Password Policies</span>
        </button>

        <button
          onClick={() => setActiveTab('audit')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'audit'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Access Audit Logs ({auditLogs.length})</span>
        </button>
      </div>

      {/* TAB 1: User List & Granular Access Table */}
      {activeTab === 'users' && (
        <div className="space-y-4">
          {/* Search and Filters Bar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
            <div className="relative flex-1 w-full">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search staff by Name, Username, Employee ID, Email, or Department..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex items-center gap-2 w-full md:w-auto">
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 font-medium focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Roles</option>
                <option value="Super Admin">Super Admin</option>
                <option value="Admin">Admin</option>
                <option value="Doctor">Doctor</option>
                <option value="HR Admin">HR Admin</option>
                <option value="IT Admin">IT Admin</option>
                <option value="Employee">Employee</option>
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 font-medium focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="locked">Locked</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>

          {/* User List Table as specified in prompt section 7 */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200/80 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="px-4 py-3.5">Name & Username</th>
                    <th className="px-4 py-3.5">Employee ID</th>
                    <th className="px-4 py-3.5">Department</th>
                    <th className="px-4 py-3.5">Designation</th>
                    <th className="px-4 py-3.5">Role</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5">Access Level</th>
                    <th className="px-4 py-3.5">Last Login</th>
                    <th className="px-4 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="text-center py-12 text-slate-400">
                        No user accounts match your search parameters.
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map((u) => {
                      const isLocked = u.status === 'locked';
                      const isInactive = u.status === 'inactive';

                      return (
                        <tr key={u._id || u.id} className="hover:bg-slate-50/80 transition-colors">
                          {/* Name & Username */}
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center font-bold text-xs shadow-xs">
                                {u.name ? u.name.charAt(0) : 'U'}
                              </div>
                              <div>
                                <p className="font-bold text-slate-900">{u.name}</p>
                                <p className="text-[11px] font-mono text-slate-500">{u.username}</p>
                              </div>
                            </div>
                          </td>

                          {/* Employee ID */}
                          <td className="px-4 py-3 font-mono font-bold text-slate-600">
                            {u.employeeId || 'EMP-000'}
                          </td>

                          {/* Department */}
                          <td className="px-4 py-3 text-slate-700 font-medium">{u.department || 'General'}</td>

                          {/* Designation */}
                          <td className="px-4 py-3 text-slate-600">{u.designation || 'Staff'}</td>

                          {/* Role */}
                          <td className="px-4 py-3">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                u.role === 'Super Admin'
                                  ? 'bg-purple-100 text-purple-800 border border-purple-200'
                                  : u.role === 'Admin'
                                  ? 'bg-indigo-100 text-indigo-800 border border-indigo-200'
                                  : u.role === 'Doctor'
                                  ? 'bg-blue-100 text-blue-800 border border-blue-200'
                                  : u.role === 'HR Admin'
                                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                  : u.role === 'IT Admin'
                                  ? 'bg-cyan-100 text-cyan-800 border border-cyan-200'
                                  : 'bg-slate-100 text-slate-700 border border-slate-200'
                              }`}
                            >
                              {u.role}
                            </span>
                          </td>

                          {/* Status */}
                          <td className="px-4 py-3">
                            {isLocked ? (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200 flex items-center gap-1 w-max">
                                <Lock className="w-3 h-3 text-rose-600" />
                                Locked
                              </span>
                            ) : isInactive ? (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-200 text-slate-700 border border-slate-300 flex items-center gap-1 w-max">
                                <UserX className="w-3 h-3 text-slate-500" />
                                Inactive
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1 w-max">
                                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                Active
                              </span>
                            )}
                          </td>

                          {/* Access Level (Data Scope) */}
                          <td className="px-4 py-3">
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200 uppercase">
                              {u.accessLevel === 'all'
                                ? 'All Data'
                                : u.accessLevel === 'department'
                                ? 'Department'
                                : u.accessLevel === 'branch'
                                ? 'Branch'
                                : 'Own Data'}
                            </span>
                          </td>

                          {/* Last Login */}
                          <td className="px-4 py-3 text-slate-500 text-[11px]">
                            {u.lastLogin ? new Date(u.lastLogin).toLocaleString() : 'Never'}
                          </td>

                          {/* Actions: View, Edit, Manage Access, Reset Password, Lock/Unlock, Activate/Deactivate */}
                          <td className="px-4 py-3 text-right">
                            <div className="flex items-center justify-end gap-1">
                              {/* Manage Access Button */}
                              <button
                                onClick={() => handleOpenManageAccess(u)}
                                className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg text-[11px] font-bold transition-colors cursor-pointer flex items-center gap-1"
                                title="Manage Granular Module Permissions & Scope"
                              >
                                <Shield className="w-3 h-3" />
                                Manage Access
                              </button>

                              {/* Reset Password Button */}
                              <button
                                onClick={() => handleResetPassword(u)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-amber-600 hover:bg-amber-50 transition-colors cursor-pointer"
                                title="Reset Password to 1234"
                              >
                                <Key className="w-3.5 h-3.5" />
                              </button>

                              {/* Lock / Unlock */}
                              {isLocked ? (
                                <button
                                  onClick={() => handleToggleStatus(u, 'unlock')}
                                  className="p-1.5 rounded-lg text-rose-500 hover:text-emerald-600 hover:bg-emerald-50 transition-colors cursor-pointer"
                                  title="Unlock Account"
                                >
                                  <Unlock className="w-3.5 h-3.5" />
                                </button>
                              ) : (
                                <button
                                  onClick={() => handleToggleStatus(u, 'lock')}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                                  title="Lock Account"
                                >
                                  <Lock className="w-3.5 h-3.5" />
                                </button>
                              )}

                              {/* Activate / Deactivate */}
                              {isInactive ? (
                                <button
                                  onClick={() => handleToggleStatus(u, 'activate')}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 transition-colors cursor-pointer"
                                  title="Activate Account"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                </button>
                              ) : (
                                <button
                                  onClick={() => handleToggleStatus(u, 'deactivate')}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                                  title="Deactivate Account"
                                >
                                  <UserX className="w-3.5 h-3.5" />
                                </button>
                              )}

                              {/* Edit Profile */}
                              <button
                                onClick={() => {
                                  setEditingUserId(u._id || u.id);
                                  setUserFormData({
                                    name: u.name,
                                    username: u.username,
                                    email: u.email,
                                    password: '',
                                    role: u.role,
                                    department: u.department || 'General',
                                    designation: u.designation || 'Staff',
                                    employeeId: u.employeeId || '',
                                    branch: u.branch || 'Main Medical Campus',
                                    accessLevel: u.accessLevel || 'department',
                                  });
                                  setShowUserModal(true);
                                }}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                                title="Edit Profile Details"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>

                              {/* Delete */}
                              <button
                                onClick={() => handleDeleteUser(u)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                                title="Delete User"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Access Requests Enterprise Workflow */}
      {activeTab === 'requests' && (
        <div className="space-y-4">
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">Module Access Requests</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Staff submissions for module permissions and temporary access approval.
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-4 py-3">Staff Name</th>
                  <th className="px-4 py-3">Department & Role</th>
                  <th className="px-4 py-3">Target Module</th>
                  <th className="px-4 py-3">Requested Actions</th>
                  <th className="px-4 py-3">Reason / Justification</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {accessRequests.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-12 text-slate-400">
                      No access requests pending.
                    </td>
                  </tr>
                ) : (
                  accessRequests.map((req) => (
                    <tr key={req._id || req.id} className="hover:bg-slate-50/80">
                      <td className="px-4 py-3 font-bold text-slate-900">{req.userName}</td>
                      <td className="px-4 py-3 text-slate-600">{req.department} · {req.userRole}</td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-bold border border-blue-200 uppercase text-[10px]">
                          {req.module}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {req.requestedPermissions?.map((p) => (
                            <span key={p} className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px]">
                              {p}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-600 max-w-xs truncate">{req.reason}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            req.status === 'approved'
                              ? 'bg-emerald-100 text-emerald-800'
                              : req.status === 'rejected'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {req.status.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {req.status === 'pending' ? (
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleApproveRequest(req)}
                              className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-[11px] font-bold cursor-pointer transition-colors"
                            >
                              Approve & Grant
                            </button>
                            <button
                              onClick={() => handleRejectRequest(req)}
                              className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg text-[11px] font-bold cursor-pointer transition-colors"
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400">Processed by {req.reviewedBy}</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: Security & Password Policies */}
      {activeTab === 'security' && (
        <form onSubmit={handleSaveSettings} className="space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-6">
            <div>
              <h3 className="text-base font-bold text-slate-900">Hospital Security & Password Governance</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Configure default password enforcement, lockout thresholds, and session longevity.
              </p>
            </div>

            {settingsMsg && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{settingsMsg}</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
              {/* Force Default Password Change (Section 3 Requirement) */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-bold text-slate-900">Force Default Password Change</h4>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Forces newly created users or users on default password "1234" to change password on first login.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.forceDefaultPasswordChange}
                    onChange={(e) =>
                      setSettings({ ...settings, forceDefaultPasswordChange: e.target.checked })
                    }
                    className="w-5 h-5 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                  />
                </div>
              </div>

              {/* Allow Temporary Access */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-bold text-slate-900">Allow Temporary Access Grants</h4>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Enables date-bounded permissions that automatically expire on a specified date.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.allowTemporaryAccess}
                    onChange={(e) =>
                      setSettings({ ...settings, allowTemporaryAccess: e.target.checked })
                    }
                    className="w-5 h-5 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                  />
                </div>
              </div>

              {/* Max Failed Attempts */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                <label className="block text-xs font-bold text-slate-900">
                  Account Lockout Threshold (Failed Logins)
                </label>
                <input
                  type="number"
                  min="3"
                  max="10"
                  value={settings.maxFailedLoginAttempts}
                  onChange={(e) =>
                    setSettings({ ...settings, maxFailedLoginAttempts: parseInt(e.target.value) || 5 })
                  }
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900"
                />
                <p className="text-[11px] text-slate-500">
                  Account status will be set to "locked" after {settings.maxFailedLoginAttempts} consecutive failed attempts.
                </p>
              </div>

              {/* Lockout Duration */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                <label className="block text-xs font-bold text-slate-900">
                  Lockout Duration (Minutes)
                </label>
                <input
                  type="number"
                  min="5"
                  max="120"
                  value={settings.lockoutDurationMinutes}
                  onChange={(e) =>
                    setSettings({ ...settings, lockoutDurationMinutes: parseInt(e.target.value) || 15 })
                  }
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900"
                />
                <p className="text-[11px] text-slate-500">
                  Auto-unlocks locked accounts after {settings.lockoutDurationMinutes} minutes (or Super Admin can manually unlock).
                </p>
              </div>
            </div>

            <div className="flex justify-end pt-4 border-t border-slate-200">
              <button
                type="submit"
                disabled={savingSettings}
                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-600/30 flex items-center gap-2 cursor-pointer transition-all disabled:opacity-50"
              >
                {savingSettings ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-4 h-4" />
                )}
                Save Security Settings
              </button>
            </div>
          </div>
        </form>
      )}

      {/* TAB 4: Real Audit Trail Logs */}
      {activeTab === 'audit' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-200/80 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">ERP Security & Authentication Audit Trail</h3>
              <p className="text-xs text-slate-500">
                Immutable chronological log of all sign-ins, failed attempts, privilege grants, and password changes.
              </p>
            </div>
            <button
              onClick={loadData}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
            >
              Refresh Logs
            </button>
          </div>

          <div className="overflow-x-auto max-h-[600px]">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 sticky top-0 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">User & Role</th>
                  <th className="px-4 py-3">Action Event</th>
                  <th className="px-4 py-3">Module</th>
                  <th className="px-4 py-3">Audit Details</th>
                  <th className="px-4 py-3">IP Address</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {auditLogs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-12 text-slate-400">
                      No audit trail records found.
                    </td>
                  </tr>
                ) : (
                  auditLogs.map((log) => (
                    <tr key={log._id || log.timestamp} className="hover:bg-slate-50/80 font-mono text-[11px]">
                      <td className="px-4 py-3 text-slate-500 whitespace-nowrap">
                        {new Date(log.timestamp).toLocaleString()}
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-bold text-slate-900">{log.username}</span>
                        {log.userRole && (
                          <span className="ml-1 text-[10px] text-slate-500">({log.userRole})</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            log.action.includes('LOGIN')
                              ? 'bg-blue-100 text-blue-800'
                              : log.action.includes('PASSWORD')
                              ? 'bg-amber-100 text-amber-800'
                              : log.action.includes('PERMISSIONS') || log.action.includes('ACCESS')
                              ? 'bg-purple-100 text-purple-800'
                              : log.action.includes('DELETE') || log.action.includes('LOCKED')
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {log.action}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{log.module}</td>
                      <td className="px-4 py-3 text-slate-800 font-sans text-xs">{log.details}</td>
                      <td className="px-4 py-3 text-slate-500">{log.ip}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MANAGE ACCESS GRANULAR MODAL (Section 8 & 9 Requirement) */}
      {selectedUser && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
            {/* Modal Header */}
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold">
                  <Shield className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold">Manage Granular Access & Permissions</h3>
                  <p className="text-xs text-slate-300">
                    User: <strong className="text-white">{selectedUser.name}</strong> (@{selectedUser.username}) · Employee ID: {selectedUser.employeeId} · Dept: {selectedUser.department} · Role: {selectedUser.role}
                  </p>
                </div>
              </div>

              <button
                onClick={() => setSelectedUser(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {accessSuccessMsg && (
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{accessSuccessMsg}</span>
                </div>
              )}

              {/* 1. DATA-LEVEL ACCESS (Section 10 Requirement) */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-bold text-slate-900">Data-Level Scope & Visibility</h4>
                    <p className="text-[11px] text-slate-500">
                      Controls which records the user can access across the hospital database.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                  {[
                    { id: 'own', label: 'Own Data', desc: 'My Attendance, Leaves, Salary & ID Card' },
                    { id: 'department', label: 'Department Data', desc: 'Only department records' },
                    { id: 'branch', label: 'Branch Data', desc: 'Only assigned hospital branch' },
                    { id: 'all', label: 'All Data', desc: 'Global hospital-wide records' },
                  ].map((level) => (
                    <button
                      key={level.id}
                      type="button"
                      onClick={() => setAccessLevel(level.id as any)}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        accessLevel === level.id
                          ? 'bg-blue-50 border-blue-500 text-blue-900 ring-2 ring-blue-500/20'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <p className="font-bold text-xs">{level.label}</p>
                      <p className="text-[10px] text-slate-500 mt-0.5">{level.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* 2. TEMPORARY ACCESS (Section 11 Requirement) */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-amber-600" />
                    <h4 className="text-xs font-bold text-slate-900">Temporary Access Grant (Time-Bounded)</h4>
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={enableTemporaryAccess}
                      onChange={(e) => setEnableTemporaryAccess(e.target.checked)}
                      className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500"
                    />
                    <span>Enable Temporary Access</span>
                  </label>
                </div>

                {enableTemporaryAccess && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-200">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">Target Module</label>
                      <select
                        value={tempModule}
                        onChange={(e) => setTempModule(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs"
                      >
                        {ALL_ERP_MODULES.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">Valid From</label>
                      <input
                        type="date"
                        value={tempValidFrom}
                        onChange={(e) => setTempValidFrom(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">Valid Until (Expiry Date)</label>
                      <input
                        type="date"
                        value={tempValidTo}
                        onChange={(e) => setTempValidTo(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs"
                      />
                    </div>

                    <div className="sm:col-span-3">
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">Reason / Authorization Note</label>
                      <input
                        type="text"
                        placeholder="e.g. Temporary coverage for maternity leave or interim inventory audit"
                        value={tempNote}
                        onChange={(e) => setTempNote(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* 3. GRANULAR MODULE & ACTION PERMISSIONS (Section 6, 8, 9 Requirement) */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">Detailed Module Permission Matrix</h4>
                    <p className="text-xs text-slate-500">
                      Configure granular action privileges (View, Create, Edit, Delete, Approve, Export, etc.) for each hospital module.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const fullMap: Record<string, ModulePermissionActions> = {};
                        ALL_ERP_MODULES.forEach((m) => {
                          const perms: ModulePermissionActions = {};
                          ALL_ACTION_PERMISSIONS.forEach((act) => {
                            perms[act.id as keyof ModulePermissionActions] = true;
                          });
                          fullMap[m.id] = perms;
                        });
                        setModulePermissions(fullMap);
                      }}
                      className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[11px] font-bold transition-colors cursor-pointer"
                    >
                      Grant All Modules
                    </button>
                    <button
                      type="button"
                      onClick={() => setModulePermissions({})}
                      className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[11px] font-bold transition-colors cursor-pointer"
                    >
                      Revoke All
                    </button>
                  </div>
                </div>

                {/* Modules Accordion / List */}
                <div className="space-y-3">
                  {ALL_ERP_MODULES.map((module) => {
                    const modPerms = modulePermissions[module.id] || {};
                    const hasAnyAction = Object.values(modPerms).some(Boolean);

                    return (
                      <div
                        key={module.id}
                        className={`rounded-xl border transition-all ${
                          hasAnyAction ? 'bg-white border-blue-200 shadow-xs' : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        <div className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100">
                          <div className="flex items-start gap-2.5">
                            <input
                              type="checkbox"
                              checked={hasAnyAction}
                              onChange={(e) => handleToggleModuleAll(module.id, e.target.checked)}
                              className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 mt-0.5 cursor-pointer"
                            />
                            <div>
                              <h5 className="text-xs font-bold text-slate-900">{module.label}</h5>
                              <p className="text-[11px] text-slate-500">{module.desc}</p>
                            </div>
                          </div>

                          <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600 uppercase w-max">
                            {hasAnyAction ? 'MODULE ENABLED' : 'NO ACCESS'}
                          </span>
                        </div>

                        {/* Granular Action Checkboxes */}
                        <div className="p-3 bg-slate-50/50 grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2">
                          {ALL_ACTION_PERMISSIONS.map((action) => {
                            const isChecked = Boolean(modPerms[action.id as keyof ModulePermissionActions]);

                            return (
                              <label
                                key={action.id}
                                className={`flex items-center gap-1.5 p-1.5 rounded-lg border text-[11px] font-medium cursor-pointer transition-colors ${
                                  isChecked
                                    ? 'bg-blue-50 border-blue-300 text-blue-900 font-bold'
                                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() =>
                                    handleToggleModuleAction(
                                      module.id,
                                      action.id as keyof ModulePermissionActions
                                    )
                                  }
                                  className="w-3.5 h-3.5 rounded text-blue-600 focus:ring-blue-500"
                                />
                                <span>{action.label}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
              <p className="text-xs text-slate-500">
                Super Admin Master RBAC Control · Live MongoDB sync
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedUser(null)}
                  className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveAccess}
                  disabled={savingAccess}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-600/30 flex items-center gap-2 cursor-pointer transition-all disabled:opacity-50"
                >
                  {savingAccess ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4" />
                  )}
                  Save & Apply Permissions
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CREATE / EDIT USER MODAL */}
      {showUserModal && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 text-slate-900">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900">
                {editingUserId ? 'Edit User Profile & Designation' : 'Provision New Staff / User Account'}
              </h3>
              <button
                onClick={() => setShowUserModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveUserForm} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Full Legal Name *</label>
                <input
                  type="text"
                  required
                  value={userFormData.name}
                  onChange={(e) => setUserFormData({ ...userFormData, name: e.target.value })}
                  placeholder="e.g. Dr. Rahim Ahmed, MD"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Username *</label>
                  <input
                    type="text"
                    required
                    disabled={!!editingUserId}
                    value={userFormData.username}
                    onChange={(e) => setUserFormData({ ...userFormData, username: e.target.value })}
                    placeholder="e.g. dr.rahim"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono disabled:opacity-60"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Employee ID</label>
                  <input
                    type="text"
                    value={userFormData.employeeId}
                    onChange={(e) => setUserFormData({ ...userFormData, employeeId: e.target.value })}
                    placeholder="e.g. EMP-108"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Official Hospital Email *</label>
                <input
                  type="email"
                  required
                  value={userFormData.email}
                  onChange={(e) => setUserFormData({ ...userFormData, email: e.target.value })}
                  placeholder="e.g. rahim.ahmed@smartcare.hospital"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              {!editingUserId && (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Initial Password (Default: 1234)
                  </label>
                  <input
                    type="text"
                    value={userFormData.password}
                    onChange={(e) => setUserFormData({ ...userFormData, password: e.target.value })}
                    placeholder="1234"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Primary Role *</label>
                  <select
                    value={userFormData.role}
                    onChange={(e) => setUserFormData({ ...userFormData, role: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium"
                  >
                    <option value="Super Admin">Super Admin</option>
                    <option value="Admin">Admin</option>
                    <option value="Doctor">Doctor</option>
                    <option value="HR Admin">HR Admin</option>
                    <option value="IT Admin">IT Admin</option>
                    <option value="Employee">Employee</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Data Access Level</label>
                  <select
                    value={userFormData.accessLevel}
                    onChange={(e) => setUserFormData({ ...userFormData, accessLevel: e.target.value as any })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium"
                  >
                    <option value="all">All Data</option>
                    <option value="department">Department Data</option>
                    <option value="branch">Branch Data</option>
                    <option value="own">Own Data</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Department</label>
                  <input
                    type="text"
                    value={userFormData.department}
                    onChange={(e) => setUserFormData({ ...userFormData, department: e.target.value })}
                    placeholder="e.g. Cardiology"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Designation</label>
                  <input
                    type="text"
                    value={userFormData.designation}
                    onChange={(e) => setUserFormData({ ...userFormData, designation: e.target.value })}
                    placeholder="e.g. Consultant Physician"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowUserModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold shadow-md shadow-blue-600/30"
                >
                  {editingUserId ? 'Save Changes' : 'Create User Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
