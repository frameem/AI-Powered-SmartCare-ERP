import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Doctor, Appointment, OpdVisit, Patient, Medicine, LabTest } from '../types';
import {
  Stethoscope,
  Calendar,
  Clock,
  Sparkles,
  Plus,
  Search,
  CheckCircle,
  AlertCircle,
  User,
  HeartPulse,
  Pill,
  FlaskConical,
  X,
  FileText,
} from 'lucide-react';

export const DoctorsOpdView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'console' | 'doctors' | 'appointments'>('console');
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [labTests, setLabTests] = useState<LabTest[]>([]);
  const [loading, setLoading] = useState(true);

  // New Appointment Booking Form
  const [showBookModal, setShowBookModal] = useState(false);
  const [bookDoctorId, setBookDoctorId] = useState('');
  const [bookPatientId, setBookPatientId] = useState('');
  const [bookDate, setBookDate] = useState(new Date().toISOString().split('T')[0]);
  const [bookTimeSlot, setBookTimeSlot] = useState('09:00 - 09:30');
  const [bookSymptoms, setBookSymptoms] = useState('');
  const [booking, setBooking] = useState(false);

  // OPD Consultation Console Form
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [symptomsInput, setSymptomsInput] = useState('');
  const [symptomsList, setSymptomsList] = useState<string[]>([]);
  const [vitals, setVitals] = useState({
    bloodPressure: '120/80',
    pulseRate: 72,
    temperature: 98.6,
    spO2: 98,
    respiratoryRate: 16,
    weightKg: 68,
    heightCm: 172,
    bmi: 23,
  });
  const [diagnosis, setDiagnosis] = useState('');
  const [clinicalNotes, setClinicalNotes] = useState('');
  const [prescriptions, setPrescriptions] = useState<
    Array<{
      medicineName: string;
      dosage: string;
      frequency: string;
      duration: string;
      instructions: string;
    }>
  >([]);
  const [selectedLabTests, setSelectedLabTests] = useState<string[]>([]);
  const [followUpDate, setFollowUpDate] = useState('');

  // AI Diagnostic Assistance in OPD Console
  const [aiLoading, setAiLoading] = useState(false);
  const [aiInsight, setAiInsight] = useState<any>(null);
  const [savingVisit, setSavingVisit] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [docs, appts, pts, meds, tests] = await Promise.all([
        api.getDoctors(),
        api.getAppointments(),
        api.getPatients(),
        api.getMedicines(),
        api.getLabTests(),
      ]);
      const dList = Array.isArray(docs) ? docs : (docs as any)?.data || [];
      const aList = Array.isArray(appts) ? appts : (appts as any)?.data || [];
      const pList = Array.isArray(pts) ? pts : (pts as any)?.data || [];
      const mList = Array.isArray(meds) ? meds : (meds as any)?.data || [];
      const tList = Array.isArray(tests) ? tests : (tests as any)?.data || [];

      setDoctors(dList);
      setAppointments(aList);
      setPatients(pList);
      setMedicines(mList);
      setLabTests(tList);

      if (dList.length > 0) setSelectedDoctorId(dList[0].doctorId);
      if (pList.length > 0) setSelectedPatientId(pList[0].patientId);
    } catch (error) {
      console.error('Error loading OPD data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleBookAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    const doc = doctors.find((d) => d.doctorId === bookDoctorId);
    const pt = patients.find((p) => p.patientId === bookPatientId);
    if (!doc || !pt) {
      alert('Please select a valid Doctor and Patient.');
      return;
    }

    try {
      setBooking(true);
      const newAppt = await api.createAppointment({
        doctorId: doc.doctorId,
        doctorName: doc.name,
        department: doc.department,
        patientId: pt.patientId,
        patientName: pt.name,
        patientPhone: pt.phone,
        appointmentDate: bookDate,
        timeSlot: bookTimeSlot,
        fee: doc.consultationFee,
        symptoms: bookSymptoms,
      });

      setAppointments([newAppt, ...appointments]);
      setShowBookModal(false);
      alert(`Appointment Confirmed! Token #${newAppt.tokenNumber}`);
    } catch (error: any) {
      alert(error.message || 'Error booking appointment');
    } finally {
      setBooking(false);
    }
  };

  const addSymptom = () => {
    if (symptomsInput.trim() && !symptomsList.includes(symptomsInput.trim())) {
      setSymptomsList([...symptomsList, symptomsInput.trim()]);
      setSymptomsInput('');
    }
  };

  const addPrescriptionItem = () => {
    setPrescriptions([
      ...prescriptions,
      {
        medicineName: medicines[0]?.name || 'Augmentin 625mg',
        dosage: '1 Tablet',
        frequency: '1-0-1 (Twice daily)',
        duration: '5 Days',
        instructions: 'After meals',
      },
    ]);
  };

  const removePrescriptionItem = (index: number) => {
    const updated = [...prescriptions];
    updated.splice(index, 1);
    setPrescriptions(updated);
  };

  const handleRunAiDiagnostic = async () => {
    if (symptomsList.length === 0 && !diagnosis) {
      alert('Please enter at least one patient symptom to generate AI clinical insights.');
      return;
    }

    const patient = patients.find((p) => p.patientId === selectedPatientId);
    try {
      setAiLoading(true);
      const response = await api.aiClinicalAssist({
        symptoms: symptomsList.length > 0 ? symptomsList : [diagnosis],
        patientAge: 35,
        patientGender: patient?.gender,
        medicalHistory: patient?.medicalHistory,
        vitalSigns: vitals,
      });
      setAiInsight((response as any)?.data || response);
    } catch (error: any) {
      alert(error.message || 'AI Clinical assist failed');
    } finally {
      setAiLoading(false);
    }
  };

  const handleSaveOpdVisit = async () => {
    const pt = patients.find((p) => p.patientId === selectedPatientId);
    const doc = doctors.find((d) => d.doctorId === selectedDoctorId);
    if (!pt || !doc || !diagnosis.trim()) {
      alert('Please select Patient, Doctor, and enter Clinical Diagnosis.');
      return;
    }

    try {
      setSavingVisit(true);
      await api.createOpdVisit({
        patientId: pt.patientId,
        patientName: pt.name,
        doctorId: doc.doctorId,
        doctorName: doc.name,
        visitDate: new Date().toISOString().split('T')[0],
        symptoms: symptomsList,
        vitalSigns: vitals,
        diagnosis,
        clinicalNotes,
        prescription: prescriptions,
        labTestsAdvised: selectedLabTests,
        followUpDate: followUpDate || undefined,
        status: 'completed',
      });

      alert('OPD Consultation and Electronic Prescription saved successfully to MongoDB!');
      setSymptomsList([]);
      setDiagnosis('');
      setClinicalNotes('');
      setPrescriptions([]);
      setSelectedLabTests([]);
      setAiInsight(null);
    } catch (error: any) {
      alert(error.message || 'Failed to save OPD Visit');
    } finally {
      setSavingVisit(false);
    }
  };

  return (
    <div id="view-doctors-opd" className="p-4 sm:p-6 space-y-6 max-w-7xl mx-auto">
      {/* Top Header & Tab Navigation */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <Stethoscope className="w-5 h-5 text-indigo-600" />
            <h1 className="text-lg sm:text-xl font-bold text-slate-900">
              Doctors & OPD Clinical Console
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Outpatient Consultations, Electronic Prescription (e-Rx) & AI Clinical Decision Support
          </p>
        </div>

        {/* Tab Controls */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl">
          <button
            id="tab-opd-console"
            onClick={() => setActiveTab('console')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'console'
                ? 'bg-white text-indigo-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            OPD Consultation Desk
          </button>
          <button
            id="tab-opd-appointments"
            onClick={() => setActiveTab('appointments')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'appointments'
                ? 'bg-white text-indigo-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Appointments Queue ({appointments.length})
          </button>
          <button
            id="tab-opd-doctors"
            onClick={() => setActiveTab('doctors')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'doctors'
                ? 'bg-white text-indigo-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Specialist Doctors ({doctors.length})
          </button>
        </div>
      </div>

      {/* TAB 1: DOCTOR CONSULTATION CONSOLE */}
      {activeTab === 'console' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Col 1 & 2: Consultation Workspace */}
          <div className="lg:col-span-2 space-y-6">
            {/* Patient & Doctor Selector */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
              <h2 className="text-sm font-bold text-slate-900">Active Consultation Session</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Attending Doctor</label>
                  <select
                    id="select-opd-doctor"
                    value={selectedDoctorId}
                    onChange={(e) => setSelectedDoctorId(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-800"
                  >
                    {doctors.map((d) => (
                      <option key={d.doctorId} value={d.doctorId}>
                        {d.name} ({d.department} - {d.roomNumber})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Patient</label>
                  <select
                    id="select-opd-patient"
                    value={selectedPatientId}
                    onChange={(e) => setSelectedPatientId(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-800"
                  >
                    {patients.map((p) => (
                      <option key={p.patientId} value={p.patientId}>
                        {p.name} ({p.patientId}) - Blood: {p.bloodGroup}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Patient Vitals Grid */}
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 mb-2.5">
                  <HeartPulse className="w-4 h-4 text-rose-500" />
                  <span>Vital Signs & Triage</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  <div>
                    <span className="text-[10px] text-slate-500">BP (mmHg)</span>
                    <input
                      type="text"
                      value={vitals.bloodPressure}
                      onChange={(e) => setVitals({ ...vitals, bloodPressure: e.target.value })}
                      className="w-full p-1.5 bg-white border border-slate-200 rounded-lg text-xs font-bold"
                    />
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500">Pulse (bpm)</span>
                    <input
                      type="number"
                      value={vitals.pulseRate}
                      onChange={(e) => setVitals({ ...vitals, pulseRate: Number(e.target.value) })}
                      className="w-full p-1.5 bg-white border border-slate-200 rounded-lg text-xs font-bold"
                    />
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500">SpO2 (%)</span>
                    <input
                      type="number"
                      value={vitals.spO2}
                      onChange={(e) => setVitals({ ...vitals, spO2: Number(e.target.value) })}
                      className="w-full p-1.5 bg-white border border-slate-200 rounded-lg text-xs font-bold"
                    />
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500">Temp (°F)</span>
                    <input
                      type="number"
                      step="0.1"
                      value={vitals.temperature}
                      onChange={(e) => setVitals({ ...vitals, temperature: Number(e.target.value) })}
                      className="w-full p-1.5 bg-white border border-slate-200 rounded-lg text-xs font-bold"
                    />
                  </div>
                </div>
              </div>

              {/* Symptoms Input */}
              <div>
                <label className="block font-bold text-slate-700 text-xs mb-1">
                  Presenting Symptoms
                </label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    placeholder="e.g. Chest pain with radiation to left arm, shortness of breath"
                    value={symptomsInput}
                    onChange={(e) => setSymptomsInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addSymptom();
                      }
                    }}
                    className="flex-1 p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  />
                  <button
                    type="button"
                    onClick={addSymptom}
                    className="px-3 py-1.5 bg-slate-800 text-white rounded-xl text-xs font-bold cursor-pointer"
                  >
                    Add Symptom
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {symptomsList.map((sym, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-bold rounded-lg flex items-center gap-1.5"
                    >
                      {sym}
                      <button
                        onClick={() => {
                          const updated = [...symptomsList];
                          updated.splice(idx, 1);
                          setSymptomsList(updated);
                        }}
                        className="hover:text-indigo-900 cursor-pointer"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              {/* Clinical Diagnosis & Notes */}
              <div className="space-y-3">
                <div>
                  <label className="block font-bold text-slate-700 text-xs mb-1">
                    Primary Clinical Diagnosis *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Acute Coronary Syndrome / Non-ST-Elevation Myocardial Infarction"
                    value={diagnosis}
                    onChange={(e) => setDiagnosis(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 text-xs mb-1">
                    Doctor's Clinical Examination Notes
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Physical findings, heart sounds, bilateral chest clear, etc."
                    value={clinicalNotes}
                    onChange={(e) => setClinicalNotes(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  />
                </div>
              </div>
            </div>

            {/* Electronic Prescription Builder */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Pill className="w-4 h-4 text-teal-600" />
                  <h2 className="text-sm font-bold text-slate-900">
                    Electronic Prescription (e-Rx)
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={addPrescriptionItem}
                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-teal-50 hover:bg-teal-100 text-teal-800 text-xs font-bold rounded-lg transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Medicine
                </button>
              </div>

              {prescriptions.length === 0 ? (
                <p className="text-xs text-slate-400 italic text-center py-4 bg-slate-50 rounded-xl">
                  No medicines added to this prescription yet. Click "Add Medicine" above.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {prescriptions.map((rx, idx) => (
                    <div
                      key={idx}
                      className="p-3 bg-slate-50 rounded-xl border border-slate-200 grid grid-cols-1 sm:grid-cols-5 gap-2 text-xs"
                    >
                      <div className="sm:col-span-2">
                        <label className="block text-[10px] font-bold text-slate-500">
                          Medicine Name
                        </label>
                        <select
                          value={rx.medicineName}
                          onChange={(e) => {
                            const updated = [...prescriptions];
                            updated[idx].medicineName = e.target.value;
                            setPrescriptions(updated);
                          }}
                          className="w-full p-1.5 bg-white border border-slate-200 rounded-lg text-xs font-bold"
                        >
                          {medicines.map((m) => (
                            <option key={m.medicineId} value={m.name}>
                              {m.name} ({m.genericName})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-500">Frequency</label>
                        <input
                          type="text"
                          value={rx.frequency}
                          onChange={(e) => {
                            const updated = [...prescriptions];
                            updated[idx].frequency = e.target.value;
                            setPrescriptions(updated);
                          }}
                          className="w-full p-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-500">Duration</label>
                        <input
                          type="text"
                          value={rx.duration}
                          onChange={(e) => {
                            const updated = [...prescriptions];
                            updated[idx].duration = e.target.value;
                            setPrescriptions(updated);
                          }}
                          className="w-full p-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                        />
                      </div>

                      <div className="flex items-center gap-1">
                        <div className="flex-1">
                          <label className="block text-[10px] font-bold text-slate-500">Instructions</label>
                          <input
                            type="text"
                            value={rx.instructions}
                            onChange={(e) => {
                              const updated = [...prescriptions];
                              updated[idx].instructions = e.target.value;
                              setPrescriptions(updated);
                            }}
                            className="w-full p-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                          />
                        </div>
                        <button
                          onClick={() => removePrescriptionItem(idx)}
                          className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg mt-4 cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Advised Lab Tests */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
              <div className="flex items-center gap-2">
                <FlaskConical className="w-4 h-4 text-purple-600" />
                <h2 className="text-sm font-bold text-slate-900">
                  Advise Diagnostic Laboratory Investigations
                </h2>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {labTests.map((t) => {
                  const isSelected = selectedLabTests.includes(t.testCode);
                  return (
                    <button
                      key={t.testCode}
                      type="button"
                      onClick={() => {
                        if (isSelected) {
                          setSelectedLabTests(selectedLabTests.filter((c) => c !== t.testCode));
                        } else {
                          setSelectedLabTests([...selectedLabTests, t.testCode]);
                        }
                      }}
                      className={`p-2 rounded-xl text-left text-xs border transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-purple-50 border-purple-300 text-purple-900 font-bold'
                          : 'bg-slate-50 border-slate-200 text-slate-700'
                      }`}
                    >
                      <p className="font-bold">{t.testCode}</p>
                      <p className="text-[10px] text-slate-500 truncate">{t.name}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Complete Visit Button */}
            <div className="flex justify-end gap-3">
              <button
                id="btn-save-opd-visit"
                type="button"
                onClick={handleSaveOpdVisit}
                disabled={savingVisit}
                className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm rounded-xl shadow-xs transition-all cursor-pointer disabled:opacity-50"
              >
                {savingVisit ? 'Saving to Database...' : 'Finalize & Save Consultation Record'}
              </button>
            </div>
          </div>

          {/* Col 3: AI Clinical Decision Support Panel */}
          <div className="space-y-6">
            <div className="bg-gradient-to-b from-indigo-900 via-slate-900 to-blue-950 text-white rounded-2xl p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-xs font-bold text-amber-300">
                  <Sparkles className="w-4 h-4" />
                  Gemini Clinical Decision Support
                </span>
                <span className="px-2 py-0.5 bg-indigo-500/30 text-[10px] font-bold rounded-full text-indigo-300">
                  AI Model 3.7
                </span>
              </div>

              <p className="text-xs text-slate-300">
                Generate real-time differential diagnoses, red flag warnings, and suggested diagnostic pathways based on entered patient symptoms & vitals.
              </p>

              <button
                id="btn-run-ai-opd-assist"
                onClick={handleRunAiDiagnostic}
                disabled={aiLoading}
                className="w-full py-2.5 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white font-bold text-xs rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4 text-amber-300" />
                {aiLoading ? 'Analyzing Clinical Presentation...' : 'Analyze Symptoms & Vitals'}
              </button>

              {aiInsight && (
                <div className="space-y-3 pt-2 text-xs text-slate-200">
                  {/* Differential Diagnoses */}
                  <div>
                    <p className="text-[11px] font-bold text-amber-300 uppercase mb-1.5">
                      Differential Diagnoses
                    </p>
                    <div className="space-y-1.5">
                      {(aiInsight.differentialDiagnoses || []).map((dd: any, i: number) => (
                        <div key={i} className="p-2 bg-white/10 rounded-lg">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-white">{dd.condition}</span>
                            <span className="text-[10px] px-1.5 py-0.2 bg-amber-400/20 text-amber-300 rounded font-bold">
                              {dd.probability || 'Likely'}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-300 mt-1">{dd.description}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Red Flags */}
                  {aiInsight.redFlagWarnings && aiInsight.redFlagWarnings.length > 0 && (
                    <div className="p-2.5 bg-rose-500/20 border border-rose-500/30 rounded-lg">
                      <p className="text-[11px] font-bold text-rose-300 flex items-center gap-1 mb-1">
                        <AlertCircle className="w-3.5 h-3.5" /> Emergency Warnings
                      </p>
                      <ul className="list-disc list-inside text-[11px] text-rose-100 space-y-0.5">
                        {aiInsight.redFlagWarnings.map((rf: string, i: number) => (
                          <li key={i}>{rf}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Recommended Investigations */}
                  {aiInsight.recommendedInvestigations && (
                    <div>
                      <p className="text-[11px] font-bold text-blue-300 uppercase mb-1">
                        Suggested Investigations
                      </p>
                      <ul className="list-disc list-inside text-[11px] text-slate-300 space-y-0.5">
                        {aiInsight.recommendedInvestigations.map((inv: string, i: number) => (
                          <li key={i}>{inv}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: APPOINTMENTS QUEUE */}
      {activeTab === 'appointments' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={() => setShowBookModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl cursor-pointer"
            >
              <Calendar className="w-4 h-4" />
              Book OPD Appointment
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase">
                  <th className="p-3.5">Token & Patient</th>
                  <th className="p-3.5">Doctor & Specialization</th>
                  <th className="p-3.5">Date & Time Slot</th>
                  <th className="p-3.5">Fee & Payment</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {appointments.map((app) => (
                  <tr key={app.appointmentId} className="hover:bg-slate-50">
                    <td className="p-3.5">
                      <span className="w-6 h-6 rounded bg-blue-600 text-white font-bold text-[10px] inline-flex items-center justify-center mr-2">
                        #{app.tokenNumber}
                      </span>
                      <span className="font-bold text-slate-900">{app.patientName}</span>
                      <p className="text-[10px] text-slate-400">{app.patientPhone}</p>
                    </td>

                    <td className="p-3.5">
                      <p className="font-semibold text-slate-800">{app.doctorName}</p>
                      <p className="text-[10px] text-slate-500">{app.department}</p>
                    </td>

                    <td className="p-3.5">
                      <p className="font-bold text-slate-700">{app.appointmentDate}</p>
                      <p className="text-[10px] text-slate-500">{app.timeSlot}</p>
                    </td>

                    <td className="p-3.5">
                      <p className="font-bold text-slate-900">${app.fee}</p>
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                          app.paymentStatus === 'paid'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {app.paymentStatus.toUpperCase()}
                      </span>
                    </td>

                    <td className="p-3.5">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          app.status === 'completed'
                            ? 'bg-emerald-100 text-emerald-800'
                            : app.status === 'in-consultation'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-blue-100 text-blue-800'
                        }`}
                      >
                        {app.status.toUpperCase()}
                      </span>
                    </td>

                    <td className="p-3.5 text-right">
                      <button
                        onClick={() => {
                          setSelectedPatientId(app.patientId);
                          setSelectedDoctorId(app.doctorId);
                          setActiveTab('console');
                        }}
                        className="px-3 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold rounded-lg text-xs cursor-pointer"
                      >
                        Consult Now →
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: DOCTORS ROSTER */}
      {activeTab === 'doctors' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {doctors.map((doc) => (
            <div
              key={doc.doctorId}
              className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-3"
            >
              <div className="flex items-start justify-between">
                <div>
                  <span className="font-mono text-[10px] font-bold text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded">
                    {doc.doctorId}
                  </span>
                  <h3 className="text-sm font-bold text-slate-900 mt-1">{doc.name}</h3>
                  <p className="text-xs text-indigo-600 font-medium">{doc.specialization}</p>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    doc.availabilityStatus === 'available'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {doc.availabilityStatus}
                </span>
              </div>

              <div className="text-xs text-slate-600 space-y-1 border-t border-slate-100 pt-2">
                <p>
                  <span className="font-bold text-slate-700">Department:</span> {doc.department}
                </p>
                <p>
                  <span className="font-bold text-slate-700">Room:</span> {doc.roomNumber}
                </p>
                <p>
                  <span className="font-bold text-slate-700">Consultation Fee:</span> ${doc.consultationFee}
                </p>
                <p>
                  <span className="font-bold text-slate-700">Experience:</span> {doc.experienceYears} Years
                </p>
              </div>

              <div className="border-t border-slate-100 pt-2">
                <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Weekly Schedule</p>
                <div className="space-y-1">
                  {doc.schedule.map((sch, i) => (
                    <div key={i} className="text-[11px] text-slate-600 flex justify-between">
                      <span className="font-semibold">{sch.day}</span>
                      <span>{sch.startTime} - {sch.endTime}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* BOOK APPOINTMENT MODAL */}
      {showBookModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <h3 className="text-base font-bold text-slate-900">Book OPD Doctor Appointment</h3>
              <button onClick={() => setShowBookModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleBookAppointment} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Select Patient</label>
                <select
                  required
                  value={bookPatientId}
                  onChange={(e) => setBookPatientId(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                >
                  <option value="">-- Choose Patient --</option>
                  {patients.map((p) => (
                    <option key={p.patientId} value={p.patientId}>
                      {p.name} ({p.patientId})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Select Doctor</label>
                <select
                  required
                  value={bookDoctorId}
                  onChange={(e) => setBookDoctorId(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                >
                  <option value="">-- Choose Doctor --</option>
                  {doctors.map((d) => (
                    <option key={d.doctorId} value={d.doctorId}>
                      {d.name} ({d.department} - Fee: ${d.consultationFee})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Date</label>
                  <input
                    type="date"
                    required
                    value={bookDate}
                    onChange={(e) => setBookDate(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Time Slot</label>
                  <select
                    value={bookTimeSlot}
                    onChange={(e) => setBookTimeSlot(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    <option value="09:00 - 09:30">09:00 - 09:30</option>
                    <option value="09:30 - 10:00">09:30 - 10:00</option>
                    <option value="10:00 - 10:30">10:00 - 10:30</option>
                    <option value="11:00 - 11:30">11:00 - 11:30</option>
                    <option value="14:00 - 14:30">14:00 - 14:30</option>
                    <option value="15:00 - 15:30">15:00 - 15:30</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Symptoms / Reason</label>
                <input
                  type="text"
                  placeholder="e.g. Fever, routine checkup"
                  value={bookSymptoms}
                  onChange={(e) => setBookSymptoms(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="border-t border-slate-100 pt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowBookModal(false)}
                  className="px-4 py-2 bg-slate-100 rounded-xl font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={booking}
                  className="px-5 py-2 bg-blue-600 text-white rounded-xl font-bold"
                >
                  {booking ? 'Booking...' : 'Confirm Appointment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
