import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Patient, Doctor, Appointment, Bed, IpdAdmission, Invoice } from '../types';
import {
  Users,
  BedDouble,
  CalendarCheck,
  Percent,
  DollarSign,
  UserCheck,
  ArrowUpRight,
  Sparkles,
  UserPlus,
  PlusCircle,
  AlertCircle,
  Clock,
  CheckCircle2,
  TrendingUp,
  Stethoscope,
  ChevronRight,
} from 'lucide-react';
import { ModuleType } from './Sidebar';

interface DashboardViewProps {
  onNavigate: (module: ModuleType) => void;
  onOpenAiCopilot: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ onNavigate, onOpenAiCopilot }) => {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [beds, setBeds] = useState<Bed[]>([]);
  const [admissions, setAdmissions] = useState<IpdAdmission[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const [pts, docs, appts, bds, adms, invs] = await Promise.all([
        api.getPatients(),
        api.getDoctors(),
        api.getAppointments(),
        api.getBeds(),
        api.getAdmissions({ status: 'admitted' }),
        api.getInvoices(),
      ]);
      setPatients(Array.isArray(pts) ? pts : (pts as any)?.data || []);
      setDoctors(Array.isArray(docs) ? docs : (docs as any)?.data || []);
      setAppointments(Array.isArray(appts) ? appts : (appts as any)?.data || []);
      setBeds(Array.isArray(bds) ? bds : (bds as any)?.data || []);
      setAdmissions(Array.isArray(adms) ? adms : (adms as any)?.data || []);
      setInvoices(Array.isArray(invs) ? invs : (invs as any)?.data || []);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const totalBeds = beds.length;
  const occupiedBeds = beds.filter((b) => b.status === 'occupied').length;
  const occupancyRate = totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0;
  const totalRevenue = invoices.reduce((acc, inv) => acc + (inv.paidAmount || 0), 0);
  const activeDoctors = doctors.filter((d) => d.availabilityStatus === 'available').length;

  const wards = Array.from(new Set(beds.map((b) => b.ward)));

  return (
    <div id="view-dashboard" className="p-4 sm:p-6 space-y-6 max-w-7xl mx-auto">
      {/* Top Banner with Hospital Status & Quick AI Action */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-blue-900 rounded-2xl p-5 sm:p-6 text-white shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold text-xs border border-emerald-500/30 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
              Live Hospital Operations
            </span>
            <span className="text-xs text-slate-300">Enterprise ERP v3.0</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">
            Executive Command & Clinical Dashboard
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl">
            Real-time multi-department monitoring: Inpatient Bed Allocation, OPD Consultations, Laboratory Diagnostics, Pharmacy Sales, and AI Clinical Decision Support.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
          <button
            id="btn-dash-ai-copilot"
            onClick={onOpenAiCopilot}
            className="flex-1 md:flex-none inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-500 hover:bg-indigo-600 text-white text-xs sm:text-sm font-bold rounded-xl transition-all shadow-sm cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-amber-300" />
            AI Diagnostic Assist
          </button>
          <button
            id="btn-dash-new-patient"
            onClick={() => onNavigate('patients')}
            className="flex-1 md:flex-none inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-semibold rounded-xl transition-all border border-white/20 cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            Register Patient
          </button>
        </div>
      </div>

      {/* KPI Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3.5 sm:gap-4">
        {/* Card 1 */}
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold">Total Patients</span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-slate-900">{patients.length}</p>
          <div className="flex items-center gap-1 text-[11px] text-emerald-600 font-medium mt-1">
            <TrendingUp className="w-3 h-3" />
            <span>Active in system</span>
          </div>
        </div>

        {/* Card 2 */}
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold">Admitted (IPD)</span>
            <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <BedDouble className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-slate-900">{admissions.length}</p>
          <div className="text-[11px] text-indigo-600 font-medium mt-1">
            {occupiedBeds} Beds Occupied
          </div>
        </div>

        {/* Card 3 */}
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold">Appointments</span>
            <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-600 flex items-center justify-center">
              <CalendarCheck className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-slate-900">{appointments.length}</p>
          <div className="text-[11px] text-teal-600 font-medium mt-1">OPD Consultations</div>
        </div>

        {/* Card 4 */}
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold">Bed Occupancy</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <Percent className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-slate-900">{occupancyRate}%</p>
          <div className="text-[11px] text-amber-600 font-medium mt-1">
            {totalBeds - occupiedBeds} Available
          </div>
        </div>

        {/* Card 5 */}
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold">Total Revenue</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-slate-900">
            ${totalRevenue.toLocaleString()}
          </p>
          <div className="text-[11px] text-emerald-600 font-medium mt-1">Collected MTD</div>
        </div>

        {/* Card 6 */}
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold">On-Duty Doctors</span>
            <div className="w-8 h-8 rounded-lg bg-cyan-50 text-cyan-600 flex items-center justify-center">
              <UserCheck className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-slate-900">{activeDoctors}</p>
          <div className="text-[11px] text-cyan-600 font-medium mt-1">
            {doctors.length} Total Specialists
          </div>
        </div>
      </div>

      {/* Main Grid: Bed Matrix Visualizer & Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Bed Occupancy Matrix by Ward */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Hospital Ward & Bed Matrix</h2>
              <p className="text-xs text-slate-500">Live allocation across specialized care units</p>
            </div>
            <button
              onClick={() => onNavigate('ipd-beds')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Manage IPD</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-4">
            {wards.map((ward) => {
              const wardBeds = beds.filter((b) => b.ward === ward);
              const occ = wardBeds.filter((b) => b.status === 'occupied').length;
              const total = wardBeds.length;
              const pct = total > 0 ? Math.round((occ / total) * 100) : 0;

              return (
                <div key={ward} className="p-3 bg-slate-50/70 rounded-xl border border-slate-100">
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="font-bold text-slate-800">{ward}</span>
                    <span className="text-slate-600 font-medium">
                      {occ} / {total} Occupied ({pct}%)
                    </span>
                  </div>
                  <div className="w-full bg-slate-200 rounded-full h-2 mb-3 overflow-hidden">
                    <div
                      className={`h-2 rounded-full transition-all ${
                        pct > 80 ? 'bg-rose-500' : pct > 50 ? 'bg-amber-500' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${pct}%` }}
                    ></div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {wardBeds.map((bed) => (
                      <div
                        key={bed.bedNumber}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border flex items-center gap-1.5 ${
                          bed.status === 'occupied'
                            ? 'bg-rose-50 border-rose-200 text-rose-700'
                            : bed.status === 'maintenance'
                            ? 'bg-amber-50 border-amber-200 text-amber-700'
                            : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                        }`}
                        title={
                          bed.patientName
                            ? `Occupied by: ${bed.patientName}`
                            : `Status: ${bed.status}`
                        }
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            bed.status === 'occupied'
                              ? 'bg-rose-500'
                              : bed.status === 'maintenance'
                              ? 'bg-amber-500'
                              : 'bg-emerald-500'
                          }`}
                        />
                        <span>{bed.bedNumber}</span>
                        {bed.patientName && (
                          <span className="font-normal text-[10px] text-slate-500 truncate max-w-[80px]">
                            ({bed.patientName})
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Col: Quick Clinical Launchpad & Doctor Roster */}
        <div className="space-y-6">
          {/* Quick Launch Actions */}
          <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs">
            <h2 className="text-sm font-bold text-slate-900 mb-3">Clinical Quick Actions</h2>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                id="btn-quick-new-patient"
                onClick={() => onNavigate('patients')}
                className="p-3 bg-blue-50/70 hover:bg-blue-100/80 text-blue-800 rounded-xl text-left border border-blue-100 transition-colors cursor-pointer"
              >
                <UserPlus className="w-5 h-5 text-blue-600 mb-1.5" />
                <p className="text-xs font-bold">New Patient</p>
                <p className="text-[10px] text-blue-600/80">Register record</p>
              </button>

              <button
                id="btn-quick-opd-visit"
                onClick={() => onNavigate('doctors-opd')}
                className="p-3 bg-indigo-50/70 hover:bg-indigo-100/80 text-indigo-800 rounded-xl text-left border border-indigo-100 transition-colors cursor-pointer"
              >
                <Stethoscope className="w-5 h-5 text-indigo-600 mb-1.5" />
                <p className="text-xs font-bold">OPD Consult</p>
                <p className="text-[10px] text-indigo-600/80">Doctor desk</p>
              </button>

              <button
                id="btn-quick-lab-order"
                onClick={() => onNavigate('laboratory')}
                className="p-3 bg-purple-50/70 hover:bg-purple-100/80 text-purple-800 rounded-xl text-left border border-purple-100 transition-colors cursor-pointer"
              >
                <PlusCircle className="w-5 h-5 text-purple-600 mb-1.5" />
                <p className="text-xs font-bold">Lab Test</p>
                <p className="text-[10px] text-purple-600/80">Order & result</p>
              </button>

              <button
                id="btn-quick-pharmacy"
                onClick={() => onNavigate('pharmacy')}
                className="p-3 bg-teal-50/70 hover:bg-teal-100/80 text-teal-800 rounded-xl text-left border border-teal-100 transition-colors cursor-pointer"
              >
                <TrendingUp className="w-5 h-5 text-teal-600 mb-1.5" />
                <p className="text-xs font-bold">Pharmacy POS</p>
                <p className="text-[10px] text-teal-600/80">Dispense Rx</p>
              </button>
            </div>
          </div>

          {/* Active Doctor Roster */}
          <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-slate-900">Active Doctors Today</h2>
              <button
                onClick={() => onNavigate('doctors-opd')}
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
              >
                View all
              </button>
            </div>

            <div className="space-y-2.5">
              {doctors.slice(0, 4).map((doc) => (
                <div
                  key={doc.doctorId}
                  className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-between"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold text-xs flex items-center justify-center">
                      {doc.name.replace('Dr. ', '').charAt(0)}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-900">{doc.name}</p>
                      <p className="text-[10px] text-slate-500">
                        {doc.department} • {doc.roomNumber}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      doc.availabilityStatus === 'available'
                        ? 'bg-emerald-100 text-emerald-800'
                        : doc.availabilityStatus === 'in-consultation'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {doc.availabilityStatus}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* OPD Queue & Recent Inpatient Admissions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* OPD Today Appointments Queue */}
        <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Today's OPD Queue</h2>
              <p className="text-xs text-slate-500">Scheduled consultations and tokens</p>
            </div>
            <button
              onClick={() => onNavigate('doctors-opd')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
            >
              Open OPD Console →
            </button>
          </div>

          {appointments.length === 0 ? (
            <p className="text-xs text-slate-500 italic py-4 text-center">No OPD bookings for today.</p>
          ) : (
            <div className="space-y-2">
              {appointments.slice(0, 5).map((app) => (
                <div
                  key={app.appointmentId}
                  className="p-3 bg-slate-50/70 rounded-xl border border-slate-100 flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-7 h-7 rounded-lg bg-blue-600 text-white font-bold text-xs flex items-center justify-center">
                      #{app.tokenNumber}
                    </span>
                    <div>
                      <p className="text-xs font-bold text-slate-900">{app.patientName}</p>
                      <p className="text-[10px] text-slate-500">
                        {app.doctorName} • {app.timeSlot}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        app.status === 'completed'
                          ? 'bg-emerald-100 text-emerald-800'
                          : app.status === 'in-consultation'
                          ? 'bg-amber-100 text-amber-800 animate-pulse'
                          : 'bg-blue-100 text-blue-800'
                      }`}
                    >
                      {app.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Admitted Inpatients */}
        <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Current Inpatients (IPD)</h2>
              <p className="text-xs text-slate-500">Patients admitted in wards & ICUs</p>
            </div>
            <button
              onClick={() => onNavigate('ipd-beds')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
            >
              Bed Manager →
            </button>
          </div>

          {admissions.length === 0 ? (
            <p className="text-xs text-slate-500 italic py-4 text-center">No active admitted patients.</p>
          ) : (
            <div className="space-y-2">
              {admissions.slice(0, 5).map((adm) => (
                <div
                  key={adm.admissionId}
                  className="p-3 bg-slate-50/70 rounded-xl border border-slate-100 flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-700 font-bold text-xs flex items-center justify-center">
                      {adm.bedNumber}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-900">{adm.patientName}</p>
                      <p className="text-[10px] text-slate-500">
                        {adm.ward} • {adm.diagnosisAtAdmission}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                      Admitted
                    </span>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      Since {adm.admissionDate.split('T')[0]}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
