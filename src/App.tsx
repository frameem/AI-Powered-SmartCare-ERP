/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { DatabaseStatusBanner } from './components/DatabaseStatusBanner';
import { Navbar } from './components/Navbar';
import { Sidebar, ModuleType } from './components/Sidebar';
import { DashboardView } from './components/DashboardView';
import { PatientsView } from './components/PatientsView';
import { DoctorsOpdView } from './components/DoctorsOpdView';
import { IpdBedsView } from './components/IpdBedsView';
import { LaboratoryView } from './components/LaboratoryView';
import { PharmacyView } from './components/PharmacyView';
import { InventoryView } from './components/InventoryView';
import { HrmView } from './components/HrmView';
import { PayrollView } from './components/PayrollView';
import { BillingAccountsView } from './components/BillingAccountsView';
import { AuditLogsView } from './components/AuditLogsView';
import { AiAssistantView } from './components/AiAssistantView';
import { LoginPage } from './components/LoginPage';
import { EmployeeSelfServiceView } from './components/EmployeeSelfServiceView';
import { ItManagementView } from './components/ItManagementView';
import { ReportCenterView } from './components/ReportCenterView';
import { AccessControl } from './components/AccessControl';
import { ChangeDefaultPasswordModal } from './components/ChangeDefaultPasswordModal';
import {
  ShieldCheck,
  Bell,
  X,
  CheckCircle2,
  AlertTriangle,
  Info,
  Clock,
  Sparkles,
  ExternalLink,
  Flame,
} from 'lucide-react';
import { api } from './services/api';
import { SystemNotification } from './types';

