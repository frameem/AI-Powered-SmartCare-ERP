import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Medicine, PharmacySale, Patient } from '../types';
import {
  Pill,
  ShoppingCart,
  Sparkles,
  AlertTriangle,
  Plus,
  Search,
  Trash2,
  CheckCircle2,
  Package,
  X,
  CreditCard,
} from 'lucide-react';

export const PharmacyView: React.FC = () => {
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [sales, setSales] = useState<PharmacySale[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'inventory' | 'pos' | 'sales'>('inventory');

  // Search & Filters
  const [search, setSearch] = useState('');
  const [lowStockFilter, setLowStockFilter] = useState(false);

  // POS Cart State
  const [cart, setCart] = useState<Array<{ medicine: Medicine; quantity: number }>>([]);
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [customerName, setCustomerName] = useState('Walk-in Customer');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card' | 'mfs' | 'insurance'>('cash');
  const [discountPercent, setDiscountPercent] = useState(0);

  // AI Drug Interaction Checker
  const [aiLoading, setAiLoading] = useState(false);
  const [aiInteractionData, setAiInteractionData] = useState<any>(null);

  // New Medicine Modal
  const [showAddMedModal, setShowAddMedModal] = useState(false);
  const [newMedData, setNewMedData] = useState<Partial<Medicine>>({
    name: '',
    genericName: '',
    category: 'Antibiotic',
    manufacturer: '',
    batchNumber: '',
    expiryDate: '',
    unitPrice: 10,
    costPrice: 7,
    stockQuantity: 100,
    minStockLevel: 20,
    rackLocation: 'Rack A-1',
  });
  const [submittingMed, setSubmittingMed] = useState(false);
  const [processingSale, setProcessingSale] = useState(false);

  useEffect(() => {
    loadData();
  }, [search, lowStockFilter]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [meds, sls, pts] = await Promise.all([
        api.getMedicines({ search: search || undefined, lowStock: lowStockFilter || undefined }),
        api.getPharmacySales(),
        api.getPatients(),
      ]);
      setMedicines(Array.isArray(meds) ? meds : (meds as any)?.data || []);
      setSales(Array.isArray(sls) ? sls : (sls as any)?.data || []);
      setPatients(Array.isArray(pts) ? pts : (pts as any)?.data || []);
    } catch (error) {
      console.error('Error loading pharmacy data:', error);
    } finally {
      setLoading(false);
    }
  };

  const addToCart = (med: Medicine) => {
    const existing = cart.find((item) => item.medicine.medicineId === med.medicineId);
    if (existing) {
      if (existing.quantity >= med.stockQuantity) {
        alert('Cannot add more than available in-stock quantity.');
        return;
      }
      setCart(
        cart.map((item) =>
          item.medicine.medicineId === med.medicineId
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      );
    } else {
      if (med.stockQuantity <= 0) {
        alert('This medicine is currently out of stock!');
        return;
      }
      setCart([...cart, { medicine: med, quantity: 1 }]);
    }
  };

  const removeFromCart = (index: number) => {
    const updated = [...cart];
    updated.splice(index, 1);
    setCart(updated);
  };

  const updateCartQty = (index: number, qty: number) => {
    if (qty <= 0) {
      removeFromCart(index);
      return;
    }
    const med = cart[index].medicine;
    if (qty > med.stockQuantity) {
      alert(`Only ${med.stockQuantity} units available.`);
      return;
    }
    const updated = [...cart];
    updated[index].quantity = qty;
    setCart(updated);
  };

  const cartSubtotal = cart.reduce(
    (acc, item) => acc + item.medicine.unitPrice * item.quantity,
    0
  );
  const discountAmount = (cartSubtotal * discountPercent) / 100;
  const cartTax = (cartSubtotal - discountAmount) * 0.05; // 5% tax
  const cartTotal = cartSubtotal - discountAmount + cartTax;

  const handleCheckAiInteractions = async () => {
    if (cart.length === 0) {
      alert('Add medications to cart before checking interactions.');
      return;
    }

    const medNames = cart.map((i) => i.medicine.name);
    const pt = patients.find((p) => p.patientId === selectedPatientId);

    try {
      setAiLoading(true);
      const response = await api.aiCheckDrugInteractions({
        medicines: medNames,
        patientAllergies: pt?.allergies || [],
      });
      setAiInteractionData((response as any)?.data || response);
    } catch (error: any) {
      alert(error.message || 'AI Interaction check failed');
    } finally {
      setAiLoading(false);
    }
  };

  const handleProcessSale = async () => {
    if (cart.length === 0) {
      alert('Your cart is empty.');
      return;
    }

    try {
      setProcessingSale(true);
      const saleItems = cart.map((i) => ({
        medicineId: i.medicine.medicineId,
        medicineName: i.medicine.name,
        unitPrice: i.medicine.unitPrice,
        quantity: i.quantity,
        total: i.medicine.unitPrice * i.quantity,
      }));

      const newSale = await api.recordPharmacySale({
        patientId: selectedPatientId || undefined,
        customerName: customerName || 'Walk-in Patient',
        items: saleItems,
        subtotal: cartSubtotal,
        discount: discountAmount,
        tax: cartTax,
        totalAmount: cartTotal,
        paymentMethod,
        paymentStatus: 'paid',
        soldBy: 'Pharmacist Desk',
      });

      alert(`Sale completed successfully! Receipt ID: ${newSale.saleId}`);
      setCart([]);
      setAiInteractionData(null);
      loadData();
    } catch (error: any) {
      alert(error.message || 'Failed to complete sale');
    } finally {
      setProcessingSale(false);
    }
  };

  const handleCreateMedicine = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMedData.name || !newMedData.batchNumber || !newMedData.expiryDate) {
      alert('Please fill out all required medicine fields.');
      return;
    }

    try {
      setSubmittingMed(true);
      const created = await api.createMedicine(newMedData);
      setMedicines([created, ...medicines]);
      setShowAddMedModal(false);
      alert('New medicine stock cataloged!');
    } catch (error: any) {
      alert(error.message || 'Error saving medicine');
    } finally {
      setSubmittingMed(false);
    }
  };

  return (
    <div id="view-pharmacy" className="p-4 sm:p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <Pill className="w-5 h-5 text-teal-600" />
            <h1 className="text-lg sm:text-xl font-bold text-slate-900">
              Pharmacy & Point-of-Sale (POS) Dispensary
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Pharmaceutical inventory, batch expiry tracking, barcode billing & AI Drug Safety Guardian
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex p-1 bg-slate-100 rounded-xl">
            <button
              onClick={() => setActiveTab('inventory')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'inventory' ? 'bg-white text-teal-700 shadow-xs' : 'text-slate-600'
              }`}
            >
              Medicine Stock ({medicines.length})
            </button>
            <button
              onClick={() => setActiveTab('pos')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'pos' ? 'bg-white text-teal-700 shadow-xs' : 'text-slate-600'
              }`}
            >
              Dispensary POS Counter {cart.length > 0 && `(${cart.length})`}
            </button>
            <button
              onClick={() => setActiveTab('sales')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'sales' ? 'bg-white text-teal-700 shadow-xs' : 'text-slate-600'
              }`}
            >
              Sales Ledger ({sales.length})
            </button>
          </div>

          <button
            onClick={() => setShowAddMedModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-xl shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Catalog Medicine
          </button>
        </div>
      </div>

      {/* TAB 1: MEDICINE INVENTORY */}
      {activeTab === 'inventory' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search by Medicine Brand Name, Generic or Batch..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm"
              />
            </div>
            <label className="flex items-center gap-2 px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={lowStockFilter}
                onChange={(e) => setLowStockFilter(e.target.checked)}
                className="w-4 h-4 text-rose-600 rounded"
              />
              <span className={lowStockFilter ? 'text-rose-600' : ''}>Low Stock Alerts Only</span>
            </label>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase">
                  <th className="p-3.5">Medicine Name & Generic</th>
                  <th className="p-3.5">Category</th>
                  <th className="p-3.5">Batch & Expiry</th>
                  <th className="p-3.5">Stock Level</th>
                  <th className="p-3.5">Price / Unit</th>
                  <th className="p-3.5">Rack Location</th>
                  <th className="p-3.5 text-right">Quick Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {medicines.map((med) => {
                  const isLow = med.stockQuantity <= med.minStockLevel;
                  return (
                    <tr key={med.medicineId} className="hover:bg-slate-50">
                      <td className="p-3.5">
                        <span className="font-bold text-slate-900">{med.name}</span>
                        <p className="text-[10px] text-slate-500">{med.genericName}</p>
                      </td>

                      <td className="p-3.5">
                        <span className="px-2 py-0.5 bg-slate-100 text-slate-700 text-[10px] font-semibold rounded">
                          {med.category}
                        </span>
                      </td>

                      <td className="p-3.5">
                        <p className="font-mono font-semibold text-slate-800">{med.batchNumber}</p>
                        <p className="text-[10px] text-slate-400">Exp: {med.expiryDate}</p>
                      </td>

                      <td className="p-3.5">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`font-bold font-mono ${
                              isLow ? 'text-rose-600' : 'text-slate-900'
                            }`}
                          >
                            {med.stockQuantity} Units
                          </span>
                          {isLow && (
                            <span className="px-1.5 py-0.2 bg-rose-100 text-rose-700 text-[9px] font-bold rounded">
                              LOW STOCK
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] text-slate-400">Min: {med.minStockLevel}</p>
                      </td>

                      <td className="p-3.5">
                        <p className="font-bold text-slate-900">${med.unitPrice}</p>
                        <p className="text-[10px] text-slate-400">Cost: ${med.costPrice}</p>
                      </td>

                      <td className="p-3.5 font-mono text-slate-600">
                        {med.rackLocation}
                      </td>

                      <td className="p-3.5 text-right">
                        <button
                          onClick={() => {
                            addToCart(med);
                            setActiveTab('pos');
                          }}
                          className="px-3 py-1 bg-teal-50 hover:bg-teal-100 text-teal-800 font-bold rounded-lg text-xs cursor-pointer inline-flex items-center gap-1"
                        >
                          <ShoppingCart className="w-3 h-3" />
                          Dispense
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: POINT OF SALE (POS) COUNTER */}
      {activeTab === 'pos' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left 2 Cols: Medicine Picker & Cart Table */}
          <div className="lg:col-span-2 space-y-6">
            {/* Quick Medicine Adder */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
              <h3 className="text-sm font-bold text-slate-900">Select & Add Medications</h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {medicines.slice(0, 6).map((m) => (
                  <button
                    key={m.medicineId}
                    onClick={() => addToCart(m)}
                    className="p-2.5 bg-slate-50 hover:bg-teal-50 border border-slate-200 hover:border-teal-300 rounded-xl text-left transition-all cursor-pointer"
                  >
                    <p className="font-bold text-xs text-slate-900 truncate">{m.name}</p>
                    <p className="text-[10px] text-slate-500">${m.unitPrice} • Stock: {m.stockQuantity}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Cart Table */}
            <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
              <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <ShoppingCart className="w-4 h-4 text-teal-600" />
                  Prescription Cart Items ({cart.length})
                </h3>
                {cart.length > 0 && (
                  <button
                    onClick={() => setCart([])}
                    className="text-xs text-rose-600 font-bold hover:underline cursor-pointer"
                  >
                    Clear Cart
                  </button>
                )}
              </div>

              {cart.length === 0 ? (
                <div className="py-12 text-center text-slate-400 italic text-xs">
                  Cart is empty. Select medicines from the list to begin billing.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase">
                        <th className="p-3">Medicine</th>
                        <th className="p-3">Unit Price</th>
                        <th className="p-3">Qty</th>
                        <th className="p-3">Total</th>
                        <th className="p-3 text-right">Remove</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {cart.map((item, idx) => (
                        <tr key={item.medicine.medicineId}>
                          <td className="p-3">
                            <p className="font-bold text-slate-900">{item.medicine.name}</p>
                            <p className="text-[10px] text-slate-400">{item.medicine.genericName}</p>
                          </td>
                          <td className="p-3 font-mono">${item.medicine.unitPrice}</td>
                          <td className="p-3">
                            <input
                              type="number"
                              min="1"
                              max={item.medicine.stockQuantity}
                              value={item.quantity}
                              onChange={(e) => updateCartQty(idx, Number(e.target.value))}
                              className="w-16 p-1 bg-slate-50 border border-slate-200 rounded-lg text-center font-bold"
                            />
                          </td>
                          <td className="p-3 font-mono font-bold text-slate-900">
                            ${(item.medicine.unitPrice * item.quantity).toFixed(2)}
                          </td>
                          <td className="p-3 text-right">
                            <button
                              onClick={() => removeFromCart(idx)}
                              className="p-1 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* Right Col: Checkout & AI Drug Safety Checker */}
          <div className="space-y-6">
            {/* AI Drug Safety Box */}
            <div className="bg-gradient-to-b from-teal-950 via-slate-900 to-indigo-950 text-white rounded-2xl p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
                  <Sparkles className="w-4 h-4" />
                  Gemini Drug Safety Guardian
                </span>
                <span className="px-2 py-0.5 bg-teal-500/30 text-[10px] font-bold rounded-full text-teal-300">
                  Interaction Checker
                </span>
              </div>

              <p className="text-xs text-slate-300">
                Check simultaneous cart drugs for adverse biochemical interactions, cumulative toxicity & patient allergy conflicts.
              </p>

              <button
                id="btn-run-ai-drug-check"
                onClick={handleCheckAiInteractions}
                disabled={aiLoading || cart.length === 0}
                className="w-full py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4 text-amber-300" />
                {aiLoading ? 'Analyzing Interactions...' : 'Check Drug Interactions'}
              </button>

              {aiInteractionData && (
                <div className="space-y-2 pt-2 text-xs">
                  <div
                    className={`p-2.5 rounded-lg border font-bold ${
                      aiInteractionData.hasSignificantInteractions
                        ? 'bg-rose-500/20 border-rose-500/30 text-rose-200'
                        : 'bg-emerald-500/20 border-emerald-500/30 text-emerald-200'
                    }`}
                  >
                    Risk Level: {aiInteractionData.overallRiskLevel || 'Safe'}
                  </div>

                  {aiInteractionData.interactions && aiInteractionData.interactions.length > 0 && (
                    <div className="space-y-1">
                      {aiInteractionData.interactions.map((it: any, i: number) => (
                        <div key={i} className="p-2 bg-white/10 rounded text-[11px]">
                          <p className="font-bold text-amber-300">
                            {it.drugs?.join(' + ')} ({it.severity})
                          </p>
                          <p className="text-slate-300 mt-0.5">{it.mechanism}</p>
                          <p className="text-teal-300 mt-0.5">Rec: {it.clinicalRecommendation}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Bill Summary & Payment */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
              <h3 className="text-sm font-bold text-slate-900">Checkout & Bill Payment</h3>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Customer / Patient</label>
                  <select
                    value={selectedPatientId}
                    onChange={(e) => {
                      setSelectedPatientId(e.target.value);
                      const pt = patients.find((p) => p.patientId === e.target.value);
                      if (pt) setCustomerName(pt.name);
                    }}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  >
                    <option value="">-- Walk-in Customer --</option>
                    {patients.map((p) => (
                      <option key={p.patientId} value={p.patientId}>
                        {p.name} ({p.patientId})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Payment Method</label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as any)}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
                  >
                    <option value="cash">Cash Payment</option>
                    <option value="card">Credit / Debit Card</option>
                    <option value="mfs">Mobile Financial Service (MFS)</option>
                    <option value="insurance">Health Insurance Claim</option>
                  </select>
                </div>

                <div className="pt-3 border-t border-slate-100 space-y-1.5">
                  <div className="flex justify-between text-slate-600">
                    <span>Subtotal:</span>
                    <span className="font-mono">${cartSubtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Tax (5%):</span>
                    <span className="font-mono">${cartTax.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-base font-extrabold text-slate-900 pt-2 border-t border-slate-200">
                    <span>Total Amount:</span>
                    <span className="font-mono text-teal-700">${cartTotal.toFixed(2)}</span>
                  </div>
                </div>

                <button
                  id="btn-process-pharmacy-sale"
                  onClick={handleProcessSale}
                  disabled={processingSale || cart.length === 0}
                  className="w-full py-3 bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm rounded-xl shadow-xs transition-all cursor-pointer disabled:opacity-50"
                >
                  {processingSale ? 'Processing...' : 'Complete Sale & Generate Receipt'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: SALES LEDGER */}
      {activeTab === 'sales' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase">
                <th className="p-3.5">Sale ID</th>
                <th className="p-3.5">Customer / Patient</th>
                <th className="p-3.5">Items Sold</th>
                <th className="p-3.5">Payment Method</th>
                <th className="p-3.5">Total Amount</th>
                <th className="p-3.5">Sold By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sales.map((s) => (
                <tr key={s.saleId} className="hover:bg-slate-50">
                  <td className="p-3.5 font-mono font-bold text-teal-700">{s.saleId}</td>
                  <td className="p-3.5 font-bold text-slate-900">{s.customerName}</td>
                  <td className="p-3.5">
                    {s.items?.map((it, idx) => (
                      <span key={idx} className="block text-[11px] text-slate-600">
                        {it.medicineName} × {it.quantity}
                      </span>
                    ))}
                  </td>
                  <td className="p-3.5 capitalize font-semibold text-slate-700">{s.paymentMethod}</td>
                  <td className="p-3.5 font-mono font-bold text-slate-900">${s.totalAmount}</td>
                  <td className="p-3.5 text-slate-500">{s.soldBy}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* MODAL: ADD NEW MEDICINE */}
      {showAddMedModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <h3 className="text-base font-bold text-slate-900">Catalog New Medicine</h3>
              <button onClick={() => setShowAddMedModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateMedicine} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Brand Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Augmentin 625mg"
                  value={newMedData.name}
                  onChange={(e) => setNewMedData({ ...newMedData, name: e.target.value })}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Generic Formula</label>
                <input
                  type="text"
                  placeholder="e.g. Amoxicillin + Clavulanic Acid"
                  value={newMedData.genericName}
                  onChange={(e) => setNewMedData({ ...newMedData, genericName: e.target.value })}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Batch No *</label>
                  <input
                    type="text"
                    required
                    value={newMedData.batchNumber}
                    onChange={(e) => setNewMedData({ ...newMedData, batchNumber: e.target.value })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Expiry Date *</label>
                  <input
                    type="date"
                    required
                    value={newMedData.expiryDate}
                    onChange={(e) => setNewMedData({ ...newMedData, expiryDate: e.target.value })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Retail Price ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={newMedData.unitPrice}
                    onChange={(e) => setNewMedData({ ...newMedData, unitPrice: Number(e.target.value) })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Initial Stock</label>
                  <input
                    type="number"
                    required
                    value={newMedData.stockQuantity}
                    onChange={(e) => setNewMedData({ ...newMedData, stockQuantity: Number(e.target.value) })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="border-t border-slate-100 pt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddMedModal(false)}
                  className="px-4 py-2 bg-slate-100 rounded-xl font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingMed}
                  className="px-5 py-2 bg-teal-600 text-white rounded-xl font-bold"
                >
                  {submittingMed ? 'Saving...' : 'Catalog Medicine'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
