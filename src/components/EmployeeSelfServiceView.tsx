import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { Attendance, LeaveRequest, PayrollRecord, Employee } from '../types';
import {
  User,
  Clock,
  Calendar,
  DollarSign,
  CreditCard,
  FileText,
  Lock,
  CheckCircle2,
  AlertCircle,
  QrCode,
  Download,
  Printer,
  ChevronRight,
  ShieldCheck,
  Building2,
  Phone,
  Mail,
  MapPin,
  Heart,
  Send,
  Timer,
  Play,
  Square,
  Sparkles,
} from 'lucide-react';

export const EmployeeSelfServiceView: React.FC = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'profile' | 'attendance' | 'leaves' | 'payslips' | 'idcard' | 'security'>('profile');
  const [employeeProfile, setEmployeeProfile] = useState<Employee | null>(null);
  const [todayAttendance, setTodayAttendance] = useState<Attendance | null>(null);
  const [attendanceHistory, setAttendanceHistory] = useState<Attendance[]>([]);
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [payslips, setPayslips] = useState<PayrollRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Leave Form
  const [leaveType, setLeaveType] = useState<'casual' | 'sick' | 'annual' | 'maternity' | 'special'>('casual');
  const [leaveStartDate, setLeaveStartDate] = useState('');
  const [leaveEndDate, setLeaveEndDate] = useState('');
  const [leaveReason, setLeaveReason] = useState('');
  const [submittingLeave, setSubmittingLeave] = useState(false);

  // Change Password
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPass, setChangingPass] = useState(false);

  // Live Timer for Working shift
  const [liveShiftSeconds, setLiveShiftSeconds] = useState(0);

  const empId = user?.username ? (user.username.startsWith('emp') || user.username.startsWith('dr') ? 'EMP-2026-001' : 'EMP-2026-002') : 'EMP-2026-001';

  const loadData = async () => {
    setLoading(true);
    try {
      // 1. Fetch employee record
      const employees = await api.getEmployees();
      if (Array.isArray(employees)) {
        const matched = employees.find((e) => e.email === user?.email || e.name === user?.name || e.employeeId === empId) || employees[0];
        if (matched) setEmployeeProfile(matched);
      }

      // 2. Fetch today's attendance
      const todayAtt = await api.getMyAttendanceToday(empId);
      setTodayAttendance(todayAtt);

      // 3. Fetch attendance history
      const attHistory = await api.getAttendance({ employeeId: empId });
      if (Array.isArray(attHistory)) setAttendanceHistory(attHistory);

      // 4. Fetch leaves
      const leavesData = await api.getLeaves();
      if (Array.isArray(leavesData)) {
        setLeaves(leavesData.filter((l) => l.employeeId === empId || l.employeeName === user?.name));
      }

      // 5. Fetch payslips
      const payrollData = await api.getPayroll();
      if (Array.isArray(payrollData)) {
        setPayslips(payrollData.filter((p) => p.employeeId === empId || p.employeeName === user?.name));
      }
    } catch (err: any) {
      console.error('Error loading employee self service data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user]);

  // Check-In Action
  const handleCheckIn = async () => {
    setMessage(null);
    try {
      const now = new Date().toTimeString().split(' ')[0].substring(0, 5);
      const res = await api.checkInAttendance({
        employeeId: employeeProfile?.employeeId || empId,
        checkInTime: now,
      });
      setTodayAttendance(res);
      setMessage({ type: 'success', text: `Successfully checked in at ${now}. Welcome to your shift!` });
      loadData();
    } catch (err: any) {
      setMessage({ type: 'error', text: err?.message || 'Check-in failed.' });
    }
  };

  // Check-Out Action
  const handleCheckOut = async () => {
    setMessage(null);
    try {
      const now = new Date().toTimeString().split(' ')[0].substring(0, 5);
      const res = await api.checkOutAttendance({
        employeeId: employeeProfile?.employeeId || empId,
        checkOutTime: now,
      });
      setTodayAttendance(res);
      setMessage({ type: 'success', text: `Successfully checked out at ${now}. Shift hours recorded.` });
      loadData();
    } catch (err: any) {
      setMessage({ type: 'error', text: err?.message || 'Check-out failed.' });
    }
  };

  // Apply Leave
  const handleApplyLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leaveStartDate || !leaveEndDate || !leaveReason) {
      setMessage({ type: 'error', text: 'Please complete all leave application fields.' });
      return;
    }

    setSubmittingLeave(true);
    setMessage(null);
    try {
      const start = new Date(leaveStartDate);
      const end = new Date(leaveEndDate);
      const diffDays = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1);

      await api.applyLeave({
        employeeId: employeeProfile?.employeeId || empId,
        employeeName: user?.name || 'Staff Member',
        department: user?.department || 'General',
        leaveType,
        startDate: leaveStartDate,
        endDate: leaveEndDate,
        totalDays: diffDays,
        reason: leaveReason,
      });

      setMessage({ type: 'success', text: 'Leave application submitted to HR for approval.' });
      setLeaveStartDate('');
      setLeaveEndDate('');
      setLeaveReason('');
      loadData();
    } catch (err: any) {
      setMessage({ type: 'error', text: err?.message || 'Failed to submit leave.' });
    } finally {
      setSubmittingLeave(false);
    }
  };

  // Change Password
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setMessage({ type: 'error', text: 'New passwords do not match.' });
      return;
    }
    if (newPassword.length < 6) {
      setMessage({ type: 'error', text: 'Password must be at least 6 characters.' });
      return;
    }

    setChangingPass(true);
    setMessage(null);
    try {
      await api.changePassword(currentPassword, newPassword);
      setMessage({ type: 'success', text: 'Your password has been securely updated.' });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      setMessage({ type: 'error', text: err?.message || 'Password update failed. Verify current password.' });
    } finally {
      setChangingPass(false);
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Top Header Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white flex items-center justify-center text-xl font-bold shadow-md shadow-blue-500/20">
            {user?.name ? user.name.charAt(0) : 'U'}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-extrabold text-slate-900">{user?.name || 'Staff Member'}</h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                {user?.role || 'Staff Employee'}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1 flex items-center gap-2">
              <span>Department: <strong className="text-slate-700">{user?.department || 'Medical Staff'}</strong></span>
              <span>•</span>
              <span>Employee ID: <strong className="text-slate-700">{employeeProfile?.employeeId || empId}</strong></span>
              <span>•</span>
              <span className="text-emerald-600 font-medium flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                Active Staff
              </span>
            </p>
          </div>
        </div>

        {/* Live Attendance Clock-In Widget */}
        <div className="flex items-center gap-3 bg-slate-50 border border-slate-200/80 p-3 rounded-xl">
          <div className="text-right">
            <p className="text-[11px] font-semibold text-slate-500">Today's Attendance Status</p>
            <p className="text-xs font-bold text-slate-900">
              {todayAttendance ? (
                todayAttendance.checkOut ? (
                  <span className="text-slate-600">Shift Completed ({todayAttendance.workingHours} hrs)</span>
                ) : (
                  <span className="text-emerald-600">Checked In at {todayAttendance.checkIn}</span>
                )
              ) : (
                <span className="text-amber-600">Not Checked In Yet</span>
              )}
            </p>
          </div>

          {!todayAttendance ? (
            <button
              onClick={handleCheckIn}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-600/20 flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              Check In
            </button>
          ) : !todayAttendance.checkOut ? (
            <button
              onClick={handleCheckOut}
              className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-bold shadow-md shadow-rose-600/20 flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              Check Out
            </button>
          ) : (
            <div className="px-3 py-1.5 bg-slate-200 text-slate-600 rounded-lg text-xs font-semibold">
              Shift Ended
            </div>
          )}
        </div>
      </div>

      {/* Global Feedback Alert */}
      {message && (
        <div
          className={`p-4 rounded-xl text-xs font-medium flex items-center justify-between border ${
            message.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <div className="flex items-center gap-2">
            {message.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>{message.text}</span>
          </div>
          <button
            onClick={() => setMessage(null)}
            className="text-slate-400 hover:text-slate-600 font-bold ml-4 cursor-pointer"
          >
            ×
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex items-center gap-1 border-b border-slate-200 bg-white px-3 py-1.5 rounded-xl shadow-xs overflow-x-auto">
        {[
          { id: 'profile', label: 'My Profile', icon: User },
          { id: 'attendance', label: 'My Attendance', icon: Clock },
          { id: 'leaves', label: 'My Leaves', icon: Calendar },
          { id: 'payslips', label: 'My Salary & Payslips', icon: DollarSign },
          { id: 'idcard', label: 'My Staff ID Card', icon: CreditCard },
          { id: 'security', label: 'Security & Password', icon: Lock },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/30'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab 1: My Profile */}
      {activeTab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-6">
            <div>
              <h3 className="text-base font-bold text-slate-900">Personal & Employment Details</h3>
              <p className="text-xs text-slate-500">Centralized HRMS employee record</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-slate-400 font-medium">Full Legal Name</span>
                <p className="font-bold text-slate-900 text-sm mt-0.5">{employeeProfile?.name || user?.name}</p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-slate-400 font-medium">Employee Code</span>
                <p className="font-bold text-blue-700 text-sm mt-0.5 font-mono">{employeeProfile?.employeeId || empId}</p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-slate-400 font-medium">Official Hospital Email</span>
                <p className="font-bold text-slate-900 text-sm mt-0.5">{employeeProfile?.email || user?.email}</p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-slate-400 font-medium">Contact Phone</span>
                <p className="font-bold text-slate-900 text-sm mt-0.5">{employeeProfile?.phone || '+1 (555) 301-4455'}</p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-slate-400 font-medium">Assigned Department</span>
                <p className="font-bold text-slate-900 text-sm mt-0.5">{employeeProfile?.department || user?.department}</p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-slate-400 font-medium">Designation / Title</span>
                <p className="font-bold text-slate-900 text-sm mt-0.5">{employeeProfile?.designation || user?.role}</p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-slate-400 font-medium">Date of Joining</span>
                <p className="font-bold text-slate-900 text-sm mt-0.5">{employeeProfile?.joiningDate || '2021-03-01'}</p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-slate-400 font-medium">Employment Type</span>
                <p className="font-bold text-slate-900 text-sm mt-0.5 capitalize">{employeeProfile?.employmentType || 'Full-Time'}</p>
              </div>
            </div>

            {/* Bank Information */}
            <div className="pt-4 border-t border-slate-100">
              <h4 className="text-xs font-bold text-slate-900 mb-3">Payroll & Bank Disbursement Details</h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-slate-400">Bank Name</span>
                  <p className="font-semibold text-slate-900 mt-0.5">{employeeProfile?.bankAccount?.bankName || 'City International Bank'}</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-slate-400">Account Number</span>
                  <p className="font-mono font-semibold text-slate-900 mt-0.5">{employeeProfile?.bankAccount?.accountNumber || '••••••••8201'}</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-slate-400">Branch</span>
                  <p className="font-semibold text-slate-900 mt-0.5">{employeeProfile?.bankAccount?.branchName || 'Downtown Plaza Branch'}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Emergency Contact & Leave Balance Overview */}
          <div className="space-y-6">
            {/* Leave Balance Card */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-4">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-blue-600" />
                Annual Leave Balances
              </h3>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-3 rounded-xl bg-blue-50 border border-blue-100">
                  <span className="text-[11px] font-semibold text-blue-700">Casual</span>
                  <p className="text-xl font-extrabold text-blue-900 mt-1">
                    {employeeProfile?.leaveBalance?.casual ?? 10}
                  </p>
                  <span className="text-[10px] text-blue-600">days left</span>
                </div>
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-100">
                  <span className="text-[11px] font-semibold text-emerald-700">Sick</span>
                  <p className="text-xl font-extrabold text-emerald-900 mt-1">
                    {employeeProfile?.leaveBalance?.sick ?? 14}
                  </p>
                  <span className="text-[10px] text-emerald-600">days left</span>
                </div>
                <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-100">
                  <span className="text-[11px] font-semibold text-indigo-700">Annual</span>
                  <p className="text-xl font-extrabold text-indigo-900 mt-1">
                    {employeeProfile?.leaveBalance?.annual ?? 18}
                  </p>
                  <span className="text-[10px] text-indigo-600">days left</span>
                </div>
              </div>
              <button
                onClick={() => setActiveTab('leaves')}
                className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition-colors cursor-pointer"
              >
                Apply for Leave
              </button>
            </div>

            {/* Emergency Contact */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Heart className="w-4 h-4 text-rose-600" />
                Emergency Contact
              </h3>
              <div className="text-xs space-y-2 text-slate-600">
                <p>
                  <strong>Name:</strong> {employeeProfile?.emergencyContact?.name || 'David Smith'}
                </p>
                <p>
                  <strong>Relationship:</strong> {employeeProfile?.emergencyContact?.relation || 'Spouse'}
                </p>
                <p>
                  <strong>Phone:</strong> {employeeProfile?.emergencyContact?.phone || '+1 (555) 301-4400'}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: My Attendance */}
      {activeTab === 'attendance' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
              <span className="text-xs font-semibold text-slate-500">This Month Present</span>
              <p className="text-2xl font-extrabold text-slate-900 mt-1">21 Days</p>
              <span className="text-[11px] text-emerald-600 font-medium">96.4% Compliance</span>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
              <span className="text-xs font-semibold text-slate-500">Late Days</span>
              <p className="text-2xl font-extrabold text-amber-600 mt-1">1 Day</p>
              <span className="text-[11px] text-slate-400">Total 12 late mins</span>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
              <span className="text-xs font-semibold text-slate-500">Overtime Recorded</span>
              <p className="text-2xl font-extrabold text-blue-600 mt-1">8.5 Hrs</p>
              <span className="text-[11px] text-blue-600 font-medium">Approved for payout</span>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
              <span className="text-xs font-semibold text-slate-500">Approved Leaves</span>
              <p className="text-2xl font-extrabold text-indigo-600 mt-1">2 Days</p>
              <span className="text-[11px] text-slate-400">Paid medical leave</span>
            </div>
          </div>

          {/* Attendance History Table */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Attendance Log History</h3>
                <p className="text-xs text-slate-500">Real-time biometric & web check-in logs</p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-100 text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Check In</th>
                    <th className="px-4 py-3">Check Out</th>
                    <th className="px-4 py-3">Work Hours</th>
                    <th className="px-4 py-3">Overtime</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {attendanceHistory.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="text-center py-8 text-slate-400">
                        No attendance history found.
                      </td>
                    </tr>
                  ) : (
                    attendanceHistory.map((att) => (
                      <tr key={att._id || att.date} className="hover:bg-slate-50/80">
                        <td className="px-4 py-3 font-semibold text-slate-900">{att.date}</td>
                        <td className="px-4 py-3 font-mono text-slate-700">{att.checkIn || '--:--'}</td>
                        <td className="px-4 py-3 font-mono text-slate-700">{att.checkOut || '--:--'}</td>
                        <td className="px-4 py-3 font-medium text-slate-800">{att.workingHours || 0} hrs</td>
                        <td className="px-4 py-3 text-blue-600 font-medium">{att.overtimeHours || 0} hrs</td>
                        <td className="px-4 py-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                              att.status === 'present'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : att.status === 'late'
                                ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                : 'bg-rose-50 text-rose-700 border border-rose-200'
                            }`}
                          >
                            {att.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-slate-500">{att.notes || 'Normal shift'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: My Leaves */}
      {activeTab === 'leaves' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Apply Form */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">Apply for Leave</h3>
              <p className="text-xs text-slate-500">Submit request for departmental approval</p>
            </div>

            <form onSubmit={handleApplyLeave} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Leave Category</label>
                <select
                  value={leaveType}
                  onChange={(e) => setLeaveType(e.target.value as any)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                >
                  <option value="casual">Casual Leave (Balance: {employeeProfile?.leaveBalance?.casual ?? 10})</option>
                  <option value="sick">Medical / Sick Leave (Balance: {employeeProfile?.leaveBalance?.sick ?? 14})</option>
                  <option value="annual">Annual Privilege Leave (Balance: {employeeProfile?.leaveBalance?.annual ?? 18})</option>
                  <option value="special">Special / Training Leave</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Start Date</label>
                  <input
                    type="date"
                    required
                    value={leaveStartDate}
                    onChange={(e) => setLeaveStartDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">End Date</label>
                  <input
                    type="date"
                    required
                    value={leaveEndDate}
                    onChange={(e) => setLeaveEndDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Reason for Leave</label>
                <textarea
                  rows={3}
                  required
                  value={leaveReason}
                  onChange={(e) => setLeaveReason(e.target.value)}
                  placeholder="Provide clinical hand-over notes or leave justification..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submittingLeave}
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold shadow-md shadow-blue-600/30 flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <Send className="w-4 h-4" />
                {submittingLeave ? 'Submitting...' : 'Submit Application'}
              </button>
            </form>
          </div>

          {/* Leave Application History */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">My Leave Applications</h3>
              <p className="text-xs text-slate-500">Status of requested leave applications</p>
            </div>

            <div className="divide-y divide-slate-100">
              {leaves.length === 0 ? (
                <div className="p-8 text-center text-slate-400 text-xs">
                  No leave applications submitted yet.
                </div>
              ) : (
                leaves.map((l) => (
                  <div key={l._id || l.leaveId} className="p-4 hover:bg-slate-50/80 flex items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 text-xs capitalize">{l.leaveType} Leave</span>
                        <span className="text-[11px] text-slate-500 font-mono">({l.totalDays} day{l.totalDays > 1 ? 's' : ''})</span>
                      </div>
                      <p className="text-[11px] text-slate-600 mt-1">
                        {l.startDate} to {l.endDate}
                      </p>
                      <p className="text-[11px] text-slate-400 italic mt-0.5">"{l.reason}"</p>
                    </div>

                    <div className="text-right shrink-0">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          l.status === 'approved'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : l.status === 'rejected'
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {l.status}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: My Salary & Payslips */}
      {activeTab === 'payslips' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
              <span className="text-xs font-semibold text-slate-500">Current Base Salary</span>
              <p className="text-2xl font-extrabold text-slate-900 mt-1 font-mono">
                ${(employeeProfile?.basicSalary || 95000).toLocaleString()}
              </p>
              <span className="text-[11px] text-slate-400">Monthly gross base</span>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
              <span className="text-xs font-semibold text-slate-500">Provident Fund Balance</span>
              <p className="text-2xl font-extrabold text-blue-600 mt-1 font-mono">$38,400</p>
              <span className="text-[11px] text-emerald-600 font-medium">8.3% compounding</span>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
              <span className="text-xs font-semibold text-slate-500">Tax Deductions (YTD)</span>
              <p className="text-2xl font-extrabold text-slate-700 mt-1 font-mono">$16,200</p>
              <span className="text-[11px] text-slate-400">IRS Compliant Tax Certificate</span>
            </div>
          </div>

          {/* Payslips Table */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Monthly Payslip Archive</h3>
                <p className="text-xs text-slate-500">Official digital payslips with QR security stamp</p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-100 text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="px-4 py-3">Month</th>
                    <th className="px-4 py-3">Gross Earnings</th>
                    <th className="px-4 py-3">Total Deductions</th>
                    <th className="px-4 py-3">Net Take-Home</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {payslips.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center py-8 text-slate-400">
                        No payslips generated for this account yet.
                      </td>
                    </tr>
                  ) : (
                    payslips.map((p) => (
                      <tr key={p._id || p.payrollId} className="hover:bg-slate-50/80">
                        <td className="px-4 py-3 font-bold text-slate-900">{p.month}</td>
                        <td className="px-4 py-3 font-mono text-emerald-700 font-medium">
                          +${(p.basicSalary + (p.allowances?.houseRent || 0)).toLocaleString()}
                        </td>
                        <td className="px-4 py-3 font-mono text-rose-700 font-medium">
                          -${(p.totalDeductions || 0).toLocaleString()}
                        </td>
                        <td className="px-4 py-3 font-mono font-extrabold text-blue-700 text-sm">
                          ${(p.netSalary || 0).toLocaleString()}
                        </td>
                        <td className="px-4 py-3">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            {p.paymentStatus || 'Approved'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={() => window.print()}
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-blue-50 text-slate-600 hover:text-blue-700 transition-colors inline-flex items-center gap-1 font-semibold cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            Print Payslip
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 5: My Staff ID Card (Front & Back Realistic Badge with QR) */}
      {activeTab === 'idcard' && (
        <div className="space-y-6">
          <div className="text-center max-w-lg mx-auto">
            <h3 className="text-lg font-bold text-slate-900">Hospital Staff Identification Card</h3>
            <p className="text-xs text-slate-500 mt-1">
              Official RFID-enabled medical credentials badge. Present for hospital security access.
            </p>
          </div>

          <div className="flex flex-col md:flex-row items-center justify-center gap-8 py-4">
            {/* Front of ID Badge */}
            <div className="w-80 h-[480px] bg-gradient-to-b from-slate-900 via-slate-800 to-blue-950 rounded-3xl shadow-2xl border-4 border-slate-700/60 p-6 flex flex-col justify-between text-white relative overflow-hidden">
              {/* Top Lanyard Slot */}
              <div className="w-16 h-3 bg-slate-950 rounded-full mx-auto border border-slate-700 shadow-inner mb-2" />

              {/* Hospital Header */}
              <div className="text-center">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-500/20 border border-blue-400/30 text-blue-300 text-[10px] font-black uppercase tracking-wider mb-1">
                  <Sparkles className="w-3 h-3 text-blue-400" />
                  Smart Care Hospital
                </div>
                <h4 className="text-xs font-semibold text-slate-300">Staff Identity Card</h4>
              </div>

              {/* Photo & Badge */}
              <div className="flex flex-col items-center my-2">
                <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 border-4 border-white/20 shadow-xl flex items-center justify-center text-3xl font-extrabold text-white">
                  {user?.name ? user.name.charAt(0) : 'U'}
                </div>
                <h3 className="text-base font-extrabold text-white mt-3 text-center tracking-tight">
                  {user?.name || 'Staff Member'}
                </h3>
                <p className="text-xs font-bold text-blue-400 uppercase tracking-wide text-center">
                  {user?.role || 'Medical Professional'}
                </p>
                <p className="text-[11px] text-slate-400 text-center mt-0.5">
                  Dept of {user?.department || 'Cardiology'}
                </p>
              </div>

              {/* ID Details Grid */}
              <div className="bg-slate-950/60 rounded-xl p-3 border border-slate-800 grid grid-cols-2 gap-2 text-[10px]">
                <div>
                  <span className="text-slate-500 uppercase font-semibold">Staff ID</span>
                  <p className="font-mono font-bold text-slate-200 text-xs">{employeeProfile?.employeeId || empId}</p>
                </div>
                <div>
                  <span className="text-slate-500 uppercase font-semibold">Blood Group</span>
                  <p className="font-bold text-rose-400 text-xs">O+ Positive</p>
                </div>
                <div>
                  <span className="text-slate-500 uppercase font-semibold">Valid Until</span>
                  <p className="font-bold text-slate-200">Dec 2028</p>
                </div>
                <div>
                  <span className="text-slate-500 uppercase font-semibold">Emergency</span>
                  <p className="font-bold text-slate-200">EXT #991</p>
                </div>
              </div>

              {/* Barcode & Security Strip */}
              <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[10px] text-slate-500">
                <div className="font-mono tracking-widest text-[9px]">||||||| | |||| | ||||||</div>
                <span className="text-emerald-400 font-semibold flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  VERIFIED
                </span>
              </div>
            </div>

            {/* Back of ID Badge */}
            <div className="w-80 h-[480px] bg-slate-900 rounded-3xl shadow-2xl border-4 border-slate-700/60 p-6 flex flex-col justify-between text-white relative">
              {/* Lanyard slot */}
              <div className="w-16 h-3 bg-slate-950 rounded-full mx-auto border border-slate-700 shadow-inner mb-2" />

              <div className="text-center">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">Terms & Access Policy</h4>
                <p className="text-[10px] text-slate-400 mt-1 leading-relaxed">
                  This card is the property of SmartCare Hospital. If found, please return to Hospital Security or call +1 (555) 900-1122.
                </p>
              </div>

              {/* QR Code */}
              <div className="flex flex-col items-center my-3">
                <div className="p-3 rounded-2xl bg-white text-slate-900 shadow-lg">
                  <QrCode className="w-24 h-24" />
                </div>
                <span className="text-[9px] font-mono text-slate-400 mt-2">
                  SCAN TO VERIFY CREDENTIALS
                </span>
              </div>

              {/* Emergency Contact on Back */}
              <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 text-[10px] space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Central Security:</span>
                  <span className="font-mono text-slate-300">Room 102 - Ground Wing</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Auth Code:</span>
                  <span className="font-mono text-blue-400 font-bold">SCH-2026-X89</span>
                </div>
              </div>

              <div className="text-center pt-2 border-t border-slate-800 text-[9px] text-slate-500">
                Authorized Signature: Medical Superintendent
              </div>
            </div>
          </div>

          <div className="flex justify-center gap-3">
            <button
              onClick={() => window.print()}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-600/30 flex items-center gap-2 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Print Official Staff Badge
            </button>
          </div>
        </div>
      )}

      {/* Tab 6: Security & Change Password */}
      {activeTab === 'security' && (
        <div className="max-w-xl mx-auto bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-6">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Lock className="w-4 h-4 text-blue-600" />
              Security & Password Management
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Ensure your account maintains a strong, unique password.
            </p>
          </div>

          <form onSubmit={handleChangePassword} className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Current Password</label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter current password"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">New Password</label>
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Confirm New Password</label>
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={changingPass}
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold shadow-md shadow-blue-600/30 transition-colors cursor-pointer"
            >
              {changingPass ? 'Updating Security Credentials...' : 'Update Password'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
