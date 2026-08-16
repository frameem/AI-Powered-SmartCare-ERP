import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Employee, Attendance, LeaveRequest } from '../types';
import {
  UserCog,
  Clock,
  CalendarDays,
  UserPlus,
  CheckCircle2,
  XCircle,
  Search,
  Filter,
  Plus,
  X,
} from 'lucide-react';

export const HrmView: React.FC = () => {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'employees' | 'attendance' | 'leaves'>('employees');

  // New Employee Modal
  const [showAddEmpModal, setShowAddEmpModal] = useState(false);
  const [newEmp, setNewEmp] = useState<Partial<Employee>>({
    name: '',
    phone: '',
    email: '',
    NID: '',
    dateOfBirth: '1990-01-01',
    address: 'Hospital Staff Quarters',
    department: 'Cardiology',
    designation: 'Staff Physician',
    joiningDate: new Date().toISOString().split('T')[0],
    employmentType: 'full-time',
    basicSalary: 6500,
    bankAccount: {
      bankName: 'City Healthcare Bank',
      accountNumber: '9988776655',
      branchName: 'Main Medical Center',
    },
    emergencyContact: {
      name: 'Jane Doe',
      relation: 'Spouse',
      phone: '+1 (555) 999-8888',
    },
    leaveBalance: {
      casual: 12,
      sick: 10,
      annual: 15,
    },
  });

  // Attendance Clock-in State
  const [selectedEmpId, setSelectedEmpId] = useState('');
  const [clockInTime, setClockInTime] = useState('08:00');
  const [clockOutTime, setClockOutTime] = useState('16:00');
  const [attStatus, setAttStatus] = useState<'present' | 'absent' | 'late' | 'half-day'>('present');
  const [overtime, setOvertime] = useState(0);

  // Leave Request Modal
  const [showLeaveModal, setShowLeaveModal] = useState(false);
  const [leaveEmpId, setLeaveEmpId] = useState('');
  const [leaveType, setLeaveType] = useState<'casual' | 'sick' | 'annual'>('casual');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [leaveDays, setLeaveDays] = useState(1);
  const [leaveReason, setLeaveReason] = useState('Family medical requirement');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [emps, atts, lvs] = await Promise.all([
        api.getEmployees(),
        api.getAttendance(),
        api.getLeaves(),
      ]);
      const eList = Array.isArray(emps) ? emps : (emps as any)?.data || [];
      setEmployees(eList);
      setAttendance(Array.isArray(atts) ? atts : (atts as any)?.data || []);
      setLeaves(Array.isArray(lvs) ? lvs : (lvs as any)?.data || []);
      if (eList.length > 0) {
        setSelectedEmpId(eList[0].employeeId);
        setLeaveEmpId(eList[0].employeeId);
      }
    } catch (error) {
      console.error('Error loading HRM data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRecordAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    const emp = employees.find((e) => e.employeeId === selectedEmpId);
    if (!emp) return;

    try {
      const rec = await api.recordAttendance({
        employeeId: emp.employeeId,
        employeeName: emp.name,
        department: emp.department,
        date: new Date().toISOString().split('T')[0],
        clockIn: clockInTime,
        clockOut: clockOutTime,
        status: attStatus,
        overtimeHours: overtime,
      });

      setAttendance([rec, ...attendance]);
      alert(`Attendance recorded for ${emp.name}!`);
    } catch (error: any) {
      alert(error.message || 'Error recording attendance');
    }
  };

  const handleApplyLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    const emp = employees.find((e) => e.employeeId === leaveEmpId);
    if (!emp) return;

    try {
      const newLv = await api.applyLeave({
        employeeId: emp.employeeId,
        employeeName: emp.name,
        department: emp.department,
        leaveType,
        startDate,
        endDate,
        totalDays: leaveDays,
        reason: leaveReason,
      });

      setLeaves([newLv, ...leaves]);
      setShowLeaveModal(false);
      alert('Leave application submitted for approval!');
    } catch (error: any) {
      alert(error.message || 'Failed to submit leave');
    }
  };

  const handleReviewLeave = async (leaveId: string, status: 'approved' | 'rejected') => {
    try {
      const updated = await api.reviewLeave(leaveId, status, 'Reviewed by HR Administrator');
      setLeaves(leaves.map((l) => (l._id === updated._id ? updated : l)));
      alert(`Leave request marked as ${status.toUpperCase()}!`);
    } catch (error: any) {
      alert(error.message || 'Failed to review leave');
    }
  };

  const handleCreateEmp = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const created = await api.createEmployee(newEmp);
      setEmployees([created, ...employees]);
      setShowAddEmpModal(false);
      alert('New employee onboarding completed!');
    } catch (error: any) {
      alert(error.message || 'Failed to add employee');
    }
  };

  return (
    <div id="view-hrm" className="p-4 sm:p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <UserCog className="w-5 h-5 text-indigo-600" />
            <h1 className="text-lg sm:text-xl font-bold text-slate-900">
              Human Resource Management (HRM)
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Hospital staff roster, biometric attendance logs & staff leave approvals
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex p-1 bg-slate-100 rounded-xl">
            <button
              onClick={() => setActiveTab('employees')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'employees' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600'
              }`}
            >
              Staff Directory ({employees.length})
            </button>
            <button
              onClick={() => setActiveTab('attendance')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'attendance' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600'
              }`}
            >
              Attendance Console
            </button>
            <button
              onClick={() => setActiveTab('leaves')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'leaves' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600'
              }`}
            >
              Leave Requests ({leaves.length})
            </button>
          </div>

          <button
            onClick={() => setShowAddEmpModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-xs cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            Onboard Staff
          </button>
        </div>
      </div>

      {/* TAB 1: EMPLOYEES */}
      {activeTab === 'employees' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase">
                <th className="p-3.5">Employee ID & Name</th>
                <th className="p-3.5">Department & Role</th>
                <th className="p-3.5">Contact</th>
                <th className="p-3.5">Basic Salary</th>
                <th className="p-3.5">Leave Balance</th>
                <th className="p-3.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {employees.map((emp) => (
                <tr key={emp.employeeId} className="hover:bg-slate-50">
                  <td className="p-3.5">
                    <span className="font-mono text-[10px] font-bold text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded">
                      {emp.employeeId}
                    </span>
                    <p className="font-bold text-slate-900 mt-1">{emp.name}</p>
                  </td>

                  <td className="p-3.5">
                    <p className="font-bold text-slate-800">{emp.designation}</p>
                    <p className="text-[10px] text-slate-500">{emp.department}</p>
                  </td>

                  <td className="p-3.5">
                    <p className="text-slate-700">{emp.phone}</p>
                    <p className="text-[10px] text-slate-400">{emp.email}</p>
                  </td>

                  <td className="p-3.5 font-bold font-mono text-slate-900">
                    ${emp.basicSalary?.toLocaleString()}/mo
                  </td>

                  <td className="p-3.5">
                    <div className="flex gap-1 text-[10px]">
                      <span className="px-1.5 py-0.5 bg-blue-50 text-blue-700 rounded font-semibold">
                        C: {emp.leaveBalance?.casual}
                      </span>
                      <span className="px-1.5 py-0.5 bg-rose-50 text-rose-700 rounded font-semibold">
                        S: {emp.leaveBalance?.sick}
                      </span>
                      <span className="px-1.5 py-0.5 bg-emerald-50 text-emerald-700 rounded font-semibold">
                        A: {emp.leaveBalance?.annual}
                      </span>
                    </div>
                  </td>

                  <td className="p-3.5">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 uppercase">
                      {emp.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 2: ATTENDANCE */}
      {activeTab === 'attendance' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Record Clock-In Card */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-indigo-600" />
              Daily Attendance Logger
            </h3>

            <form onSubmit={handleRecordAttendance} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Select Employee</label>
                <select
                  value={selectedEmpId}
                  onChange={(e) => setSelectedEmpId(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                >
                  {employees.map((e) => (
                    <option key={e.employeeId} value={e.employeeId}>
                      {e.name} ({e.department})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Clock In</label>
                  <input
                    type="time"
                    value={clockInTime}
                    onChange={(e) => setClockInTime(e.target.value)}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Clock Out</label>
                  <input
                    type="time"
                    value={clockOutTime}
                    onChange={(e) => setClockOutTime(e.target.value)}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Attendance Status</label>
                  <select
                    value={attStatus}
                    onChange={(e) => setAttStatus(e.target.value as any)}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold"
                  >
                    <option value="present">Present</option>
                    <option value="late">Late Arrival</option>
                    <option value="half-day">Half Day</option>
                    <option value="absent">Absent</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Overtime (Hours)</label>
                  <input
                    type="number"
                    value={overtime}
                    onChange={(e) => setOvertime(Number(e.target.value))}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-mono"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-xs cursor-pointer"
              >
                Log Attendance
              </button>
            </form>
          </div>

          {/* Attendance Log Table */}
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
            <div className="p-4 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">Today's Attendance Logs</h3>
            </div>
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase">
                  <th className="p-3">Staff Name</th>
                  <th className="p-3">Department</th>
                  <th className="p-3">Clock In / Out</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Overtime</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {attendance.map((a, idx) => (
                  <tr key={idx} className="hover:bg-slate-50">
                    <td className="p-3 font-bold text-slate-900">{a.employeeName}</td>
                    <td className="p-3 text-slate-600">{a.department}</td>
                    <td className="p-3 font-mono text-slate-700">
                      {a.clockIn} - {a.clockOut}
                    </td>
                    <td className="p-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          a.status === 'present'
                            ? 'bg-emerald-100 text-emerald-800'
                            : a.status === 'late'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {a.status?.toUpperCase()}
                      </span>
                    </td>
                    <td className="p-3 font-mono">{a.overtimeHours || 0} hrs</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: LEAVE REQUESTS */}
      {activeTab === 'leaves' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={() => setShowLeaveModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-xs cursor-pointer"
            >
              <CalendarDays className="w-4 h-4" />
              Apply for Leave
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase">
                  <th className="p-3.5">Employee</th>
                  <th className="p-3.5">Type & Duration</th>
                  <th className="p-3.5">Dates</th>
                  <th className="p-3.5">Reason</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Approval Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {leaves.map((l) => (
                  <tr key={l._id} className="hover:bg-slate-50">
                    <td className="p-3.5">
                      <p className="font-bold text-slate-900">{l.employeeName}</p>
                      <p className="text-[10px] text-slate-500">{l.department}</p>
                    </td>

                    <td className="p-3.5">
                      <span className="capitalize font-semibold text-slate-800">{l.leaveType}</span>
                      <p className="text-[10px] text-slate-500">{l.totalDays} Days</p>
                    </td>

                    <td className="p-3.5 font-mono text-slate-700">
                      {l.startDate} to {l.endDate}
                    </td>

                    <td className="p-3.5 text-slate-600 max-w-[200px] truncate">{l.reason}</td>

                    <td className="p-3.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          l.status === 'approved'
                            ? 'bg-emerald-100 text-emerald-800'
                            : l.status === 'rejected'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {l.status.toUpperCase()}
                      </span>
                    </td>

                    <td className="p-3.5 text-right">
                      {l.status === 'pending' ? (
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleReviewLeave(l._id!, 'approved')}
                            className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold rounded-lg text-xs cursor-pointer"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => handleReviewLeave(l._id!, 'rejected')}
                            className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold rounded-lg text-xs cursor-pointer"
                          >
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span className="text-[11px] text-slate-400">Reviewed</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL 1: ONBOARD EMPLOYEE */}
      {showAddEmpModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <h3 className="text-base font-bold text-slate-900">Onboard New Hospital Employee</h3>
              <button onClick={() => setShowAddEmpModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateEmp} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Full Staff Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Dr. Emily Johnson"
                  value={newEmp.name}
                  onChange={(e) => setNewEmp({ ...newEmp, name: e.target.value })}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Department</label>
                  <input
                    type="text"
                    required
                    value={newEmp.department}
                    onChange={(e) => setNewEmp({ ...newEmp, department: e.target.value })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Designation</label>
                  <input
                    type="text"
                    required
                    value={newEmp.designation}
                    onChange={(e) => setNewEmp({ ...newEmp, designation: e.target.value })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Phone</label>
                  <input
                    type="tel"
                    required
                    value={newEmp.phone}
                    onChange={(e) => setNewEmp({ ...newEmp, phone: e.target.value })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Basic Monthly Salary ($)</label>
                  <input
                    type="number"
                    required
                    value={newEmp.basicSalary}
                    onChange={(e) => setNewEmp({ ...newEmp, basicSalary: Number(e.target.value) })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-bold font-mono"
                  />
                </div>
              </div>

              <div className="border-t border-slate-100 pt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddEmpModal(false)}
                  className="px-4 py-2 bg-slate-100 rounded-xl font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 text-white rounded-xl font-bold"
                >
                  Onboard Employee
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: APPLY LEAVE */}
      {showLeaveModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <h3 className="text-base font-bold text-slate-900">Submit Staff Leave Request</h3>
              <button onClick={() => setShowLeaveModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleApplyLeave} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Employee</label>
                <select
                  value={leaveEmpId}
                  onChange={(e) => setLeaveEmpId(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                >
                  {employees.map((e) => (
                    <option key={e.employeeId} value={e.employeeId}>
                      {e.name} ({e.department})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Leave Type</label>
                  <select
                    value={leaveType}
                    onChange={(e) => setLeaveType(e.target.value as any)}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    <option value="casual">Casual Leave</option>
                    <option value="sick">Sick Leave</option>
                    <option value="annual">Annual / Earned Leave</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Total Days</label>
                  <input
                    type="number"
                    min="1"
                    value={leaveDays}
                    onChange={(e) => setLeaveDays(Number(e.target.value))}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-bold font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Start Date</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">End Date</label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Reason</label>
                <input
                  type="text"
                  required
                  value={leaveReason}
                  onChange={(e) => setLeaveReason(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="border-t border-slate-100 pt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowLeaveModal(false)}
                  className="px-4 py-2 bg-slate-100 rounded-xl font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 text-white rounded-xl font-bold"
                >
                  Submit for Approval
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
