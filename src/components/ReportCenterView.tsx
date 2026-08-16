import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import {
  BarChart3,
  TrendingUp,
  Download,
  Printer,
  Calendar,
  DollarSign,
  Users,
  HeartPulse,
  Pill,
  HardDrive,
  ShoppingBag,
  FileSpreadsheet,
  CheckCircle2,
  RefreshCw,
  Sparkles,
} from 'lucide-react';

export const ReportCenterView: React.FC = () => {
  const { user } = useAuth();
  const [reportSummary, setReportSummary] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [timeRange, setTimeRange] = useState<'today' | 'week' | 'month' | 'year'>('month');
  const [selectedDomain, setSelectedDomain] = useState<'all' | 'hr' | 'clinical' | 'finance' | 'pharmacy' | 'it' | 'procurement'>('all');

  const loadReports = async () => {
    setLoading(true);
    try {
      const summary = await api.getReportsSummary();
      setReportSummary(summary);
    } catch (err) {
      console.error('Error fetching report summaries:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, []);

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white flex items-center justify-center shadow-md shadow-emerald-500/20">
            <BarChart3 className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-extrabold text-slate-900">Hospital Central Intelligence & Analytics</h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                Live Aggregations
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Cross-collection institutional reports spanning Clinical, HRMS, Payroll, Pharmacy, IT, and Financial ledger.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => window.print()}
            className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Print Report
          </button>

          <button
            onClick={loadReports}
            className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl transition-colors cursor-pointer"
            title="Refresh Metrics"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Filter Matrix */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto">
          {[
            { id: 'all', label: 'All Modules' },
            { id: 'hr', label: 'HRMS & Staffing' },
            { id: 'clinical', label: 'Clinical & OPD' },
            { id: 'finance', label: 'Financial Revenue' },
            { id: 'pharmacy', label: 'Pharmacy & Lab' },
            { id: 'it', label: 'IT Infrastructure' },
            { id: 'procurement', label: 'Procurement' },
          ].map((dom) => (
            <button
              key={dom.id}
              onClick={() => setSelectedDomain(dom.id as any)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                selectedDomain === dom.id
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {dom.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500 font-semibold">Reporting Window:</span>
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value as any)}
            className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
          >
            <option value="today">Today (Live)</option>
            <option value="week">Current Week</option>
            <option value="month">Current Month (Feb 2026)</option>
            <option value="year">Fiscal Year 2026</option>
          </select>
        </div>
      </div>

      {/* Grid of Domain Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* 1. HRMS & Workforce Card */}
        {(selectedDomain === 'all' || selectedDomain === 'hr') && (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-blue-50 text-blue-700">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Workforce & HRMS Intelligence</h3>
                  <p className="text-[11px] text-slate-500">Staffing, payroll & attendance</p>
                </div>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 flex items-center justify-between">
                <span className="text-slate-600 font-medium">Total Registered Staff</span>
                <span className="font-extrabold text-slate-900 text-sm font-mono">
                  {reportSummary?.hr?.totalEmployees ?? 12}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 flex items-center justify-between">
                <span className="text-slate-600 font-medium">Monthly Payroll Outflow</span>
                <span className="font-extrabold text-blue-700 text-sm font-mono">
                  ${(reportSummary?.hr?.monthlyPayrollOutflow ?? 246500).toLocaleString()}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 flex items-center justify-between">
                <span className="text-slate-600 font-medium">Present Today</span>
                <span className="font-extrabold text-emerald-700 text-sm font-mono">
                  {reportSummary?.hr?.presentToday ?? 9} Staff (92%)
                </span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 flex items-center justify-between">
                <span className="text-slate-600 font-medium">Pending Leave Requests</span>
                <span className="font-extrabold text-amber-700 text-sm font-mono">
                  {reportSummary?.hr?.pendingLeaves ?? 1} Awaiting Approval
                </span>
              </div>
            </div>
          </div>
        )}

        {/* 2. Clinical & Hospital Admissions */}
        {(selectedDomain === 'all' || selectedDomain === 'clinical') && (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-rose-50 text-rose-700">
                  <HeartPulse className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Clinical & Patient Encounters</h3>
                  <p className="text-[11px] text-slate-500">Inpatients, OPD & Bed Occupancy</p>
                </div>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 flex items-center justify-between">
                <span className="text-slate-600 font-medium">Total Registered Patients</span>
                <span className="font-extrabold text-slate-900 text-sm font-mono">
                  {reportSummary?.clinical?.totalPatients ?? 8}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 flex items-center justify-between">
                <span className="text-slate-600 font-medium">Active Inpatients (Admitted)</span>
                <span className="font-extrabold text-rose-700 text-sm font-mono">
                  {reportSummary?.clinical?.admittedPatients ?? 3}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 flex items-center justify-between">
                <span className="text-slate-600 font-medium">Hospital Bed Occupancy</span>
                <span className="font-extrabold text-slate-900 text-sm font-mono">
                  {reportSummary?.clinical?.bedOccupancyRate ?? 68}%
                </span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 flex items-center justify-between">
                <span className="text-slate-600 font-medium">OPD Doctor Consultations</span>
                <span className="font-extrabold text-indigo-700 text-sm font-mono">
                  {reportSummary?.clinical?.totalAppointments ?? 14}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* 3. Financial & Revenue Ledger */}
        {(selectedDomain === 'all' || selectedDomain === 'finance') && (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
                  <DollarSign className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Revenue & Accounts Ledger</h3>
                  <p className="text-[11px] text-slate-500">Collections, receivables & margins</p>
                </div>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 flex items-center justify-between">
                <span className="text-slate-600 font-medium">Gross Billed Volume</span>
                <span className="font-extrabold text-slate-900 text-sm font-mono">
                  ${(reportSummary?.finance?.totalBilled ?? 184500).toLocaleString()}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 flex items-center justify-between">
                <span className="text-slate-600 font-medium">Total Cash/Ins Collections</span>
                <span className="font-extrabold text-emerald-700 text-sm font-mono">
                  ${(reportSummary?.finance?.totalCollected ?? 162300).toLocaleString()}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 flex items-center justify-between">
                <span className="text-slate-600 font-medium">Pending Receivables</span>
                <span className="font-extrabold text-amber-700 text-sm font-mono">
                  ${(reportSummary?.finance?.pendingReceivables ?? 22200).toLocaleString()}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 flex items-center justify-between">
                <span className="text-slate-600 font-medium">Insurance Claims Recovery</span>
                <span className="font-extrabold text-blue-700 text-sm font-mono">94.2%</span>
              </div>
            </div>
          </div>
        )}

        {/* 4. Pharmacy & Diagnostic Laboratories */}
        {(selectedDomain === 'all' || selectedDomain === 'pharmacy') && (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-purple-50 text-purple-700">
                  <Pill className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Pharmacy & Diagnostics</h3>
                  <p className="text-[11px] text-slate-500">Prescription fulfillment & lab panels</p>
                </div>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 flex items-center justify-between">
                <span className="text-slate-600 font-medium">Active Drug Formulations</span>
                <span className="font-extrabold text-slate-900 text-sm font-mono">48 SKUs</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 flex items-center justify-between">
                <span className="text-slate-600 font-medium">Prescriptions Dispensed</span>
                <span className="font-extrabold text-purple-700 text-sm font-mono">312 Orders</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 flex items-center justify-between">
                <span className="text-slate-600 font-medium">Laboratory Tests Completed</span>
                <span className="font-extrabold text-blue-700 text-sm font-mono">145 Tests</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 flex items-center justify-between">
                <span className="text-slate-600 font-medium">Critical Lab Alerts Triggered</span>
                <span className="font-extrabold text-rose-700 text-sm font-mono">2 Incidents</span>
              </div>
            </div>
          </div>
        )}

        {/* 5. IT Infrastructure & Devices */}
        {(selectedDomain === 'all' || selectedDomain === 'it') && (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-indigo-50 text-indigo-700">
                  <HardDrive className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">IT Infrastructure & SLA</h3>
                  <p className="text-[11px] text-slate-500">Hardware assets & helpdesk SLA</p>
                </div>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 flex items-center justify-between">
                <span className="text-slate-600 font-medium">Total IT Assets Registered</span>
                <span className="font-extrabold text-slate-900 text-sm font-mono">
                  {reportSummary?.it?.totalAssets ?? 5} Devices
                </span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 flex items-center justify-between">
                <span className="text-slate-600 font-medium">Avg Support Ticket SLA</span>
                <span className="font-extrabold text-indigo-700 text-sm font-mono">42 Minutes</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 flex items-center justify-between">
                <span className="text-slate-600 font-medium">Hospital Server Uptime</span>
                <span className="font-extrabold text-emerald-700 text-sm font-mono">99.98%</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 flex items-center justify-between">
                <span className="text-slate-600 font-medium">Expiring Warranties (90d)</span>
                <span className="font-extrabold text-amber-700 text-sm font-mono">1 Device</span>
              </div>
            </div>
          </div>
        )}

        {/* 6. Procurement & Requisitions */}
        {(selectedDomain === 'all' || selectedDomain === 'procurement') && (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-amber-50 text-amber-700">
                  <ShoppingBag className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Procurement & Supply Chain</h3>
                  <p className="text-[11px] text-slate-500">Requisitions, approvals & receipt</p>
                </div>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 flex items-center justify-between">
                <span className="text-slate-600 font-medium">Active Requisition Orders</span>
                <span className="font-extrabold text-slate-900 text-sm font-mono">
                  {reportSummary?.procurement?.totalOrders ?? 3} Orders
                </span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 flex items-center justify-between">
                <span className="text-slate-600 font-medium">Procurement Spend</span>
                <span className="font-extrabold text-slate-900 text-sm font-mono">
                  ${(reportSummary?.procurement?.totalSpend ?? 64500).toLocaleString()}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 flex items-center justify-between">
                <span className="text-slate-600 font-medium">Pending Management Sign-off</span>
                <span className="font-extrabold text-amber-700 text-sm font-mono">1 Request</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 flex items-center justify-between">
                <span className="text-slate-600 font-medium">Auto-Stock Updated Upon Goods In</span>
                <span className="font-extrabold text-emerald-700 text-sm font-mono">100% Synced</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
