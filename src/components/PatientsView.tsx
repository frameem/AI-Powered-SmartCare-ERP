import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Patient } from '../types';
import {
  Users,
  Search,
  UserPlus,
  Filter,
  Eye,
  Edit2,
  Calendar,
  Phone,
  Mail,
  MapPin,
  AlertTriangle,
  Shield,
  HeartPulse,
  Plus,
  X,
  Check,
} from 'lucide-react';

interface PatientsViewProps {
  onSelectPatientForAction?: (patient: Patient, action: 'opd' | 'ipd' | 'lab') => void;
}

export const PatientsView: React.FC<PatientsViewProps> = ({ onSelectPatientForAction }) => {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Modal states
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);

  // Form State for new patient
  const [formData, setFormData] = useState<Partial<Patient>>({
    name: '',
    dateOfBirth: '',
    gender: 'male',
    bloodGroup: 'O+',
    phone: '',
    email: '',
    address: '',
    emergencyContact: {
      name: '',
      relationship: '',
      phone: '',
    },
    allergies: [],
    medicalHistory: [],
    insurance: {
      provider: '',
      policyNumber: '',
      coverageAmount: 0,
      validUntil: '',
    },
  });

  const [allergyInput, setAllergyInput] = useState('');
  const [historyInput, setHistoryInput] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadPatients();
  }, [search, statusFilter]);

  const loadPatients = async () => {
    try {
      setLoading(true);
      const data = await api.getPatients({
        search: search || undefined,
        status: statusFilter !== 'all' ? statusFilter : undefined,
      });
      setPatients(Array.isArray(data) ? data : (data as any)?.data || []);
    } catch (error) {
      console.error('Failed to load patients:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePatient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.phone || !formData.dateOfBirth || !formData.address) {
      alert('Please fill out all required fields (Name, Phone, DOB, Address).');
      return;
    }

    try {
      setSubmitting(true);
      const newPt = await api.createPatient(formData);
      setPatients([newPt, ...patients]);
      setShowAddModal(false);
      resetForm();
    } catch (error: any) {
      alert(error.message || 'Error registering patient');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdatePatient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPatient || !editingPatient.patientId) return;

    try {
      setSubmitting(true);
      const updated = await api.updatePatient(editingPatient.patientId, editingPatient);
      setPatients(patients.map((p) => (p.patientId === updated.patientId ? updated : p)));
      setEditingPatient(null);
      if (selectedPatient?.patientId === updated.patientId) {
        setSelectedPatient(updated);
      }
    } catch (error: any) {
      alert(error.message || 'Error updating patient');
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      dateOfBirth: '',
      gender: 'male',
      bloodGroup: 'O+',
      phone: '',
      email: '',
      address: '',
      emergencyContact: {
        name: '',
        relationship: '',
        phone: '',
      },
      allergies: [],
      medicalHistory: [],
      insurance: {
        provider: '',
        policyNumber: '',
        coverageAmount: 0,
        validUntil: '',
      },
    });
    setAllergyInput('');
    setHistoryInput('');
  };

  const addAllergy = () => {
    if (allergyInput.trim() && !formData.allergies?.includes(allergyInput.trim())) {
      setFormData({
        ...formData,
        allergies: [...(formData.allergies || []), allergyInput.trim()],
      });
      setAllergyInput('');
    }
  };

  const removeAllergy = (idx: number) => {
    const list = [...(formData.allergies || [])];
    list.splice(idx, 1);
    setFormData({ ...formData, allergies: list });
  };

  const addHistory = () => {
    if (historyInput.trim() && !formData.medicalHistory?.includes(historyInput.trim())) {
      setFormData({
        ...formData,
        medicalHistory: [...(formData.medicalHistory || []), historyInput.trim()],
      });
      setHistoryInput('');
    }
  };

  const removeHistory = (idx: number) => {
    const list = [...(formData.medicalHistory || [])];
    list.splice(idx, 1);
    setFormData({ ...formData, medicalHistory: list });
  };

  return (
    <div id="view-patients" className="p-4 sm:p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-blue-600" />
            <h1 className="text-lg sm:text-xl font-bold text-slate-900">Patient Directory & Registry</h1>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Electronic Health Records (EHR), allergy alerts, insurance claims & hospital history
          </p>
        </div>

        <button
          id="btn-register-new-patient"
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs sm:text-sm rounded-xl shadow-xs transition-all cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          <span>New Patient Registration</span>
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            id="input-patient-search"
            type="text"
            placeholder="Search by Patient Name, ID (e.g. PAT-2026-000001), or Phone number..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            id="select-patient-status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="admitted">Admitted (IPD)</option>
            <option value="discharged">Discharged</option>
          </select>
        </div>
      </div>

      {/* Patient Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4">Patient ID & Name</th>
                <th className="py-3 px-4">Gender & Blood</th>
                <th className="py-3 px-4">Contact Info</th>
                <th className="py-3 px-4">Allergies & History</th>
                <th className="py-3 px-4">Insurance</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400 italic">
                    Loading registered patient database...
                  </td>
                </tr>
              ) : patients.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400 italic">
                    No matching patient records found in MongoDB.
                  </td>
                </tr>
              ) : (
                patients.map((pt) => (
                  <tr key={pt.patientId} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-4">
                      <div>
                        <span className="font-mono text-[10px] font-bold text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded">
                          {pt.patientId}
                        </span>
                        <p className="font-bold text-slate-900 mt-1">{pt.name}</p>
                        <p className="text-[11px] text-slate-400">DOB: {pt.dateOfBirth}</p>
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <div className="capitalize text-slate-700 font-medium">{pt.gender}</div>
                      <span className="inline-block px-1.5 py-0.5 mt-0.5 bg-rose-50 text-rose-700 font-bold text-[10px] rounded">
                        {pt.bloodGroup}
                      </span>
                    </td>

                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5 text-slate-700 font-medium">
                        <Phone className="w-3 h-3 text-slate-400" />
                        <span>{pt.phone}</span>
                      </div>
                      {pt.email && (
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-400 mt-0.5">
                          <Mail className="w-3 h-3 text-slate-400" />
                          <span>{pt.email}</span>
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-4 max-w-[200px]">
                      {pt.allergies && pt.allergies.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {pt.allergies.map((alg, i) => (
                            <span
                              key={i}
                              className="px-1.5 py-0.5 bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-semibold rounded"
                            >
                              ⚠ {alg}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-slate-400 italic text-[11px]">No known allergies</span>
                      )}
                    </td>

                    <td className="py-3 px-4">
                      {pt.insurance?.provider ? (
                        <div>
                          <p className="font-semibold text-slate-800 text-[11px]">
                            {pt.insurance.provider}
                          </p>
                          <p className="text-[10px] text-slate-400">
                            Cover: ${pt.insurance.coverageAmount?.toLocaleString()}
                          </p>
                        </div>
                      ) : (
                        <span className="text-slate-400 text-[11px]">Self Pay</span>
                      )}
                    </td>

                    <td className="py-3 px-4">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          pt.status === 'admitted'
                            ? 'bg-purple-100 text-purple-800'
                            : pt.status === 'discharged'
                            ? 'bg-slate-100 text-slate-600'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {pt.status.toUpperCase()}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          id={`btn-view-pt-${pt.patientId}`}
                          onClick={() => setSelectedPatient(pt)}
                          className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                          title="View Full Patient EHR Chart"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          id={`btn-edit-pt-${pt.patientId}`}
                          onClick={() => setEditingPatient(pt)}
                          className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                          title="Edit Patient Details"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL 1: View Patient EHR Chart */}
      {selectedPatient && (
        <div id="modal-patient-chart" className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-700 font-bold text-lg flex items-center justify-center">
                  {selectedPatient.name.charAt(0)}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-bold text-slate-900">{selectedPatient.name}</h2>
                    <span className="px-2 py-0.5 bg-blue-100 text-blue-800 text-[10px] font-mono font-bold rounded">
                      {selectedPatient.patientId}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    {selectedPatient.gender.toUpperCase()} • Blood Group: {selectedPatient.bloodGroup} • DOB: {selectedPatient.dateOfBirth}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedPatient(null)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs text-slate-700">
              {/* Contact & Address */}
              <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 rounded-xl">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Primary Phone</span>
                  <p className="font-semibold text-slate-900">{selectedPatient.phone}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Email</span>
                  <p className="font-semibold text-slate-900">{selectedPatient.email || 'N/A'}</p>
                </div>
                <div className="col-span-2">
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Residential Address</span>
                  <p className="font-semibold text-slate-900">{selectedPatient.address}</p>
                </div>
              </div>

              {/* Emergency Contact */}
              <div className="p-3 bg-amber-50/60 rounded-xl border border-amber-200/60">
                <span className="text-[10px] font-bold text-amber-800 uppercase flex items-center gap-1">
                  <Shield className="w-3.5 h-3.5" /> Emergency Contact
                </span>
                <p className="font-bold text-slate-900 mt-1">
                  {selectedPatient.emergencyContact?.name} ({selectedPatient.emergencyContact?.relationship})
                </p>
                <p className="text-slate-600">{selectedPatient.emergencyContact?.phone}</p>
              </div>

              {/* Allergies & Medical History */}
              <div className="space-y-2">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Known Allergies</span>
                <div className="flex flex-wrap gap-1.5">
                  {selectedPatient.allergies && selectedPatient.allergies.length > 0 ? (
                    selectedPatient.allergies.map((alg, i) => (
                      <span
                        key={i}
                        className="px-2.5 py-1 bg-rose-50 text-rose-800 border border-rose-200 font-bold rounded-lg text-xs"
                      >
                        ⛔ {alg}
                      </span>
                    ))
                  ) : (
                    <span className="text-slate-400 italic">No allergies recorded.</span>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Medical History & Conditions</span>
                <div className="flex flex-wrap gap-1.5">
                  {selectedPatient.medicalHistory && selectedPatient.medicalHistory.length > 0 ? (
                    selectedPatient.medicalHistory.map((hist, i) => (
                      <span
                        key={i}
                        className="px-2.5 py-1 bg-blue-50 text-blue-800 border border-blue-200 font-semibold rounded-lg text-xs"
                      >
                        📋 {hist}
                      </span>
                    ))
                  ) : (
                    <span className="text-slate-400 italic">No prior medical history logged.</span>
                  )}
                </div>
              </div>

              {/* Insurance */}
              {selectedPatient.insurance?.provider && (
                <div className="p-3 bg-teal-50 rounded-xl border border-teal-200/60">
                  <span className="text-[10px] font-bold text-teal-800 uppercase">Insurance Coverage</span>
                  <div className="grid grid-cols-3 gap-2 mt-1">
                    <div>
                      <p className="text-slate-500 text-[10px]">Provider</p>
                      <p className="font-bold text-slate-900">{selectedPatient.insurance.provider}</p>
                    </div>
                    <div>
                      <p className="text-slate-500 text-[10px]">Policy No</p>
                      <p className="font-mono font-bold text-slate-900">{selectedPatient.insurance.policyNumber}</p>
                    </div>
                    <div>
                      <p className="text-slate-500 text-[10px]">Coverage Limit</p>
                      <p className="font-bold text-emerald-700">${selectedPatient.insurance.coverageAmount?.toLocaleString()}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Quick Action Footer */}
            <div className="border-t border-slate-100 pt-4 mt-6 flex justify-end gap-2">
              <button
                onClick={() => setSelectedPatient(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-xs cursor-pointer"
              >
                Close Chart
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: New Patient Registration */}
      {showAddModal && (
        <div id="modal-new-patient" className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-blue-600" />
                <h2 className="text-base font-bold text-slate-900">New Patient Registration</h2>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreatePatient} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Full Patient Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. John Doe"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Date of Birth *</label>
                  <input
                    type="date"
                    required
                    value={formData.dateOfBirth}
                    onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Gender *</label>
                  <select
                    value={formData.gender}
                    onChange={(e) => setFormData({ ...formData, gender: e.target.value as any })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Blood Group *</label>
                  <select
                    value={formData.bloodGroup}
                    onChange={(e) => setFormData({ ...formData, bloodGroup: e.target.value as any })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    <option value="A+">A+</option>
                    <option value="A-">A-</option>
                    <option value="B+">B+</option>
                    <option value="B-">B-</option>
                    <option value="AB+">AB+</option>
                    <option value="AB-">AB-</option>
                    <option value="O+">O+</option>
                    <option value="O-">O-</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Phone Number *</label>
                  <input
                    type="tel"
                    required
                    placeholder="+1 (555) 000-0000"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Email Address</label>
                  <input
                    type="email"
                    placeholder="patient@example.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">Full Address *</label>
                  <input
                    type="text"
                    required
                    placeholder="Street, City, Postal Code"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              {/* Emergency Contact */}
              <div className="p-3 bg-slate-50 rounded-xl space-y-2 border border-slate-200">
                <p className="font-bold text-slate-800 text-[11px] uppercase">Emergency Contact</p>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    placeholder="Contact Name"
                    value={formData.emergencyContact?.name}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        emergencyContact: {
                          name: e.target.value,
                          relationship: formData.emergencyContact?.relationship || '',
                          phone: formData.emergencyContact?.phone || '',
                        },
                      })
                    }
                    className="p-2 bg-white border border-slate-200 rounded-lg text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Relationship (e.g. Spouse)"
                    value={formData.emergencyContact?.relationship}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        emergencyContact: {
                          name: formData.emergencyContact?.name || '',
                          relationship: e.target.value,
                          phone: formData.emergencyContact?.phone || '',
                        },
                      })
                    }
                    className="p-2 bg-white border border-slate-200 rounded-lg text-xs"
                  />
                  <input
                    type="tel"
                    placeholder="Emergency Phone"
                    value={formData.emergencyContact?.phone}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        emergencyContact: {
                          name: formData.emergencyContact?.name || '',
                          relationship: formData.emergencyContact?.relationship || '',
                          phone: e.target.value,
                        },
                      })
                    }
                    className="p-2 bg-white border border-slate-200 rounded-lg text-xs"
                  />
                </div>
              </div>

              {/* Allergies Builder */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">Known Allergies</label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    placeholder="e.g. Penicillin, Peanuts, Aspirin"
                    value={allergyInput}
                    onChange={(e) => setAllergyInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addAllergy();
                      }
                    }}
                    className="flex-1 p-2 bg-slate-50 border border-slate-200 rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={addAllergy}
                    className="px-3 py-1.5 bg-slate-800 text-white rounded-lg font-bold"
                  >
                    Add
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {formData.allergies?.map((alg, i) => (
                    <span
                      key={i}
                      className="px-2 py-0.5 bg-rose-50 text-rose-700 border border-rose-200 rounded-md flex items-center gap-1 font-bold"
                    >
                      {alg}
                      <button
                        type="button"
                        onClick={() => removeAllergy(i)}
                        className="hover:text-rose-900 cursor-pointer"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              {/* Medical History */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">Medical History Conditions</label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    placeholder="e.g. Type 2 Diabetes, Hypertension"
                    value={historyInput}
                    onChange={(e) => setHistoryInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addHistory();
                      }
                    }}
                    className="flex-1 p-2 bg-slate-50 border border-slate-200 rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={addHistory}
                    className="px-3 py-1.5 bg-slate-800 text-white rounded-lg font-bold"
                  >
                    Add
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {formData.medicalHistory?.map((hist, i) => (
                    <span
                      key={i}
                      className="px-2 py-0.5 bg-blue-50 text-blue-700 border border-blue-200 rounded-md flex items-center gap-1 font-semibold"
                    >
                      {hist}
                      <button
                        type="button"
                        onClick={() => removeHistory(i)}
                        className="hover:text-blue-900 cursor-pointer"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              <div className="border-t border-slate-100 pt-4 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  id="btn-submit-new-patient"
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Registering...' : 'Register Patient to MongoDB'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: Edit Patient Details */}
      {editingPatient && (
        <div id="modal-edit-patient" className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <h2 className="text-base font-bold text-slate-900">Edit Patient Details ({editingPatient.patientId})</h2>
              <button
                onClick={() => setEditingPatient(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdatePatient} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={editingPatient.name}
                  onChange={(e) => setEditingPatient({ ...editingPatient, name: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Phone</label>
                  <input
                    type="tel"
                    required
                    value={editingPatient.phone}
                    onChange={(e) => setEditingPatient({ ...editingPatient, phone: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Status</label>
                  <select
                    value={editingPatient.status}
                    onChange={(e) => setEditingPatient({ ...editingPatient, status: e.target.value as any })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    <option value="active">Active</option>
                    <option value="admitted">Admitted</option>
                    <option value="discharged">Discharged</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Address</label>
                <input
                  type="text"
                  required
                  value={editingPatient.address}
                  onChange={(e) => setEditingPatient({ ...editingPatient, address: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="border-t border-slate-100 pt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingPatient(null)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 rounded-xl font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-blue-600 text-white rounded-xl font-bold cursor-pointer"
                >
                  {submitting ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
