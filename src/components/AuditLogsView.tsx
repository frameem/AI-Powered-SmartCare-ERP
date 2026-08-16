import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { AuditLog } from '../types';
import {
  ShieldAlert,
  Search,
  Filter,
  Clock,
  User,
  Activity,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';

export const AuditLogsView: React.FC = () => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [moduleFilter, setModuleFilter] = useState('all');
  const [search, setSearch] = useState('');

  useEffect(() => {
    loadLogs();
  }, [moduleFilter]);

  const loadLogs = async () => {
    try {
      setLoading(true);
      const data = await api.getAuditLogs({
        module: moduleFilter !== 'all' ? moduleFilter : undefined,
      });
      setLogs(Array.isArray(data) ? data : (data as any)?.data || []);
    } catch (error) {
      console.error('Error loading audit logs:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredLogs = logs.filter(
    (l) =>
      l.action.toLowerCase().includes(search.toLowerCase()) ||
      l.userName.toLowerCase().includes(search.toLowerCase()) ||
      l.details?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div id="view-audit-logs" className="p-4 sm:p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-slate-800" />
            <h1 className="text-lg sm:text-xl font-bold text-slate-900">
              HIPAA & Clinical Compliance Audit Logs
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Immutable security event logs tracking medical records access, prescriptions, billing & pharmacy transactions
          </p>
        </div>

        <button
          onClick={loadLogs}
          className="inline-flex items-center gap-2 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh Logs
        </button>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by Action, Staff Member, or Description..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm"
          />
        </div>

        <select
          value={moduleFilter}
          onChange={(e) => setModuleFilter(e.target.value)}
          className="px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700"
        >
          <option value="all">All Modules</option>
          <option value="Auth">Auth / Security</option>
          <option value="OPD">OPD Clinic</option>
          <option value="IPD">IPD Admissions</option>
          <option value="Laboratory">Laboratory</option>
          <option value="Pharmacy">Pharmacy</option>
          <option value="Billing">Billing & Ledger</option>
          <option value="HRM">HRM</option>
          <option value="Payroll">Payroll</option>
        </select>
      </div>

      {/* Logs Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase">
              <th className="p-3.5">Timestamp</th>
              <th className="p-3.5">User & Role</th>
              <th className="p-3.5">Module</th>
              <th className="p-3.5">Action Executed</th>
              <th className="p-3.5">Event Details</th>
              <th className="p-3.5">IP Address</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-mono">
            {filteredLogs.map((log, idx) => (
              <tr key={log._id || idx} className="hover:bg-slate-50">
                <td className="p-3.5 text-slate-500 whitespace-nowrap">
                  {new Date(log.timestamp).toLocaleString()}
                </td>

                <td className="p-3.5 font-sans">
                  <p className="font-bold text-slate-900">{log.userName}</p>
                  <p className="text-[10px] text-slate-500 font-semibold">{log.userRole?.toUpperCase()}</p>
                </td>

                <td className="p-3.5 font-sans">
                  <span className="px-2 py-0.5 bg-slate-100 text-slate-700 text-[10px] font-bold rounded">
                    {log.module}
                  </span>
                </td>

                <td className="p-3.5 font-bold text-slate-800 font-sans">{log.action}</td>

                <td className="p-3.5 text-slate-600 font-sans max-w-xs">{log.details || '—'}</td>

                <td className="p-3.5 text-slate-400 text-[11px]">{log.ipAddress || '127.0.0.1'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
