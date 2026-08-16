import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Invoice, AccountTransaction, Patient } from '../types';
import {
  Receipt,
  Landmark,
  Plus,
  CreditCard,
  CheckCircle2,
  DollarSign,
  TrendingUp,
  TrendingDown,
  Printer,
  X,
  FileText,
  Search,
} from 'lucide-react';

export const BillingAccountsView: React.FC = () => {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [transactions, setTransactions] = useState<AccountTransaction[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [financialSummary, setFinancialSummary] = useState<{
    totalIncome: number;
    totalExpense: number;
    netBalance: number;
  }>({ totalIncome: 0, totalExpense: 0, netBalance: 0 });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'invoices' | 'ledger'>('invoices');

  // Pay Invoice Modal State
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [payAmount, setPayAmount] = useState(0);
  const [payMethod, setPayMethod] = useState<'cash' | 'card' | 'mfs' | 'bank-transfer'>('cash');
  const [payRef, setPayRef] = useState('');
  const [paying, setPaying] = useState(false);

  // New Invoice Modal State
  const [showNewInvModal, setShowNewInvModal] = useState(false);
  const [invPatientId, setInvPatientId] = useState('');
  const [invModule, setInvModule] = useState<'OPD' | 'IPD' | 'Laboratory' | 'Pharmacy' | 'General'>('General');
  const [invItems, setInvItems] = useState([
    { description: 'Hospital Consultation & Medical Supplies', category: 'General', quantity: 1, unitPrice: 120, total: 120 },
  ]);
  const [creatingInv, setCreatingInv] = useState(false);

  // New Expense Transaction State
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [expCategory, setExpCategory] = useState('Medical Consumables Purchase');
  const [expAmount, setExpAmount] = useState(500);
  const [expDesc, setExpDesc] = useState('Central Storeroom Restock');
  const [savingExpense, setSavingExpense] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [invs, txns, pts, sum] = await Promise.all([
        api.getInvoices(),
        api.getTransactions(),
        api.getPatients(),
        api.getFinancialSummary(),
      ]);
      setInvoices(Array.isArray(invs) ? invs : (invs as any)?.data || []);
      setTransactions(Array.isArray(txns) ? txns : (txns as any)?.data || []);
      setPatients(Array.isArray(pts) ? pts : (pts as any)?.data || []);
      if (sum) setFinancialSummary((sum as any)?.data || sum);
    } catch (error) {
      console.error('Error loading billing data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenPayModal = (inv: Invoice) => {
    setSelectedInvoice(inv);
    setPayAmount(inv.dueAmount || 0);
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInvoice) return;

    try {
      setPaying(true);
      const updated = await api.recordPayment(selectedInvoice._id || selectedInvoice.invoiceNumber, {
        amount: payAmount,
        paymentMethod: payMethod,
        transactionRef: payRef,
      });

      setInvoices(invoices.map((inv) => (inv.invoiceNumber === updated.invoiceNumber ? updated : inv)));
      setSelectedInvoice(null);
      alert('Payment collected & receipt generated successfully!');
      loadData();
    } catch (error: any) {
      alert(error.message || 'Payment processing failed');
    } finally {
      setPaying(false);
    }
  };

  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    const pt = patients.find((p) => p.patientId === invPatientId);
    if (!pt) {
      alert('Please select a patient.');
      return;
    }

    const sub = invItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
    const tax = sub * 0.05;
    const total = sub + tax;

    try {
      setCreatingInv(true);
      const created = await api.createInvoice({
        patientId: pt.patientId,
        patientName: pt.name,
        module: invModule,
        items: invItems,
        subtotal: sub,
        discount: 0,
        tax,
        totalAmount: total,
        paidAmount: 0,
        dueAmount: total,
        status: 'UNPAID',
      });

      setInvoices([created, ...invoices]);
      setShowNewInvModal(false);
      alert(`Invoice #${created.invoiceNumber} created!`);
    } catch (error: any) {
      alert(error.message || 'Failed to create invoice');
    } finally {
      setCreatingInv(false);
    }
  };

  const handleRecordExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSavingExpense(true);
      const newTxn = await api.createTransaction({
        type: 'expense',
        category: expCategory,
        amount: expAmount,
        paymentMethod: 'bank',
        description: expDesc,
        branch: 'Main Hospital HQ',
        date: new Date().toISOString().split('T')[0],
      });

      setTransactions([newTxn, ...transactions]);
      setShowExpenseModal(false);
      alert('Expense recorded in hospital accounts ledger!');
      loadData();
    } catch (error: any) {
      alert(error.message || 'Error recording expense');
    } finally {
      setSavingExpense(false);
    }
  };

  return (
    <div id="view-billing-accounts" className="p-4 sm:p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <Receipt className="w-5 h-5 text-blue-600" />
            <h1 className="text-lg sm:text-xl font-bold text-slate-900">
              Billing, Invoicing & Accounts Ledger
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Centralized hospital counter receipts, partial payments, and financial ledger
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex p-1 bg-slate-100 rounded-xl">
            <button
              onClick={() => setActiveTab('invoices')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'invoices' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'
              }`}
            >
              Hospital Invoices ({invoices.length})
            </button>
            <button
              onClick={() => setActiveTab('ledger')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'ledger' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'
              }`}
            >
              Accounts & Ledger
            </button>
          </div>

          <button
            onClick={() => setShowNewInvModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Create Bill
          </button>
        </div>
      </div>

      {/* Financial Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-semibold">Total Revenue Collected</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-extrabold text-emerald-600">
            ${financialSummary.totalIncome?.toLocaleString()}
          </p>
          <span className="text-[11px] text-slate-400">All Modules (OPD, IPD, Lab, Rx)</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-semibold">Hospital Expenses</span>
            <TrendingDown className="w-4 h-4 text-rose-600" />
          </div>
          <p className="text-2xl font-extrabold text-rose-600">
            ${financialSummary.totalExpense?.toLocaleString()}
          </p>
          <span className="text-[11px] text-slate-400">Payroll, Supplies & Utilities</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-semibold">Net Operating Balance</span>
            <Landmark className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-2xl font-extrabold text-blue-600">
            ${financialSummary.netBalance?.toLocaleString()}
          </p>
          <span className="text-[11px] text-emerald-600 font-semibold">Surplus Reserves</span>
        </div>
      </div>

      {/* TAB 1: INVOICES */}
      {activeTab === 'invoices' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase">
                <th className="p-3.5">Invoice # & Patient</th>
                <th className="p-3.5">Department</th>
                <th className="p-3.5">Total Amount</th>
                <th className="p-3.5">Paid</th>
                <th className="p-3.5">Due Balance</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Payment Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {invoices.map((inv) => (
                <tr key={inv.invoiceNumber} className="hover:bg-slate-50">
                  <td className="p-3.5">
                    <span className="font-mono text-[10px] font-bold text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded">
                      {inv.invoiceNumber}
                    </span>
                    <p className="font-bold text-slate-900 mt-1">{inv.patientName}</p>
                  </td>

                  <td className="p-3.5">
                    <span className="px-2 py-0.5 bg-slate-100 text-slate-700 font-semibold rounded text-[10px]">
                      {inv.module}
                    </span>
                  </td>

                  <td className="p-3.5 font-bold font-mono text-slate-900">${inv.totalAmount}</td>

                  <td className="p-3.5 font-mono text-emerald-600 font-bold">${inv.paidAmount}</td>

                  <td className="p-3.5 font-mono text-rose-600 font-bold">${inv.dueAmount}</td>

                  <td className="p-3.5">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        inv.status === 'PAID'
                          ? 'bg-emerald-100 text-emerald-800'
                          : inv.status === 'PARTIAL'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {inv.status}
                    </span>
                  </td>

                  <td className="p-3.5 text-right">
                    {inv.status !== 'PAID' ? (
                      <button
                        onClick={() => handleOpenPayModal(inv)}
                        className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg text-xs cursor-pointer inline-flex items-center gap-1"
                      >
                        <CreditCard className="w-3.5 h-3.5" />
                        Receive Pay
                      </button>
                    ) : (
                      <span className="text-[11px] text-emerald-600 font-bold flex items-center justify-end gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Cleared
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 2: LEDGER */}
      {activeTab === 'ledger' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={() => setShowExpenseModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Record Hospital Expense
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase">
                  <th className="p-3.5">Transaction ID & Date</th>
                  <th className="p-3.5">Type</th>
                  <th className="p-3.5">Category</th>
                  <th className="p-3.5">Description</th>
                  <th className="p-3.5">Payment Mode</th>
                  <th className="p-3.5 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {transactions.map((t) => (
                  <tr key={t.transactionId} className="hover:bg-slate-50">
                    <td className="p-3.5">
                      <span className="font-mono text-[10px] font-bold text-slate-700">{t.transactionId}</span>
                      <p className="text-[10px] text-slate-400">{t.date}</p>
                    </td>

                    <td className="p-3.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          t.type === 'income'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {t.type.toUpperCase()}
                      </span>
                    </td>

                    <td className="p-3.5 font-bold text-slate-800">{t.category}</td>

                    <td className="p-3.5 text-slate-600">{t.description}</td>

                    <td className="p-3.5 capitalize text-slate-700">{t.paymentMethod}</td>

                    <td
                      className={`p-3.5 text-right font-mono font-bold ${
                        t.type === 'income' ? 'text-emerald-600' : 'text-rose-600'
                      }`}
                    >
                      {t.type === 'income' ? '+' : '-'}${t.amount?.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL 1: PAY INVOICE */}
      {selectedInvoice && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">Receive Patient Payment</h3>
                <p className="text-xs text-slate-500">
                  Invoice #{selectedInvoice.invoiceNumber} • Patient: {selectedInvoice.patientName}
                </p>
              </div>
              <button onClick={() => setSelectedInvoice(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRecordPayment} className="space-y-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl space-y-1 font-mono">
                <div className="flex justify-between text-slate-600">
                  <span>Total Bill:</span>
                  <span>${selectedInvoice.totalAmount}</span>
                </div>
                <div className="flex justify-between text-emerald-600">
                  <span>Already Paid:</span>
                  <span>${selectedInvoice.paidAmount}</span>
                </div>
                <div className="flex justify-between text-rose-600 font-bold text-sm pt-1 border-t border-slate-200">
                  <span>Current Outstanding Due:</span>
                  <span>${selectedInvoice.dueAmount}</span>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Paying Amount ($)</label>
                <input
                  type="number"
                  required
                  min="1"
                  max={selectedInvoice.dueAmount}
                  value={payAmount}
                  onChange={(e) => setPayAmount(Number(e.target.value))}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-bold font-mono text-sm"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Payment Method</label>
                <select
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value as any)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold"
                >
                  <option value="cash">Cash</option>
                  <option value="card">Credit / Debit Card</option>
                  <option value="mfs">MFS (Mobile Payment)</option>
                  <option value="bank-transfer">Direct Bank Wire</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Transaction Ref / Note</label>
                <input
                  type="text"
                  placeholder="e.g. Card Auth Code 882199"
                  value={payRef}
                  onChange={(e) => setPayRef(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="border-t border-slate-100 pt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedInvoice(null)}
                  className="px-4 py-2 bg-slate-100 rounded-xl font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={paying}
                  className="px-5 py-2 bg-blue-600 text-white rounded-xl font-bold"
                >
                  {paying ? 'Processing...' : 'Confirm Payment & Print Receipt'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: NEW INVOICE */}
      {showNewInvModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <h3 className="text-base font-bold text-slate-900">Create New Bill / Invoice</h3>
              <button onClick={() => setShowNewInvModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateInvoice} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Select Patient</label>
                <select
                  required
                  value={invPatientId}
                  onChange={(e) => setInvPatientId(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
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
                <label className="block font-bold text-slate-700 mb-1">Hospital Module</label>
                <select
                  value={invModule}
                  onChange={(e) => setInvModule(e.target.value as any)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold"
                >
                  <option value="General">General Hospital Bill</option>
                  <option value="OPD">OPD Consultation</option>
                  <option value="IPD">Inpatient Bed Stay</option>
                  <option value="Laboratory">Laboratory Diagnostics</option>
                  <option value="Pharmacy">Pharmacy Medicines</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Item Description</label>
                <input
                  type="text"
                  required
                  value={invItems[0].description}
                  onChange={(e) => {
                    const updated = [...invItems];
                    updated[0].description = e.target.value;
                    setInvItems(updated);
                  }}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Unit Price ($)</label>
                  <input
                    type="number"
                    required
                    value={invItems[0].unitPrice}
                    onChange={(e) => {
                      const updated = [...invItems];
                      updated[0].unitPrice = Number(e.target.value);
                      updated[0].total = updated[0].unitPrice * updated[0].quantity;
                      setInvItems(updated);
                    }}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Quantity</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={invItems[0].quantity}
                    onChange={(e) => {
                      const updated = [...invItems];
                      updated[0].quantity = Number(e.target.value);
                      updated[0].total = updated[0].unitPrice * updated[0].quantity;
                      setInvItems(updated);
                    }}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold"
                  />
                </div>
              </div>

              <div className="border-t border-slate-100 pt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewInvModal(false)}
                  className="px-4 py-2 bg-slate-100 rounded-xl font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingInv}
                  className="px-5 py-2 bg-blue-600 text-white rounded-xl font-bold"
                >
                  {creatingInv ? 'Creating...' : 'Create Invoice'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: RECORD EXPENSE */}
      {showExpenseModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <h3 className="text-base font-bold text-slate-900">Record Hospital Expense</h3>
              <button onClick={() => setShowExpenseModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRecordExpense} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Expense Category</label>
                <input
                  type="text"
                  required
                  value={expCategory}
                  onChange={(e) => setExpCategory(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Amount ($)</label>
                <input
                  type="number"
                  required
                  min="1"
                  value={expAmount}
                  onChange={(e) => setExpAmount(Number(e.target.value))}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-bold font-mono"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Description</label>
                <input
                  type="text"
                  required
                  value={expDesc}
                  onChange={(e) => setExpDesc(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="border-t border-slate-100 pt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowExpenseModal(false)}
                  className="px-4 py-2 bg-slate-100 rounded-xl font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingExpense}
                  className="px-5 py-2 bg-rose-600 text-white rounded-xl font-bold"
                >
                  {savingExpense ? 'Recording...' : 'Record Expense'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
