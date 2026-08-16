import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { ItAsset, ItTicket } from '../types';
import {
  Laptop,
  Ticket,
  Server,
  Activity,
  Plus,
  Search,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Wrench,
  ShieldCheck,
  RefreshCw,
  HardDrive,
  Wifi,
  Trash2,
  Edit2,
  Cpu,
  Monitor,
  Printer,
  FileCheck,
} from 'lucide-react';

export const ItManagementView: React.FC = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'assets' | 'tickets' | 'network' | 'stats'>('assets');
  const [assets, setAssets] = useState<ItAsset[]>([]);
  const [tickets, setTickets] = useState<ItTicket[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  // Asset Modal
  const [showAssetModal, setShowAssetModal] = useState(false);
  const [editingAsset, setEditingAsset] = useState<ItAsset | null>(null);
  const [assetForm, setAssetForm] = useState({
    name: '',
    category: 'desktop',
    brand: '',
    model: '',
    serialNumber: '',
    purchaseDate: new Date().toISOString().split('T')[0],
    warrantyExpiry: '2028-12-31',
    cost: 1500,
    assignedToName: '',
    department: 'General',
    location: 'Main Medical Center',
    status: 'active',
    ipAddress: '',
  });

  // Ticket Modal
  const [showTicketModal, setShowTicketModal] = useState(false);
  const [ticketForm, setTicketForm] = useState({
    title: '',
    description: '',
    category: 'his-erp',
    priority: 'medium',
    assetId: '',
  });

  // Resolve Ticket Modal
  const [showResolveModal, setShowResolveModal] = useState(false);
  const [resolvingTicket, setResolvingTicket] = useState<ItTicket | null>(null);
  const [resolutionNotes, setResolutionNotes] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const [assetsData, ticketsData, statsData] = await Promise.all([
        api.getItAssets({ category: categoryFilter, status: statusFilter, search: searchQuery }),
        api.getItTickets(),
        api.getItStats(),
      ]);

      if (Array.isArray(assetsData)) setAssets(assetsData);
      if (Array.isArray(ticketsData)) setTickets(ticketsData);
      if (statsData) setStats(statsData);
    } catch (err) {
      console.error('Error loading IT management data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [categoryFilter, statusFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadData();
  };

  // Save Asset (Create or Edit)
  const handleSaveAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingAsset && (editingAsset._id || editingAsset.assetId)) {
        await api.updateItAsset(editingAsset._id || editingAsset.assetId, assetForm as any);
      } else {
        await api.createItAsset(assetForm as any);
      }
      setShowAssetModal(false);
      setEditingAsset(null);
      loadData();
    } catch (err: any) {
      alert('Error saving IT asset: ' + (err?.message || 'Unknown error'));
    }
  };

  // Delete Asset
  const handleDeleteAsset = async (id: string) => {
    if (!window.confirm('Are you sure you want to retire and remove this IT asset?')) return;
    try {
      await api.deleteItAsset(id);
      loadData();
    } catch (err: any) {
      alert('Error deleting asset: ' + (err?.message || ''));
    }
  };

  // Create Support Ticket
  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createItTicket({
        ...ticketForm,
        requesterId: user?.username || 'user',
        requesterName: user?.name || 'Staff Member',
        requesterDepartment: user?.department || 'General',
      } as any);
      setShowTicketModal(false);
      setTicketForm({
        title: '',
        description: '',
        category: 'his-erp',
        priority: 'medium',
        assetId: '',
      });
      loadData();
    } catch (err: any) {
      alert('Error creating support ticket: ' + (err?.message || ''));
    }
  };

  // Resolve Ticket
  const handleResolveTicketSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolvingTicket) return;
    try {
      await api.updateItTicket(resolvingTicket._id || resolvingTicket.ticketNumber, {
        status: 'resolved',
        resolutionNotes,
        assignedTechnician: user?.name || 'IT Support',
        resolvedAt: new Date().toISOString(),
      });
      setShowResolveModal(false);
      setResolvingTicket(null);
      setResolutionNotes('');
      loadData();
    } catch (err: any) {
      alert('Error resolving ticket: ' + (err?.message || ''));
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-600 to-blue-700 text-white flex items-center justify-center shadow-md shadow-indigo-500/20">
            <Cpu className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-extrabold text-slate-900">IT Infrastructure & Technical Services</h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                IT Command Center
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Hardware asset tracking, medical workstation maintenance, network devices, and hospital ERP helpdesk.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              setEditingAsset(null);
              setAssetForm({
                name: '',
                category: 'desktop',
                brand: '',
                model: '',
                serialNumber: '',
                purchaseDate: new Date().toISOString().split('T')[0],
                warrantyExpiry: '2028-12-31',
                cost: 1500,
                assignedToName: '',
                department: 'General',
                location: 'Main Medical Center',
                status: 'active',
                ipAddress: '',
              });
              setShowAssetModal(true);
            }}
            className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold shadow-md shadow-indigo-600/20 flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add IT Asset
          </button>

          <button
            onClick={() => setShowTicketModal(true)}
            className="px-3.5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-600/20 flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Ticket className="w-4 h-4" />
            Open Support Ticket
          </button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold">Total IT Assets</span>
            <Laptop className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900 mt-2 font-mono">{stats?.totalAssets ?? assets.length}</p>
          <span className="text-[11px] text-emerald-600 font-medium">{stats?.activeAssets ?? assets.length} Active in Service</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold">Open Support Tickets</span>
            <Ticket className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-extrabold text-amber-600 mt-2 font-mono">{stats?.openTickets ?? 1}</p>
          <span className="text-[11px] text-slate-400">Awaiting technician assignment</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold">In-Progress Tickets</span>
            <Wrench className="w-4 h-4 text-indigo-600" />
          </div>
          <p className="text-2xl font-extrabold text-indigo-600 mt-2 font-mono">{stats?.inProgressTickets ?? 1}</p>
          <span className="text-[11px] text-blue-600 font-medium">Under active troubleshooting</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold">Hospital Network Health</span>
            <Wifi className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-extrabold text-emerald-600 mt-2 font-mono">99.98%</p>
          <span className="text-[11px] text-emerald-600 font-medium">All 4 Core Switches Online</span>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-1 border-b border-slate-200 bg-white px-3 py-1.5 rounded-xl shadow-xs">
        {[
          { id: 'assets', label: 'IT Assets Registry', icon: Laptop },
          { id: 'tickets', label: 'Helpdesk & Support Tickets', icon: Ticket },
          { id: 'network', label: 'Network & Devices Monitor', icon: Server },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/30'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab 1: IT Assets Registry */}
      {activeTab === 'assets' && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
            <form onSubmit={handleSearchSubmit} className="relative flex-1 max-w-md w-full">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search by asset name, asset ID, serial # or assigned staff..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </form>

            <div className="flex items-center gap-2 w-full md:w-auto">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:ring-2 focus:ring-indigo-500"
              >
                <option value="all">All Categories</option>
                <option value="laptop">Laptops</option>
                <option value="desktop">Desktops</option>
                <option value="medical-monitor">Diagnostic Monitors</option>
                <option value="switch">Switches & Routers</option>
                <option value="server">Servers</option>
                <option value="printer">Printers</option>
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:ring-2 focus:ring-indigo-500"
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="in-maintenance">In Maintenance</option>
                <option value="in-stock">In Stock</option>
                <option value="retired">Retired</option>
              </select>

              <button
                onClick={loadData}
                className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl transition-colors cursor-pointer"
                title="Refresh Assets"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {/* Assets Grid / Table */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-100 text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="px-4 py-3">Asset Code</th>
                    <th className="px-4 py-3">Device / Name</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Serial Number</th>
                    <th className="px-4 py-3">Assigned To</th>
                    <th className="px-4 py-3">Location</th>
                    <th className="px-4 py-3">Warranty Expiry</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {assets.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="text-center py-12 text-slate-400">
                        No IT assets found matching the criteria.
                      </td>
                    </tr>
                  ) : (
                    assets.map((asset) => (
                      <tr key={asset._id || asset.assetId} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-4 py-3 font-mono font-bold text-indigo-700">{asset.assetId}</td>
                        <td className="px-4 py-3">
                          <p className="font-bold text-slate-900">{asset.name}</p>
                          <p className="text-[11px] text-slate-400">{asset.brand} {asset.model}</p>
                        </td>
                        <td className="px-4 py-3 capitalize text-slate-600 font-medium">
                          {asset.category.replace('-', ' ')}
                        </td>
                        <td className="px-4 py-3 font-mono text-slate-600">{asset.serialNumber}</td>
                        <td className="px-4 py-3">
                          {asset.assignedToName ? (
                            <div>
                              <p className="font-semibold text-slate-900">{asset.assignedToName}</p>
                              <p className="text-[10px] text-slate-400">{asset.department}</p>
                            </div>
                          ) : (
                            <span className="text-slate-400 italic">Unassigned (Pool)</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-slate-600">{asset.location || 'Central Facility'}</td>
                        <td className="px-4 py-3 font-mono text-slate-600">{asset.warrantyExpiry}</td>
                        <td className="px-4 py-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                              asset.status === 'active'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : asset.status === 'in-maintenance'
                                ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                : 'bg-slate-100 text-slate-600 border border-slate-200'
                            }`}
                          >
                            {asset.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => {
                                setEditingAsset(asset);
                                setAssetForm({
                                  name: asset.name,
                                  category: asset.category,
                                  brand: asset.brand,
                                  model: asset.model,
                                  serialNumber: asset.serialNumber,
                                  purchaseDate: asset.purchaseDate,
                                  warrantyExpiry: asset.warrantyExpiry,
                                  cost: asset.cost,
                                  assignedToName: asset.assignedToName || '',
                                  department: asset.department,
                                  location: asset.location,
                                  status: asset.status,
                                  ipAddress: asset.ipAddress || '',
                                });
                                setShowAssetModal(true);
                              }}
                              className="p-1 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors cursor-pointer"
                              title="Edit Asset"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteAsset(asset._id || asset.assetId)}
                              className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                              title="Delete Asset"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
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
        </div>
      )}

      {/* Tab 2: Helpdesk & Support Tickets */}
      {activeTab === 'tickets' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Hospital IT Helpdesk Tickets</h3>
                <p className="text-xs text-slate-500">Track and resolve hardware, software, and HIS incidents</p>
              </div>
            </div>

            <div className="divide-y divide-slate-100">
              {tickets.length === 0 ? (
                <div className="p-12 text-center text-slate-400 text-xs">
                  No support tickets logged.
                </div>
              ) : (
                tickets.map((t) => (
                  <div key={t._id || t.ticketNumber} className="p-4 hover:bg-slate-50/80 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-xs text-indigo-700">{t.ticketNumber}</span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                            t.priority === 'urgent'
                              ? 'bg-rose-100 text-rose-800 border border-rose-200'
                              : t.priority === 'high'
                              ? 'bg-amber-100 text-amber-800 border border-amber-200'
                              : 'bg-blue-50 text-blue-700 border border-blue-200'
                          }`}
                        >
                          {t.priority}
                        </span>
                        <h4 className="text-xs font-bold text-slate-900">{t.title}</h4>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">{t.description}</p>
                      <div className="flex items-center gap-3 text-[11px] text-slate-400 pt-1">
                        <span>Requester: <strong>{t.requesterName}</strong> ({t.requesterDepartment})</span>
                        <span>•</span>
                        <span>Assigned: <strong>{t.assignedTechnician || 'Unassigned'}</strong></span>
                        {t.resolutionNotes && (
                          <>
                            <span>•</span>
                            <span className="text-emerald-600 font-medium">Resolved: {t.resolutionNotes}</span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${
                          t.status === 'resolved' || t.status === 'closed'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : t.status === 'in-progress'
                            ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {t.status}
                      </span>

                      {t.status !== 'resolved' && t.status !== 'closed' && (
                        <button
                          onClick={() => {
                            setResolvingTicket(t);
                            setShowResolveModal(true);
                          }}
                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold shadow-xs transition-colors cursor-pointer"
                        >
                          Resolve Ticket
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Network & Devices Monitor */}
      {activeTab === 'network' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Server className="w-4 h-4 text-indigo-600" />
                  Core Hospital Servers & Gateways
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700">
                  ALL OPERATIONAL
                </span>
              </div>

              <div className="space-y-2 text-xs">
                {[
                  { name: 'PACS Medical Imaging Storage Server', ip: '192.168.1.10', ping: '1.2ms', status: 'Online' },
                  { name: 'Hospital ERP / MongoDB Primary Node', ip: '192.168.1.20', ping: '0.8ms', status: 'Online' },
                  { name: 'Biometric Attendance Gateway Broker', ip: '192.168.1.35', ping: '2.4ms', status: 'Online' },
                  { name: 'Laboratory LIMS Analyzer Interface', ip: '192.168.2.14', ping: '1.6ms', status: 'Online' },
                ].map((node) => (
                  <div key={node.name} className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                    <div>
                      <p className="font-bold text-slate-900">{node.name}</p>
                      <p className="text-[11px] font-mono text-slate-500">{node.ip}</p>
                    </div>
                    <div className="text-right">
                      <span className="font-mono text-emerald-600 font-bold text-[11px]">{node.ping}</span>
                      <span className="block text-[10px] text-emerald-600">● {node.status}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Wifi className="w-4 h-4 text-blue-600" />
                  Ward Access Points & Switches
                </h3>
                <span className="text-xs text-slate-500 font-mono">Subnet: 192.168.10.0/24</span>
              </div>

              <div className="space-y-2 text-xs">
                {[
                  { name: 'Cisco Core Switch - Data Center Rack 1', ports: '48/48 Ports Active', load: '18% Load' },
                  { name: 'ICU & CCU Medical Telemetry Switch', ports: '24/24 Ports Active', load: '34% Load' },
                  { name: 'OPD & Pharmacy Access Point Cluster', ports: '12 APs Online', load: '450 Clients' },
                  { name: 'Emergency Triage WiFi Gateway', ports: '8 APs Online', load: '120 Clients' },
                ].map((sw) => (
                  <div key={sw.name} className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                    <div>
                      <p className="font-bold text-slate-900">{sw.name}</p>
                      <p className="text-[11px] text-slate-500">{sw.ports}</p>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-mono font-bold text-[11px]">
                      {sw.load}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Asset Modal */}
      {showAssetModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                {editingAsset ? 'Edit IT Hardware Asset' : 'Register New IT Asset'}
              </h3>
              <button onClick={() => setShowAssetModal(false)} className="text-slate-400 hover:text-slate-600 font-bold cursor-pointer">
                ×
              </button>
            </div>

            <form onSubmit={handleSaveAsset} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Asset Name</label>
                  <input
                    type="text"
                    required
                    value={assetForm.name}
                    onChange={(e) => setAssetForm({ ...assetForm, name: e.target.value })}
                    placeholder="e.g. Dell Precision 3660 Workstation"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Category</label>
                  <select
                    value={assetForm.category}
                    onChange={(e) => setAssetForm({ ...assetForm, category: e.target.value as any })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  >
                    <option value="desktop">Desktop Workstation</option>
                    <option value="laptop">Medical Laptop</option>
                    <option value="medical-monitor">Diagnostic Monitor</option>
                    <option value="server">Server</option>
                    <option value="switch">Switch / Router</option>
                    <option value="printer">Barcode / Label Printer</option>
                    <option value="ups">UPS Power Backup</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Brand / Manufacturer</label>
                  <input
                    type="text"
                    required
                    value={assetForm.brand}
                    onChange={(e) => setAssetForm({ ...assetForm, brand: e.target.value })}
                    placeholder="Dell, Cisco, HP, Barco"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Model</label>
                  <input
                    type="text"
                    required
                    value={assetForm.model}
                    onChange={(e) => setAssetForm({ ...assetForm, model: e.target.value })}
                    placeholder="Model specification"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Serial Number</label>
                  <input
                    type="text"
                    required
                    value={assetForm.serialNumber}
                    onChange={(e) => setAssetForm({ ...assetForm, serialNumber: e.target.value })}
                    placeholder="Unique device SN"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Purchase Date</label>
                  <input
                    type="date"
                    required
                    value={assetForm.purchaseDate}
                    onChange={(e) => setAssetForm({ ...assetForm, purchaseDate: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Warranty Expiry</label>
                  <input
                    type="date"
                    required
                    value={assetForm.warrantyExpiry}
                    onChange={(e) => setAssetForm({ ...assetForm, warrantyExpiry: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Cost ($)</label>
                  <input
                    type="number"
                    required
                    value={assetForm.cost}
                    onChange={(e) => setAssetForm({ ...assetForm, cost: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Assigned Staff Name</label>
                  <input
                    type="text"
                    value={assetForm.assignedToName}
                    onChange={(e) => setAssetForm({ ...assetForm, assignedToName: e.target.value })}
                    placeholder="e.g. Dr. Sarah Smith"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Physical Location</label>
                  <input
                    type="text"
                    value={assetForm.location}
                    onChange={(e) => setAssetForm({ ...assetForm, location: e.target.value })}
                    placeholder="Room 304, Server Bay 1"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Status</label>
                  <select
                    value={assetForm.status}
                    onChange={(e) => setAssetForm({ ...assetForm, status: e.target.value as any })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  >
                    <option value="active">Active</option>
                    <option value="in-maintenance">In Maintenance</option>
                    <option value="in-stock">In Stock / Storage</option>
                    <option value="retired">Retired</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAssetModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold shadow-md shadow-indigo-600/30 transition-colors cursor-pointer"
                >
                  Save Asset
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Support Ticket Modal */}
      {showTicketModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Open Technical Support Ticket</h3>
              <button onClick={() => setShowTicketModal(false)} className="text-slate-400 hover:text-slate-600 font-bold cursor-pointer">
                ×
              </button>
            </div>

            <form onSubmit={handleCreateTicket} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Issue Subject</label>
                <input
                  type="text"
                  required
                  value={ticketForm.title}
                  onChange={(e) => setTicketForm({ ...ticketForm, title: e.target.value })}
                  placeholder="e.g. Workstation unable to reach PACS archive server"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Category</label>
                  <select
                    value={ticketForm.category}
                    onChange={(e) => setTicketForm({ ...ticketForm, category: e.target.value as any })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  >
                    <option value="his-erp">HIS ERP & EMR Software</option>
                    <option value="hardware">Hardware / Computer</option>
                    <option value="network">Network & Internet</option>
                    <option value="printer">Label / Barcode Printer</option>
                    <option value="access">Access & Account Permissions</option>
                    <option value="security">Security Incident</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Priority</label>
                  <select
                    value={ticketForm.priority}
                    onChange={(e) => setTicketForm({ ...ticketForm, priority: e.target.value as any })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  >
                    <option value="low">Low Priority</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent / Clinical Critical</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Detailed Description</label>
                <textarea
                  rows={3}
                  required
                  value={ticketForm.description}
                  onChange={(e) => setTicketForm({ ...ticketForm, description: e.target.value })}
                  placeholder="Describe symptoms, error codes, and steps to reproduce..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowTicketModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold shadow-md shadow-indigo-600/30 transition-colors cursor-pointer"
                >
                  Submit Support Ticket
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Resolve Ticket Modal */}
      {showResolveModal && resolvingTicket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Resolve IT Ticket #{resolvingTicket.ticketNumber}</h3>
              <button onClick={() => setShowResolveModal(false)} className="text-slate-400 hover:text-slate-600 font-bold cursor-pointer">
                ×
              </button>
            </div>

            <form onSubmit={handleResolveTicketSubmit} className="space-y-3 text-xs">
              <p className="text-slate-600">
                <strong>Issue:</strong> {resolvingTicket.title}
              </p>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Resolution & Corrective Actions</label>
                <textarea
                  rows={4}
                  required
                  value={resolutionNotes}
                  onChange={(e) => setResolutionNotes(e.target.value)}
                  placeholder="Document hardware replacement, config adjustment, or network restart..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowResolveModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold shadow-md shadow-emerald-600/30 transition-colors cursor-pointer"
                >
                  Mark as Resolved
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
