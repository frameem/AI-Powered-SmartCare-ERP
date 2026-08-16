import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { InventoryItem } from '../types';
import {
  PackageCheck,
  Plus,
  Search,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Filter,
  CheckCircle2,
  X,
} from 'lucide-react';

export const InventoryView: React.FC = () => {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [search, setSearch] = useState('');

  // Stock Adjustment Modal
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [adjustType, setAdjustType] = useState<'stock-in' | 'stock-out' | 'adjustment'>('stock-in');
  const [adjustQty, setAdjustQty] = useState(10);
  const [adjustReason, setAdjustReason] = useState('New Supplier Delivery Restock');
  const [adjusting, setAdjusting] = useState(false);

  // New Item Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [newItem, setNewItem] = useState<Partial<InventoryItem>>({
    name: '',
    category: 'Surgical Consumable',
    quantity: 100,
    unit: 'Boxes',
    minQuantity: 20,
    unitCost: 15,
    supplier: 'MedSupply Corp',
    location: 'Central Storage Shelf B',
  });
  const [savingItem, setSavingItem] = useState(false);

  useEffect(() => {
    loadItems();
  }, [categoryFilter]);

  const loadItems = async () => {
    try {
      setLoading(true);
      const data = await api.getInventory({
        category: categoryFilter !== 'all' ? categoryFilter : undefined,
      });
      setItems(Array.isArray(data) ? data : (data as any)?.data || []);
    } catch (error) {
      console.error('Failed to load inventory:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAdjustStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) return;

    try {
      setAdjusting(true);
      const updated = await api.adjustInventoryStock(selectedItem.itemId, {
        type: adjustType,
        quantity: adjustQty,
        reason: adjustReason,
      });

      setItems(items.map((i) => (i.itemId === updated.itemId ? updated : i)));
      setSelectedItem(null);
      alert('Stock level adjusted and recorded in inventory ledger!');
    } catch (error: any) {
      alert(error.message || 'Stock adjustment failed');
    } finally {
      setAdjusting(false);
    }
  };

  const handleCreateItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItem.name || !newItem.unit) {
      alert('Please fill in required fields.');
      return;
    }

    try {
      setSavingItem(true);
      const created = await api.createInventoryItem(newItem);
      setItems([created, ...items]);
      setShowAddModal(false);
      alert('New item added to hospital inventory!');
    } catch (error: any) {
      alert(error.message || 'Failed to add item');
    } finally {
      setSavingItem(false);
    }
  };

  const filteredItems = items.filter(
    (i) =>
      i.name.toLowerCase().includes(search.toLowerCase()) ||
      i.itemId.toLowerCase().includes(search.toLowerCase()) ||
      i.supplier.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div id="view-inventory" className="p-4 sm:p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <PackageCheck className="w-5 h-5 text-indigo-600" />
            <h1 className="text-lg sm:text-xl font-bold text-slate-900">
              Hospital Supplies & Consumables Inventory
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Surgical equipment, PPE, diagnostic reagents, and central storeroom asset tracking
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-xs cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add Supply Item
        </button>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by Item Name, ID or Supplier..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700"
        >
          <option value="all">All Categories</option>
          <option value="Surgical Consumable">Surgical Consumable</option>
          <option value="PPE & Hygiene">PPE & Hygiene</option>
          <option value="Diagnostic Reagents">Diagnostic Reagents</option>
          <option value="Medical Equipment">Medical Equipment</option>
          <option value="Linens">Linens</option>
          <option value="General Supplies">General Supplies</option>
        </select>
      </div>

      {/* Items Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase">
              <th className="p-3.5">Item Code & Name</th>
              <th className="p-3.5">Category</th>
              <th className="p-3.5">Stock Quantity</th>
              <th className="p-3.5">Unit Cost</th>
              <th className="p-3.5">Location</th>
              <th className="p-3.5">Supplier</th>
              <th className="p-3.5 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredItems.map((item) => {
              const isLow = item.quantity <= item.minQuantity;
              return (
                <tr key={item.itemId} className="hover:bg-slate-50">
                  <td className="p-3.5">
                    <span className="font-mono text-[10px] font-bold text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded">
                      {item.itemId}
                    </span>
                    <p className="font-bold text-slate-900 mt-1">{item.name}</p>
                  </td>

                  <td className="p-3.5 text-slate-600 font-semibold">{item.category}</td>

                  <td className="p-3.5">
                    <div className="flex items-center gap-1.5">
                      <span className={`font-bold font-mono ${isLow ? 'text-rose-600' : 'text-slate-900'}`}>
                        {item.quantity} {item.unit}
                      </span>
                      {isLow && (
                        <span className="px-1.5 py-0.2 bg-rose-100 text-rose-700 text-[9px] font-bold rounded">
                          REORDER
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-slate-400">Min: {item.minQuantity}</p>
                  </td>

                  <td className="p-3.5 font-bold font-mono text-slate-900">${item.unitCost}</td>

                  <td className="p-3.5 text-slate-600">{item.location}</td>

                  <td className="p-3.5 text-slate-600">{item.supplier}</td>

                  <td className="p-3.5 text-right">
                    <button
                      onClick={() => setSelectedItem(item)}
                      className="px-3 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold rounded-lg text-xs cursor-pointer"
                    >
                      Stock In / Out →
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* MODAL 1: STOCK ADJUST */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">Adjust Stock Quantity</h3>
                <p className="text-xs text-slate-500">
                  {selectedItem.name} (Current: {selectedItem.quantity} {selectedItem.unit})
                </p>
              </div>
              <button onClick={() => setSelectedItem(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAdjustStock} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Adjustment Type</label>
                <select
                  value={adjustType}
                  onChange={(e) => setAdjustType(e.target.value as any)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold"
                >
                  <option value="stock-in">+ Stock In (Purchase / Restock)</option>
                  <option value="stock-out">- Stock Out (Hospital Ward Consumption)</option>
                  <option value="adjustment">= Manual Inventory Count Adjustment</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Quantity</label>
                <input
                  type="number"
                  required
                  min="1"
                  value={adjustQty}
                  onChange={(e) => setAdjustQty(Number(e.target.value))}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-bold font-mono"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Reason / Reference Note</label>
                <input
                  type="text"
                  required
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="border-t border-slate-100 pt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedItem(null)}
                  className="px-4 py-2 bg-slate-100 rounded-xl font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={adjusting}
                  className="px-5 py-2 bg-indigo-600 text-white rounded-xl font-bold"
                >
                  {adjusting ? 'Saving...' : 'Apply Stock Change'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: ADD ITEM */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <h3 className="text-base font-bold text-slate-900">Add New Inventory Item</h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateItem} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Item Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Sterile Surgical Gloves (Size 7.5)"
                  value={newItem.name}
                  onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Category</label>
                  <select
                    value={newItem.category}
                    onChange={(e) => setNewItem({ ...newItem, category: e.target.value as any })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    <option value="Surgical Consumable">Surgical Consumable</option>
                    <option value="PPE & Hygiene">PPE & Hygiene</option>
                    <option value="Diagnostic Reagents">Diagnostic Reagents</option>
                    <option value="Medical Equipment">Medical Equipment</option>
                    <option value="Linens">Linens</option>
                    <option value="General Supplies">General Supplies</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Unit of Measure</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Boxes / Packs"
                    value={newItem.unit}
                    onChange={(e) => setNewItem({ ...newItem, unit: e.target.value })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Initial Quantity</label>
                  <input
                    type="number"
                    required
                    value={newItem.quantity}
                    onChange={(e) => setNewItem({ ...newItem, quantity: Number(e.target.value) })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Min Alert Level</label>
                  <input
                    type="number"
                    required
                    value={newItem.minQuantity}
                    onChange={(e) => setNewItem({ ...newItem, minQuantity: Number(e.target.value) })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Unit Cost ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={newItem.unitCost}
                    onChange={(e) => setNewItem({ ...newItem, unitCost: Number(e.target.value) })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Storage Location</label>
                  <input
                    type="text"
                    value={newItem.location}
                    onChange={(e) => setNewItem({ ...newItem, location: e.target.value })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="border-t border-slate-100 pt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 bg-slate-100 rounded-xl font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingItem}
                  className="px-5 py-2 bg-indigo-600 text-white rounded-xl font-bold"
                >
                  {savingItem ? 'Saving...' : 'Add to Inventory'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
