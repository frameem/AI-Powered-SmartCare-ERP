import React from 'react';
import { useAuth } from '../context/AuthContext';
import { Database, AlertTriangle, CheckCircle2, RefreshCw } from 'lucide-react';

export const DatabaseStatusBanner: React.FC = () => {
  const { dbStatus, refreshDbStatus } = useAuth();

  if (!dbStatus.checked) {
    return null;
  }

  if (!dbStatus.connected) {
    return (
      <div id="db-error-barrier" className="fixed inset-0 z-50 bg-slate-900/90 backdrop-blur-md flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-rose-200 text-center">
          <div className="w-16 h-16 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold text-slate-900 mb-2">
            MongoDB Connection is required before continuing.
          </h2>
          <p className="text-sm text-slate-600 mb-6 leading-relaxed">
            The ERP backend requires a live MongoDB connection to persist clinical records, patient charts, and audit trails. Please check the backend database state.
          </p>
          <button
            onClick={() => refreshDbStatus()}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-xl transition-all shadow-sm"
          >
            <RefreshCw className="w-4 h-4" />
            Retry MongoDB Connection
          </button>
        </div>
      </div>
    );
  }

  return (
    <div id="db-status-badge" className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 border border-emerald-200/80 text-emerald-800 rounded-full text-xs font-medium">
      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
      <Database className="w-3.5 h-3.5 text-emerald-600" />
      <span>MongoDB: Active ({dbStatus.name || 'HospitalDB'})</span>
    </div>
  );
};
