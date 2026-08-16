import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Bed, IpdAdmission, Patient, Doctor } from '../types';
import {
  BedDouble,
  UserPlus,
  LogOut,
  Sparkles,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  Clock,
  DollarSign,
  FileText,
  X,
  Activity,
} from 'lucide-react';

export const IpdBedsView: React.FC = () => {
  const [beds, setBeds] = useState<Bed[]>([]);
  const [admissions, setAdmissions] = useState<IpdAdmission[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'matrix' | 'admissions'>('matrix');

  // New Admission Modal
  const [showAdmitModal, setShowAdmitModal] = useState(false);
  const [admitPatientId, setAdmitPatientId] = useState('');
  const [admitBedId, setAdmitBedId] = useState('');
  const [admitDoctorId, setAdmitDoctorId] = useState('');
  const [admitDiagnosis, setAdmitDiagnosis] = useState('');
  const [admitting, setAdmitting] = useState(false);

  // Discharge Modal
  const [selectedAdmission, setSelectedAdmission] = useState<IpdAdmission | null>(null);
  const [dischargeCondition, setDischargeCondition] = useState('Stable, afebrile, and ambulatory.');
  const [dischargeAdvice, setDischargeAdvice] = useState('Complete prescribed antibiotic course, rest for 7 days, low sodium diet.');
  const [dischargeMeds, setDischargeMeds] = useState('Augmentin 625mg 1-0-1 for 5 days, Pantoprazole 40mg 1-0-0');
  const [followUpDate, setFollowUpDate] = useState('');
  const [aiDischargeLoading, setAiDischargeLoading] = useState(false);
  const [aiDischargeText, setAiDischargeText] = useState('');
  const [discharging, setDischarging] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [bds, adms, pts, docs] = await Promise.all([
        api.getBeds(),
        api.getAdmissions(),
        api.getPatients(),
        api.getDoctors(),
      ]);
      setBeds(Array.isArray(bds) ? bds : (bds as any)?.data || []);
      setAdmissions(Array.isArray(adms) ? adms : (adms as any)?.data || []);
      setPatients(Array.isArray(pts) ? pts : (pts as any)?.data || []);
      setDoctors(Array.isArray(docs) ? docs : (docs as any)?.data || []);
    } catch (error) {
      console.error('Error loading IPD data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAdmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const bed = beds.find((b) => b._id === admitBedId || b.bedNumber === admitBedId);
    const pt = patients.find((p) => p.patientId === admitPatientId);
    const doc = doctors.find((d) => d.doctorId === admitDoctorId);

    if (!bed || !pt || !doc || !admitDiagnosis) {
      alert('Please select Patient, Bed, Attending Doctor and enter Diagnosis.');
      return;
    }

    try {
      setAdmitting(true);
      const newAdm = await api.admitPatient({
        patientId: pt.patientId,
        bedId: bed._id || bed.bedNumber,
        attendingDoctorId: doc.doctorId,
        attendingDoctorName: doc.name,
        diagnosisAtAdmission: admitDiagnosis,
      });

      alert(`Patient ${pt.name} successfully admitted to Bed ${newAdm.bedNumber}!`);
      setShowAdmitModal(false);
      setAdmitDiagnosis('');
      loadData();
    } catch (error: any) {
      alert(error.message || 'Error admitting patient');
    } finally {
      setAdmitting(false);
    }
  };

  const handleGenerateAiDischarge = async () => {
    if (!selectedAdmission) return;
    try {
      setAiDischargeLoading(true);
      const response = await api.aiDischargeSummary({
        patientName: selectedAdmission.patientName,
        admissionDiagnosis: selectedAdmission.diagnosisAtAdmission,
        dischargeCondition,
        hospitalCourse: 'Patient received conservative IV fluids and intravenous antibiotic therapy. Vitals normalized over 48 hours.',
        medicinesPrescribed: dischargeMeds,
      });

      const text = (response as any)?.data?.summaryText || (response as any)?.dischargeSummaryText || '';
      setAiDischargeText(text);
    } catch (error: any) {
      alert(error.message || 'Failed to generate AI discharge summary');
    } finally {
      setAiDischargeLoading(false);
    }
  };

  const handleDischarge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAdmission) return;

    try {
      setDischarging(true);
      await api.dischargePatient(selectedAdmission.admissionId, {
        conditionOnDischarge: dischargeCondition,
        advice: aiDischargeText || dischargeAdvice,
        prescribedMedicines: dischargeMeds,
        followUpDate: followUpDate || undefined,
      });

      alert(`Patient ${selectedAdmission.patientName} discharged. Final bed charges computed & invoice generated!`);
      setSelectedAdmission(null);
      setAiDischargeText('');
      loadData();
    } catch (error: any) {
      alert(error.message || 'Discharge failed');
    } finally {
      setDischarging(false);
    }
  };

  const wards = Array.from(new Set(beds.map((b) => b.ward)));
  const availableBeds = beds.filter((b) => b.status === 'available');

  return (
    <div id="view-ipd-beds" className="p-4 sm:p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <BedDouble className="w-5 h-5 text-indigo-600" />
            <h1 className="text-lg sm:text-xl font-bold text-slate-900">
              IPD & Inpatient Bed Allocation Matrix
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Ward & ICU bed management, patient admission, daily charges & AI Discharge Summaries
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex p-1 bg-slate-100 rounded-xl">
            <button
              onClick={() => setActiveTab('matrix')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'matrix' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600'
              }`}
            >
              Bed Matrix ({beds.length})
            </button>
            <button
              onClick={() => setActiveTab('admissions')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'admissions' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600'
              }`}
            >
              Admissions ({admissions.filter((a) => a.status === 'admitted').length})
            </button>
          </div>

          <button
            id="btn-open-admit-modal"
            onClick={() => setShowAdmitModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-xs cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            Admit Patient
          </button>
        </div>
      </div>

      {/* TAB 1: BED OCCUPANCY MATRIX */}
      {activeTab === 'matrix' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {wards.map((ward) => {
              const wardBeds = beds.filter((b) => b.ward === ward);
              const occCount = wardBeds.filter((b) => b.status === 'occupied').length;

              return (
                <div
                  key={ward}
                  className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-4"
                >
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div>
                      <h3 className="font-bold text-sm text-slate-900">{ward}</h3>
                      <p className="text-[11px] text-slate-500">
                        {occCount} of {wardBeds.length} beds occupied
                      </p>
                    </div>
                    <span className="px-2 py-0.5 bg-slate-100 text-slate-700 font-bold text-xs rounded-lg">
                      {Math.round((occCount / wardBeds.length) * 100)}% Occ.
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    {wardBeds.map((bed) => {
                      const isOccupied = bed.status === 'occupied';
                      return (
                        <div
                          key={bed.bedNumber}
                          className={`p-3 rounded-xl border text-xs flex flex-col justify-between min-h-[90px] transition-all ${
                            isOccupied
                              ? 'bg-rose-50/60 border-rose-200 text-rose-950'
                              : 'bg-emerald-50/60 border-emerald-200 text-emerald-950'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between">
                              <span className="font-bold font-mono">{bed.bedNumber}</span>
                              <span
                                className={`w-2 h-2 rounded-full ${
                                  isOccupied ? 'bg-rose-500' : 'bg-emerald-500'
                                }`}
                              />
                            </div>
                            <p className="text-[10px] text-slate-500 capitalize mt-0.5">
                              {bed.bedType} • ${bed.dailyCharge}/day
                            </p>
                          </div>

                          {isOccupied ? (
                            <div className="mt-2 pt-1 border-t border-rose-200/60">
                              <p className="font-bold text-slate-900 text-[11px] truncate">
                                {bed.patientName}
                              </p>
                              <button
                                onClick={() => {
                                  const adm = admissions.find(
                                    (a) => a.bedNumber === bed.bedNumber && a.status === 'admitted'
                                  );
                                  if (adm) setSelectedAdmission(adm);
                                }}
                                className="text-[10px] font-bold text-rose-700 hover:underline mt-0.5 block cursor-pointer"
                              >
                                Discharge Patient →
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => {
                                setAdmitBedId(bed._id || bed.bedNumber);
                                setShowAdmitModal(true);
                              }}
                              className="mt-2 text-[10px] font-bold text-emerald-700 hover:underline cursor-pointer"
                            >
                              + Assign Patient
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: INPATIENT ADMISSIONS LIST */}
      {activeTab === 'admissions' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase">
                <th className="p-3.5">Admission ID & Patient</th>
                <th className="p-3.5">Bed & Ward</th>
                <th className="p-3.5">Attending Doctor</th>
                <th className="p-3.5">Admission Date</th>
                <th className="p-3.5">Diagnosis</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {admissions.map((adm) => (
                <tr key={adm.admissionId} className="hover:bg-slate-50">
                  <td className="p-3.5">
                    <span className="font-mono text-[10px] font-bold text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded">
                      {adm.admissionId}
                    </span>
                    <p className="font-bold text-slate-900 mt-1">{adm.patientName}</p>
                  </td>

                  <td className="p-3.5">
                    <p className="font-bold text-slate-800">{adm.bedNumber}</p>
                    <p className="text-[10px] text-slate-500">{adm.ward}</p>
                  </td>

                  <td className="p-3.5">
                    <p className="font-semibold text-slate-800">{adm.attendingDoctorName}</p>
                  </td>

                  <td className="p-3.5">
                    <p className="font-bold text-slate-700">{adm.admissionDate.split('T')[0]}</p>
                    {adm.dischargeDate && (
                      <p className="text-[10px] text-slate-500">Discharged: {adm.dischargeDate.split('T')[0]}</p>
                    )}
                  </td>

                  <td className="p-3.5 max-w-[200px] truncate">
                    {adm.diagnosisAtAdmission}
                  </td>

                  <td className="p-3.5">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        adm.status === 'admitted'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {adm.status.toUpperCase()}
                    </span>
                  </td>

                  <td className="p-3.5 text-right">
                    {adm.status === 'admitted' ? (
                      <button
                        onClick={() => setSelectedAdmission(adm)}
                        className="px-3 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold rounded-lg text-xs cursor-pointer"
                      >
                        Discharge & Summary →
                      </button>
                    ) : (
                      <span className="text-[11px] text-slate-400">Completed</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* MODAL 1: ADMISSION FORM */}
      {showAdmitModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <h3 className="text-base font-bold text-slate-900">Inpatient Admission</h3>
              <button onClick={() => setShowAdmitModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAdmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Select Patient</label>
                <select
                  required
                  value={admitPatientId}
                  onChange={(e) => setAdmitPatientId(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                >
                  <option value="">-- Select Patient --</option>
                  {patients.map((p) => (
                    <option key={p.patientId} value={p.patientId}>
                      {p.name} ({p.patientId}) - Blood: {p.bloodGroup}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Select Available Bed</label>
                <select
                  required
                  value={admitBedId}
                  onChange={(e) => setAdmitBedId(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                >
                  <option value="">-- Choose Available Bed --</option>
                  {availableBeds.map((b) => (
                    <option key={b.bedNumber} value={b._id || b.bedNumber}>
                      {b.bedNumber} ({b.ward} - ${b.dailyCharge}/day)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Attending Physician</label>
                <select
                  required
                  value={admitDoctorId}
                  onChange={(e) => setAdmitDoctorId(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                >
                  <option value="">-- Select Doctor --</option>
                  {doctors.map((d) => (
                    <option key={d.doctorId} value={d.doctorId}>
                      {d.name} ({d.department})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Admission Diagnosis & Reason</label>
                <textarea
                  rows={2}
                  required
                  placeholder="e.g. Acute exacerbation of COPD requiring continuous oxygen therapy and nebulization."
                  value={admitDiagnosis}
                  onChange={(e) => setAdmitDiagnosis(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="border-t border-slate-100 pt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAdmitModal(false)}
                  className="px-4 py-2 bg-slate-100 rounded-xl font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={admitting}
                  className="px-5 py-2 bg-indigo-600 text-white rounded-xl font-bold"
                >
                  {admitting ? 'Admitting...' : 'Confirm Admission'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: DISCHARGE & AI DISCHARGE SUMMARY */}
      {selectedAdmission && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Patient Discharge & AI Discharge Summary
                </h3>
                <p className="text-xs text-slate-500">
                  Patient: {selectedAdmission.patientName} • Bed: {selectedAdmission.bedNumber}
                </p>
              </div>
              <button
                onClick={() => setSelectedAdmission(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleDischarge} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 rounded-xl">
                <div>
                  <span className="text-[10px] text-slate-500 font-bold uppercase">Admission Date</span>
                  <p className="font-bold text-slate-800">{selectedAdmission.admissionDate.split('T')[0]}</p>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 font-bold uppercase">Admission Diagnosis</span>
                  <p className="font-bold text-slate-800">{selectedAdmission.diagnosisAtAdmission}</p>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Condition on Discharge
                </label>
                <input
                  type="text"
                  required
                  value={dischargeCondition}
                  onChange={(e) => setDischargeCondition(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Discharge Prescriptions
                </label>
                <input
                  type="text"
                  value={dischargeMeds}
                  onChange={(e) => setDischargeMeds(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              {/* AI Discharge Summary Generator Box */}
              <div className="p-3.5 bg-indigo-50/70 border border-indigo-200/80 rounded-xl space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-indigo-900 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-amber-500" />
                    Gemini AI Clinical Discharge Summary Generator
                  </span>
                  <button
                    type="button"
                    onClick={handleGenerateAiDischarge}
                    disabled={aiDischargeLoading}
                    className="px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold text-xs transition-colors cursor-pointer"
                  >
                    {aiDischargeLoading ? 'Generating...' : 'Auto-Generate Summary'}
                  </button>
                </div>
                {aiDischargeText && (
                  <textarea
                    rows={6}
                    value={aiDischargeText}
                    onChange={(e) => setAiDischargeText(e.target.value)}
                    className="w-full p-2.5 bg-white border border-indigo-200 rounded-lg text-xs font-mono text-slate-800"
                  />
                )}
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Follow-up Date</label>
                <input
                  type="date"
                  value={followUpDate}
                  onChange={(e) => setFollowUpDate(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="border-t border-slate-100 pt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedAdmission(null)}
                  className="px-4 py-2 bg-slate-100 rounded-xl font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={discharging}
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold"
                >
                  {discharging ? 'Discharging...' : 'Confirm Discharge & Release Bed'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
