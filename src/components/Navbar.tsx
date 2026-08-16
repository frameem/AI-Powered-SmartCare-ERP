import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { DatabaseStatusBanner } from './DatabaseStatusBanner';
import {
  Activity,
  Sparkles,
  Bell,
  LogOut,
  ChevronDown,
  Shield,
  User,
  Key,
} from 'lucide-react';

interface NavbarProps {
  onOpenAiCopilot: () => void;
  onOpenNotifications: () => void;
  unreadNotificationsCount: number;
  activeModule: string;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenAiCopilot,
  onOpenNotifications,
  unreadNotificationsCount,
}) => {
  const { user, logout, setMustChangePassword } = useAuth();
  const [showUserMenu, setShowUserMenu] = useState(false);

  return (
    <header id="main-navbar" className="h-16 bg-white border-b border-slate-200/80 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30 shadow-xs">
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-700 via-indigo-600 to-teal-500 flex items-center justify-center text-white shadow-xs">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-slate-900 tracking-tight text-base sm:text-lg">
                SmartCare
              </span>
              <span className="px-1.5 py-0.5 text-[10px] uppercase font-bold tracking-wider bg-blue-100 text-blue-800 rounded">
                Hospital ERP v3.8
              </span>
            </div>
            <p className="text-[11px] text-slate-500 font-medium hidden sm:block">
              Integrated Hospital & Healthcare Enterprise System
            </p>
          </div>
        </div>

        <div className="hidden lg:block h-5 w-px bg-slate-200 mx-2" />

        <div className="hidden md:block">
          <DatabaseStatusBanner />
        </div>
      </div>

      <div className="flex items-center gap-2.5 sm:gap-3.5">
        {/* AI Medical Copilot Trigger */}
        <button
          id="btn-nav-ai-copilot"
          onClick={onOpenAiCopilot}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 bg-gradient-to-r from-indigo-600 via-indigo-700 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white rounded-xl text-xs sm:text-sm font-semibold shadow-xs transition-all transform hover:-translate-y-0.5 active:translate-y-0 cursor-pointer"
        >
          <Sparkles className="w-4 h-4 text-amber-300 animate-pulse" />
          <span>AI Clinical Copilot</span>
        </button>

        {/* Notifications */}
        <button
          id="btn-nav-notifications"
          onClick={onOpenNotifications}
          className="relative p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-all cursor-pointer"
          title="Notifications"
        >
          <Bell className="w-5 h-5" />
          {unreadNotificationsCount > 0 && (
            <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-rose-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center ring-2 ring-white animate-pulse">
              {unreadNotificationsCount}
            </span>
          )}
        </button>

        {/* User Profile Dropdown */}
        <div className="relative">
          <button
            id="btn-nav-user-menu"
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="flex items-center gap-2.5 p-1.5 pl-2.5 pr-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200/80 transition-all cursor-pointer text-left"
          >
            <div className="w-7 h-7 rounded-lg bg-indigo-100 text-indigo-700 font-bold text-xs flex items-center justify-center">
              {user?.name?.charAt(0) || 'U'}
            </div>
            <div className="hidden sm:block leading-tight">
              <p className="text-xs font-bold text-slate-800 truncate max-w-[120px]">
                {user?.name || 'Staff User'}
              </p>
              <p className="text-[10px] font-medium text-slate-500">
                {user?.role || 'User'}
              </p>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>

          {showUserMenu && (
            <div
              id="user-profile-dropdown"
              className="absolute right-0 mt-2 w-72 bg-white rounded-xl shadow-xl border border-slate-200 py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150"
            >
              <div className="px-4 py-3 border-b border-slate-100">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Authenticated Session
                  </span>
                  <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-100 text-emerald-800">
                    Active
                  </span>
                </div>
                <p className="text-sm font-bold text-slate-900">{user?.name}</p>
                <p className="text-xs text-slate-500 font-mono">@{user?.username} · {user?.employeeId || 'EMP-001'}</p>
                <div className="mt-2 flex flex-wrap gap-1">
                  <span className="px-2 py-0.5 bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-semibold rounded-md">
                    {user?.role}
                  </span>
                  <span className="px-2 py-0.5 bg-slate-100 text-slate-700 border border-slate-200 text-[10px] font-semibold rounded-md">
                    {user?.department}
                  </span>
                </div>
              </div>

              <div className="p-1">
                <button
                  onClick={() => {
                    setShowUserMenu(false);
                    setMustChangePassword(true);
                  }}
                  className="w-full text-left px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 rounded-lg flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <Key className="w-3.5 h-3.5 text-slate-500" />
                  Change Password
                </button>

                <button
                  onClick={() => {
                    logout();
                    setShowUserMenu(false);
                  }}
                  className="w-full text-left px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 rounded-lg flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
