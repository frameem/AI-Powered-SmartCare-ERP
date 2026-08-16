import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { PayrollRecord } from '../types';
import {
  Banknote,
  Sparkles,
  CheckCircle2,
  Clock,
  Printer,
  DollarSign,
  Download,
  Filter,
  Eye,
  X,
  CreditCard,
} from 'lucide-react';

export const PayrollView: React.FC = () => {
  const [payrolls, setPayrolls] = useState<PayrollRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState('2026-08');
  const [statusFilter, setStatusFilter] = useState('all');

  // Generate Payroll state
  const [generating, setGenerating] = useState(false);

  // Payslip Modal state
  const [selectedPayslip, setSelectedPayslip] = useState<PayrollRecord | null>(null);
  const [disbursing, setDisbursing] = useState(false);

  useEffect(() => {
    loadPayroll();
  }, [selectedMonth, statusFilter]);

  const loadPayroll = async () => {
    try {
      setLoading(true);
      const data = await api.getPayroll({
        month: selectedMonth || undefined,
        status: statusFilter !== 'all' ? statusFilter : undefined,
      });
      setPayrolls(Array.isArray(data) ? data : (data as any)?.data || []);
    } catch (error) {
      console.error('Failed to load payroll:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleGeneratePayroll = async () => {
    try {
      setGenerating(true);
      const res = await api.generatePayroll({ month: selectedMonth });
      alert(`Successfully computed payroll for ${res.count} hospital employees for ${selectedMonth}!`);
      loadPayroll();
    } catch (error: any) {
      alert(error.message || 'Error generating payroll');
    } finally {
      setGenerating(false);
    }
  };

  const handleDisburse = async (payrollId: string) => {
    try {
      setDisbursing(true);
      const updated = await api.disbursePayroll(payrollId, 'Direct Bank Wire');
      setPayrolls(payrolls.map((p) => (p.payrollId === updated.payrollId ? updated : p)));
      if (selectedPayslip?.payrollId === updated.payrollId) {
        setSelectedPayslip(updated);
      }
      alert('Salary disbursed and marked as PAID!');
    } catch (error: any) {
      alert(error.message || 'Disbursement failed');
    } finally {
      setDisbursing(false);
    }
  };

  const totalDisbursed = payrolls
    .filter((p) => p.paymentStatus === 'paid')
    .reduce((sum, p) => sum + p.netSalary, 0);

  const totalPending = payrolls
    .filter((p) => p.paymentStatus !== 'paid')
    .reduce((sum, p) => sum + p.netSalary, 0);

  return (
    <div id="view-payroll" className="p-4 sm:p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <Banknote className="w-5 h-5 text-emerald-600" />
            <h1 className="text-lg sm:text-xl font-bold text-slate-900">
              Hospital Staff Payroll & Salary Engine
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Automated compensation calculations, deductions, allowances, tax computation & electronic salary slips
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700"
          />

          <button
            id="btn-generate-monthly-payroll"
            onClick={handleGeneratePayroll}
            disabled={generating}
            className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs cursor-pointer disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4 text-amber-300" />
            {generating ? 'Calculating...' : 'Run Payroll Calculator'}
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
          <span className="text-xs font-semibold text-slate-500">Total Payroll Records</span>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">{payrolls.length}</p>
          <span className="text-[11px] text-slate-400">Month: {selectedMonth}</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
          <span className="text-xs font-semibold text-slate-500">Total Disbursed (Paid)</span>
          <p className="text-2xl font-extrabold text-emerald-600 mt-1">
            ${totalDisbursed.toLocaleString()}
          </p>
          <span className="text-[11px] text-emerald-600 font-semibold">Bank Transferred</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
          <span className="text-xs font-semibold text-slate-500">Pending Disbursement</span>
          <p className="text-2xl font-extrabold text-amber-600 mt-1">
            ${totalPending.toLocaleString()}
          </p>
          <span className="text-[11px] text-amber-600 font-semibold">Ready for Approval</span>
        </div>
      </div>

      {/* Payroll Records Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase">
              <th className="p-3.5">Payroll ID & Employee</th>
              <th className="p-3.5">Basic Salary</th>
              <th className="p-3.5">Allowances</th>
              <th className="p-3.5">Deductions & Tax</th>
              <th className="p-3.5">Net Payable</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {payrolls.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-slate-400 italic">
                  No payroll records found for {selectedMonth}. Click "Run Payroll Calculator" above.
                </td>
              </tr>
            ) : (
              payrolls.map((p) => (
                <tr key={p.payrollId} className="hover:bg-slate-50">
                  <td className="p-3.5">
                    <span className="font-mono text-[10px] font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded">
                      {p.payrollId}
                    </span>
                    <p className="font-bold text-slate-900 mt-1">{p.employeeName}</p>
                    <p className="text-[10px] text-slate-400">{p.designation} • {p.department}</p>
                  </td>

                  <td className="p-3.5 font-bold font-mono text-slate-900">
                    ${p.basicSalary?.toLocaleString()}
                  </td>

                  <td className="p-3.5 text-emerald-600 font-mono font-bold">
                    +${(p.totalEarnings - p.basicSalary)?.toLocaleString()}
                  </td>

                  <td className="p-3.5 text-rose-600 font-mono font-bold">
                    -${p.totalDeductions?.toLocaleString()}
                  </td>

                  <td className="p-3.5 font-mono font-extrabold text-sm text-slate-900">
                    ${p.netSalary?.toLocaleString()}
                  </td>

                  <td className="p-3.5">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        p.paymentStatus === 'paid'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {p.paymentStatus.toUpperCase()}
                    </span>
                  </td>

                  <td className="p-3.5 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => setSelectedPayslip(p)}
                        className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg text-xs cursor-pointer inline-flex items-center gap-1"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Payslip
                      </button>
                      {p.paymentStatus !== 'paid' && (
                        <button
                          onClick={() => handleDisburse(p._id || p.payrollId)}
                          disabled={disbursing}
                          className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-xs cursor-pointer"
                        >
                          Disburse
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* PAYSLIP PRINTABLE MODAL */}
      {selectedPayslip && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <Banknote className="w-5 h-5 text-emerald-600" />
                <h3 className="text-base font-bold text-slate-900">
                  Official Salary Payslip ({selectedPayslip.month})
                </h3>
              </div>
              <button onClick={() => setSelectedPayslip(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl grid grid-cols-2 gap-2">
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase">Staff Name</span>
                  <p className="font-bold text-slate-900">{selectedPayslip.employeeName}</p>
                  <p className="text-[11px] text-slate-500">{selectedPayslip.designation}</p>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase">Department</span>
                  <p className="font-bold text-slate-900">{selectedPayslip.department}</p>
                  <p className="text-[11px] text-slate-500">ID: {selectedPayslip.employeeId}</p>
                </div>
              </div>

              {/* Earnings Table */}
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="bg-emerald-50 px-3 py-2 border-b border-slate-200 font-bold text-emerald-900 flex justify-between">
                  <span>Gross Earnings</span>
                  <span>Amount ($)</span>
                </div>
                <div className="p-3 space-y-1.5 font-mono text-slate-700">
                  <div className="flex justify-between">
                    <span>Basic Monthly Salary:</span>
                    <span>${selectedPayslip.basicSalary}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>House Rent Allowance:</span>
                    <span>${selectedPayslip.allowances?.houseRent || 0}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Medical Allowance:</span>
                    <span>${selectedPayslip.allowances?.medical || 0}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Conveyance / Transport:</span>
                    <span>${selectedPayslip.allowances?.conveyance || 0}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Performance Bonus:</span>
                    <span>${selectedPayslip.allowances?.specialBonus || 0}</span>
                  </div>
                  <div className="flex justify-between font-bold text-slate-900 pt-1 border-t border-slate-200">
                    <span>Total Earnings:</span>
                    <span>${selectedPayslip.totalEarnings}</span>
                  </div>
                </div>
              </div>

              {/* Deductions Table */}
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="bg-rose-50 px-3 py-2 border-b border-slate-200 font-bold text-rose-900 flex justify-between">
                  <span>Authorized Deductions</span>
                  <span>Amount ($)</span>
                </div>
                <div className="p-3 space-y-1.5 font-mono text-slate-700">
                  <div className="flex justify-between">
                    <span>Income Tax Withholding:</span>
                    <span>${selectedPayslip.deductions?.tax || 0}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Provident Fund (Retirement):</span>
                    <span>${selectedPayslip.deductions?.providentFund || 0}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Loan / Advance Adjustment:</span>
                    <span>${selectedPayslip.deductions?.loanDeduction || 0}</span>
                  </div>
                  <div className="flex justify-between font-bold text-slate-900 pt-1 border-t border-slate-200">
                    <span>Total Deductions:</span>
                    <span>${selectedPayslip.totalDeductions}</span>
                  </div>
                </div>
              </div>

              {/* Net Total Card */}
              <div className="p-4 bg-slate-900 text-white rounded-xl flex items-center justify-between">
                <div>
                  <p className="text-[10px] text-slate-400 font-bold uppercase">Net Payable Salary</p>
                  <p className="text-xl font-black text-emerald-400">${selectedPayslip.netSalary}</p>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold ${
                    selectedPayslip.paymentStatus === 'paid'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                  }`}
                >
                  {selectedPayslip.paymentStatus.toUpperCase()}
                </span>
              </div>

              <div className="border-t border-slate-100 pt-4 flex justify-end gap-2">
                <button
                  onClick={() => window.print()}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  Print Payslip
                </button>
                {selectedPayslip.paymentStatus !== 'paid' && (
                  <button
                    onClick={() => handleDisburse(selectedPayslip._id || selectedPayslip.payrollId)}
                    disabled={disbursing}
                    className="px-5 py-2 bg-emerald-600 text-white font-bold rounded-xl cursor-pointer"
                  >
                    Disburse Salary
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