const HospitalAppContent: React.FC = () => {
  const [activeModule, setActiveModule] = useState<ModuleType>('dashboard');
  const [notifications, setNotifications] = useState<SystemNotification[]>([]);
  const [showNotificationsModal, setShowNotificationsModal] = useState(false);
  const { user, dbStatus, isAuthenticated, isLoading, mustChangePassword } = useAuth();

  // Load system notifications
  useEffect(() => {
    if (!isAuthenticated) return;
    const fetchNotifications = async () => {
      try {
        const notifs = await api.getNotifications();
        if (Array.isArray(notifs)) {
          setNotifications(notifs);
        }
      } catch (err) {
        console.error('Could not fetch notifications:', err);
      }
    };

    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, [isAuthenticated]);

  // If initial auth check in progress
  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-white font-['Plus_Jakarta_Sans',sans-serif]">
        <div className="w-12 h-12 border-3 border-blue-500/30 border-t-blue-500 rounded-full animate-spin mb-4" />
        <p className="text-sm font-bold text-slate-200">Initializing Hospital ERP...</p>
        <p className="text-xs text-slate-500 mt-1">Verifying MongoDB session & RBAC clearances</p>
      </div>
    );
  }

  // If user is not authenticated, show the single unified login page
  if (!isAuthenticated) {
    return <LoginPage />;
  }

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleMarkAsRead = async (id: string) => {
    try {
      await api.markNotificationRead(id);
      setNotifications((prev) =>
        prev.map((n) => ((n._id === id || n.id === id) ? { ...n, read: true } : n))
      );
    } catch (err) {
      console.error('Error marking notification as read:', err);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      const unreadList = notifications.filter((n) => !n.read);
      await Promise.all(
        unreadList.map((n) => api.markNotificationRead(n._id || n.id || ''))
      );
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch (err) {
      console.error('Error marking all as read:', err);
    }
  };

  const renderModuleView = () => {
    switch (activeModule) {
      case 'dashboard':
        return (
          <DashboardView
            onNavigate={(mod) => setActiveModule(mod)}
            onOpenAiCopilot={() => setActiveModule('ai-assistant')}
          />
        );
      case 'patients':
        return <PatientsView />;
      case 'doctors-opd':
        return <DoctorsOpdView />;
      case 'ipd-beds':
        return <IpdBedsView />;
      case 'laboratory':
        return <LaboratoryView />;
      case 'pharmacy':
        return <PharmacyView />;
      case 'inventory':
        return <InventoryView />;
      case 'hrm':
        return <HrmView />;
      case 'payroll':
        return <PayrollView />;
      case 'self-service':
        return <EmployeeSelfServiceView />;
      case 'it-management':
        return <ItManagementView />;
      case 'billing':
      case 'accounts':
        return <BillingAccountsView />;
      case 'reports':
        return <ReportCenterView />;
      case 'users':
      case 'access-control':
        return <AccessControl />;
      case 'audit-logs':
        return <AuditLogsView />;
      case 'ai-assistant':
        return <AiAssistantView />;
      default:
        return (
          <DashboardView
            onNavigate={(mod) => setActiveModule(mod)}
            onOpenAiCopilot={() => setActiveModule('ai-assistant')}
          />
        );
    }
  };

  return (
    <div className="flex h-screen bg-slate-100 font-['Plus_Jakarta_Sans',sans-serif] text-slate-900 antialiased overflow-hidden select-none">
      {/* First-Login Mandatory Password Change Modal */}
      {mustChangePassword && <ChangeDefaultPasswordModal />}

      {/* Sidebar Navigation */}
      <Sidebar
        activeModule={activeModule}
        onSelectModule={setActiveModule}
        onOpenAiCopilot={() => setActiveModule('ai-assistant')}
      />

      {/* Main Screen Content Area */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Unified Application Navbar */}
        <Navbar
          activeModule={activeModule}
          unreadNotificationsCount={unreadCount}
          onOpenAiCopilot={() => setActiveModule('ai-assistant')}
          onOpenNotifications={() => setShowNotificationsModal(true)}
        />

        {/* Database Connectivity Barrier Banner */}
        <DatabaseStatusBanner />

        {/* Main Scrollable Canvas */}
        <main className="flex-1 overflow-y-auto bg-slate-50/90 select-text">
          {renderModuleView()}
        </main>

        {/* Footer Bar with Compliance Status */}
        <footer className="h-7 bg-white border-t border-slate-200/80 px-4 flex items-center justify-between text-[11px] text-slate-500 shrink-0">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5 font-medium text-slate-600">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              HIPAA & HL7 Compliant Data Encryption
            </span>
            <span className="text-slate-300">•</span>
            <span className="hidden md:inline text-slate-500">
              Database: <strong className="text-emerald-700">{dbStatus.connected ? 'MongoDB Live' : 'Connecting...'}</strong>
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="font-semibold text-slate-700">Hospital ERP v3.8.2</span>
            <span className="text-slate-300">•</span>
            <span className="font-mono text-slate-700">
              User:{' '}
              <strong className="text-slate-900 font-semibold">{user?.name || 'Staff User'}</strong> (
              <span className="text-blue-700 font-medium">{user?.role || 'Administrator'}</span>)
            </span>
          </div>
        </footer>
      </div>

      {/* Notifications Slide-Over Drawer / Modal */}
      {showNotificationsModal && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col border-l border-slate-200 animate-in slide-in-from-right duration-200">
            {/* Header */}
            <div className="p-4 border-b border-slate-200/80 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center">
                  <Bell className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Hospital Notifications</h3>
                  <p className="text-xs text-slate-500">
                    {unreadCount} unread system alert{unreadCount !== 1 ? 's' : ''}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {unreadCount > 0 && (
                  <button
                    onClick={handleMarkAllAsRead}
                    className="text-xs font-semibold text-blue-600 hover:text-blue-800 transition-colors"
                  >
                    Mark all read
                  </button>
                )}
                <button
                  onClick={() => setShowNotificationsModal(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Notifications List */}
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
              {notifications.length === 0 ? (
                <div className="p-8 text-center text-slate-400 text-xs">
                  No notifications to display at this time.
                </div>
              ) : (
                notifications.map((n) => {
                  const id = n._id || n.id || '';
                  return (
                    <div
                      key={id}
                      onClick={() => !n.read && handleMarkAsRead(id)}
                      className={`p-4 transition-colors cursor-pointer hover:bg-slate-50 flex items-start gap-3 ${
                        !n.read ? 'bg-blue-50/40' : ''
                      }`}
                    >
                      <div
                        className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                          n.type === 'critical' || n.type === 'emergency'
                            ? 'bg-rose-100 text-rose-600'
                            : n.type === 'warning'
                            ? 'bg-amber-100 text-amber-600'
                            : n.type === 'success'
                            ? 'bg-emerald-100 text-emerald-600'
                            : 'bg-blue-100 text-blue-600'
                        }`}
                      >
                        {n.type === 'critical' || n.type === 'emergency' ? (
                          <Flame className="w-3.5 h-3.5" />
                        ) : n.type === 'warning' ? (
                          <AlertTriangle className="w-3.5 h-3.5" />
                        ) : n.type === 'success' ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <Info className="w-3.5 h-3.5" />
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1 mb-0.5">
                          <p
                            className={`text-xs font-semibold truncate ${
                              !n.read ? 'text-slate-900 font-bold' : 'text-slate-700'
                            }`}
                          >
                            {n.title}
                          </p>
                          <span className="text-[10px] text-slate-400 shrink-0 flex items-center gap-1">
                            <Clock className="w-2.5 h-2.5" />
                            {new Date(n.createdAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-600 leading-snug line-clamp-2">
                          {n.message}
                        </p>
                        {n.module && (
                          <span className="inline-block mt-1.5 px-1.5 py-0.5 rounded text-[9px] font-medium bg-slate-100 text-slate-600 uppercase tracking-wider">
                            {n.module}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export function App() {
  return (
    <AuthProvider>
      <HospitalAppContent />
    </AuthProvider>
  );
}

export default App;
