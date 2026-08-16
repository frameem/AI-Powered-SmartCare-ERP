import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { LabTest, LabReport, Patient, Doctor } from '../types';
import {
  FlaskConical,
  Plus,
  Search,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  FileText,
  Clock,
  X,
  Check,
} from 'lucide-react';

export const LaboratoryView: React.FC = () => {
  const [labTests, setLabTests] = useState<LabTest[]>([]);
  const [labReports, setLabReports] = useState<LabReport[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'reports' | 'catalog'>('reports');

  // Order New Test Modal
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [orderPatientId, setOrderPatientId] = useState('');
  const [orderDoctorId, setOrderDoctorId] = useState('');
  const [orderTestCode, setOrderTestCode] = useState('');
  const [ordering, setOrdering] = useState(false);

  // Result Entry & AI Analysis Modal
  const [selectedReport, setSelectedReport] = useState<LabReport | null>(null);
  const [resultVal, setResultVal] = useState('');
  const [isAbnormal, setIsAbnormal] = useState(false);
  const [notes, setNotes] = useState('');
  const [aiEvalLoading, setAiEvalLoading] = useState(false);
  const [aiAnalysisResult, setAiAnalysisResult] = useState<any>(null);
  const [savingResult, setSavingResult] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [tests, reports, pts, docs] = await Promise.all([
        api.getLabTests(),
        api.getLabReports(),
        api.getPatients(),
        api.getDoctors(),
      ]);
      const tList = Array.isArray(tests) ? tests : (tests as any)?.data || [];
      setLabTests(tList);
      setLabReports(Array.isArray(reports) ? reports : (reports as any)?.data || []);
      setPatients(Array.isArray(pts) ? pts : (pts as any)?.data || []);
      setDoctors(Array.isArray(docs) ? docs : (docs as any)?.data || []);
      if (tList.length > 0) setOrderTestCode(tList[0].testCode);
    } catch (error) {
      console.error('Error loading Lab data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const pt = patients.find((p) => p.patientId === orderPatientId);
    const doc = doctors.find((d) => d.doctorId === orderDoctorId);
    const test = labTests.find((t) => t.testCode === orderTestCode);

    if (!pt || !doc || !test) {
      alert('Please select Patient, Doctor, and Test.');
      return;
    }

    try {
      setOrdering(true);
      const newRep = await api.createLabReport({
        patientId: pt.patientId,
        patientName: pt.name,
        doctorId: doc.doctorId,
        doctorName: doc.name,
        testCode: test.testCode,
        testName: test.name,
        category: test.category,
        normalRange: test.normalRange,
        unit: test.unit,
        status: 'ordered',
      });

      setLabReports([newRep, ...labReports]);
      setShowOrderModal(false);
      alert(`Lab Test Order #${newRep.reportId} created successfully!`);
    } catch (error: any) {
      alert(error.message || 'Error ordering test');
    } finally {
      setOrdering(false);
    }
  };

  const handleOpenResultModal = (report: LabReport) => {
    setSelectedReport(report);
    setResultVal(report.resultValue || '');
    setIsAbnormal(report.isAbnormal || false);
    setNotes(report.doctorNotes || '');
    setAiAnalysisResult(report.aiAnalysis || null);
  };

  const handleRunAiEvaluation = async () => {
    if (!selectedReport || !resultVal) {
      alert('Please enter a Result Value before requesting AI interpretation.');
      return;
    }

    try {
      setAiEvalLoading(true);
      const response = await api.aiEvaluateLabResult({
        testName: selectedReport.testName,
        resultValue: resultVal,
        normalRange: selectedReport.normalRange,
        unit: selectedReport.unit,
        clinicalContext: notes || 'Hospital clinical evaluation',
      });

      const data = (response as any)?.data || response;
      setAiAnalysisResult(data);
      if (data.isAbnormal !== undefined) {
        setIsAbnormal(data.isAbnormal);
      }
    } catch (error: any) {
      alert(error.message || 'AI evaluation failed');
    } finally {
      setAiEvalLoading(false);
    }
  };

  const handleSaveResult = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReport) return;

    try {
      setSavingResult(true);
      const updated = await api.updateLabResult(selectedReport._id || selectedReport.reportId, {
        resultValue: resultVal,
        isAbnormal,
        doctorNotes: notes,
        status: 'completed',
      });

      setLabReports(labReports.map((r) => (r.reportId === updated.reportId ? updated : r)));
      setSelectedReport(null);
      alert('Diagnostic lab result saved and verified!');
    } catch (error: any) {
      alert(error.message || 'Error saving result');
    } finally {
      setSavingResult(false);
    }
  };

  return (
    <div id="view-laboratory" className="p-4 sm:p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <FlaskConical className="w-5 h-5 text-purple-600" />
            <h1 className="text-lg sm:text-xl font-bold text-slate-900">
              Laboratory & Diagnostic Testing Center
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Sample collection, test reports, abnormal flags & AI Pathological Risk Interpretation
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex p-1 bg-slate-100 rounded-xl">
            <button
              onClick={() => setActiveTab('reports')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'reports' ? 'bg-white text-purple-700 shadow-xs' : 'text-slate-600'
              }`}
            >
              Diagnostic Reports ({labReports.length})
            </button>
            <button
              onClick={() => setActiveTab('catalog')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'catalog' ? 'bg-white text-purple-700 shadow-xs' : 'text-slate-600'
              }`}
            >
              Test Catalog ({labTests.length})
            </button>
          </div>

          <button
            id="btn-new-lab-order"
            onClick={() => setShowOrderModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs rounded-xl shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Order Test
          </button>
        </div>
      </div>

      {/* TAB 1: REPORTS */}
      {activeTab === 'reports' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase">
                <th className="p-3.5">Report ID & Patient</th>
                <th className="p-3.5">Test Name & Category</th>
                <th className="p-3.5">Result Value & Range</th>
                <th className="p-3.5">Ordered By</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {labReports.map((rep) => (
                <tr key={rep.reportId} className="hover:bg-slate-50">
                  <td className="p-3.5">
                    <span className="font-mono text-[10px] font-bold text-purple-600 bg-purple-50 px-1.5 py-0.5 rounded">
                      {rep.reportId}
                    </span>
                    <p className="font-bold text-slate-900 mt-1">{rep.patientName}</p>
                  </td>

                  <td className="p-3.5">
                    <p className="font-bold text-slate-800">{rep.testName}</p>
                    <p className="text-[10px] text-slate-500">{rep.category}</p>
                  </td>

                  <td className="p-3.5">
                    {rep.resultValue ? (
                      <div className="flex items-center gap-2">
                        <span
                          className={`font-mono font-bold text-xs ${
                            rep.isAbnormal ? 'text-rose-600' : 'text-slate-900'
                          }`}
                        >
                          {rep.resultValue} {rep.unit}
                        </span>
                        {rep.isAbnormal && (
                          <span className="px-1.5 py-0.2 bg-rose-100 text-rose-700 text-[9px] font-bold rounded">
                            ABNORMAL
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="text-slate-400 italic">Pending entry</span>
                    )}
                    <p className="text-[10px] text-slate-400">
                      Normal: {rep.normalRange} {rep.unit}
                    </p>
                  </td>

                  <td className="p-3.5">
                    <p className="font-semibold text-slate-800">{rep.doctorName}</p>
                  </td>

                  <td className="p-3.5">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        rep.status === 'completed'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {rep.status.toUpperCase()}
                    </span>
                  </td>

                  <td className="p-3.5 text-right">
                    <button
                      onClick={() => handleOpenResultModal(rep)}
                      className="px-3 py-1 bg-purple-50 hover:bg-purple-100 text-purple-700 font-bold rounded-lg text-xs cursor-pointer"
                    >
                      {rep.status === 'completed' ? 'View / Edit Result' : 'Enter Results →'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 2: TEST CATALOG */}
      {activeTab === 'catalog' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {labTests.map((t) => (
            <div
              key={t.testCode}
              className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="px-2 py-0.5 bg-purple-100 text-purple-800 font-mono font-bold text-[10px] rounded">
                  {t.testCode}
                </span>
                <span className="font-bold text-slate-900 text-sm">${t.price}</span>
              </div>
              <h3 className="font-bold text-slate-900 text-xs">{t.name}</h3>
              <div className="text-[11px] text-slate-500 space-y-0.5">
                <p>Category: {t.category}</p>
                <p>Sample: {t.sampleType}</p>
                <p>
                  Normal Range: <span className="font-mono text-slate-700">{t.normalRange} {t.unit}</span>
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* MODAL 1: CREATE ORDER */}
      {showOrderModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <h3 className="text-base font-bold text-slate-900">Order Diagnostic Lab Test</h3>
              <button onClick={() => setShowOrderModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateOrder} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Select Patient</label>
                <select
                  required
                  value={orderPatientId}
                  onChange={(e) => setOrderPatientId(e.target.value)}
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
                <label className="block font-bold text-slate-700 mb-1">Ordering Physician</label>
                <select
                  required
                  value={orderDoctorId}
                  onChange={(e) => setOrderDoctorId(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                >
                  <option value="">-- Choose Doctor --</option>
                  {doctors.map((d) => (
                    <option key={d.doctorId} value={d.doctorId}>
                      {d.name} ({d.department})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Diagnostic Test</label>
                <select
                  required
                  value={orderTestCode}
                  onChange={(e) => setOrderTestCode(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold"
                >
                  {labTests.map((t) => (
                    <option key={t.testCode} value={t.testCode}>
                      {t.name} ({t.testCode}) - ${t.price}
                    </option>
                  ))}
                </select>
              </div>

              <div className="border-t border-slate-100 pt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowOrderModal(false)}
                  className="px-4 py-2 bg-slate-100 rounded-xl font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={ordering}
                  className="px-5 py-2 bg-purple-600 text-white rounded-xl font-bold"
                >
                  {ordering ? 'Ordering...' : 'Submit Lab Order'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: RESULT ENTRY & AI INTERPRETATION */}
      {selectedReport && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Diagnostic Result Entry & AI Analysis
                </h3>
                <p className="text-xs text-slate-500">
                  {selectedReport.testName} • Patient: {selectedReport.patientName}
                </p>
              </div>
              <button
                onClick={() => setSelectedReport(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveResult} className="space-y-4 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-[10px] text-slate-500 font-bold uppercase">Test Code</span>
                  <p className="font-bold text-slate-800">{selectedReport.testCode}</p>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 font-bold uppercase">Normal Range</span>
                  <p className="font-mono font-bold text-slate-800">
                    {selectedReport.normalRange} {selectedReport.unit}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Observed Result Value *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder={`e.g. 14.5`}
                    value={resultVal}
                    onChange={(e) => setResultVal(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Abnormality Flag</label>
                  <label className="flex items-center gap-2 p-2.5 bg-slate-50 border border-slate-200 rounded-xl cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isAbnormal}
                      onChange={(e) => setIsAbnormal(e.target.checked)}
                      className="w-4 h-4 text-rose-600 rounded"
                    />
                    <span className={`font-bold ${isAbnormal ? 'text-rose-600' : 'text-slate-600'}`}>
                      Flag as Abnormal Value
                    </span>
                  </label>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Pathologist Notes</label>
                <input
                  type="text"
                  placeholder="e.g. Sample non-hemolyzed, repeated on auto-analyzer."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              {/* AI Evaluator Section */}
              <div className="p-3.5 bg-purple-50/70 border border-purple-200/80 rounded-xl space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-purple-900 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-amber-500" />
                    Gemini AI Pathological Evaluation
                  </span>
                  <button
                    type="button"
                    onClick={handleRunAiEvaluation}
                    disabled={aiEvalLoading || !resultVal}
                    className="px-3 py-1 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-bold text-xs cursor-pointer disabled:opacity-50"
                  >
                    {aiEvalLoading ? 'Evaluating...' : 'AI Risk Analysis'}
                  </button>
                </div>

                {aiAnalysisResult && (
                  <div className="p-2.5 bg-white rounded-lg border border-purple-100 space-y-1.5 text-xs text-slate-700">
                    <p className="font-bold text-purple-900">Interpretation Summary:</p>
                    <p className="text-slate-600">{aiAnalysisResult.summary}</p>
                    {aiAnalysisResult.riskIndicators && (
                      <ul className="list-disc list-inside text-rose-600 text-[11px]">
                        {aiAnalysisResult.riskIndicators.map((ri: string, idx: number) => (
                          <li key={idx}>{ri}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>

              <div className="border-t border-slate-100 pt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedReport(null)}
                  className="px-4 py-2 bg-slate-100 rounded-xl font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingResult}
                  className="px-5 py-2 bg-purple-600 text-white rounded-xl font-bold"
                >
                  {savingResult ? 'Saving...' : 'Save & Verify Result'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
