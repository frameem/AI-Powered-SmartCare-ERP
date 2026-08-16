import React from 'react';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  Users,
  Stethoscope,
  BedDouble,
  FlaskConical,
  Pill,
  PackageCheck,
  UserCog,
  Banknote,
  Receipt,
  Landmark,
  ShieldAlert,
  Sparkles,
  ChevronRight,
  Laptop,
  BarChart3,
  UserCheck,
  ShieldCheck,
  KeyRound,
  Lock,
} from 'lucide-react';

export type ModuleType =
  | 'dashboard'
  | 'patients'
  | 'doctors-opd'
  | 'ipd-beds'
  | 'laboratory'
  | 'pharmacy'
  | 'inventory'
  | 'hrm'
  | 'payroll'
  | 'self-service'
  | 'it-management'
  | 'billing'
  | 'accounts'
  | 'reports'
  | 'users'
  | 'access-control'
  | 'audit-logs'
  | 'ai-assistant';

interface SidebarProps {
  activeModule: ModuleType;
  onSelectModule: (module: ModuleType) => void;
  onOpenAiCopilot: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeModule,
  onSelectModule,
  onOpenAiCopilot,
}) => {
  const { user, hasPermission, hasModuleAccess } = useAuth();

  const isSuperAdmin = user?.role === 'Super Admin';

  const navSections = [
    {
      title: 'OVERVIEW',
      items: [
        {
          id: 'dashboard' as ModuleType,
          label: 'Executive Dashboard',
          icon: LayoutDashboard,
          perm: 'reports.view',
          moduleKey: 'dashboard',
        },
      ],
    },
    {
      title: 'CLINICAL CARE',
      items: [
        {
          id: 'patients' as ModuleType,
          label: 'Patient Directory & EMR',
          icon: Users,
          perm: 'patients.view',
          moduleKey: 'patients',
        },
        {
          id: 'doctors-opd' as ModuleType,
          label: 'Doctors & OPD Console',
          icon: Stethoscope,
          perm: 'opd.view',
          moduleKey: 'opd',
        },
        {
          id: 'ipd-beds' as ModuleType,
          label: 'IPD & Bed Matrix',
          icon: BedDouble,
          perm: 'ipd.view',
          moduleKey: 'ipd',
        },
      ],
    },
    {
      title: 'DIAGNOSTICS & PHARMA',
      items: [
        {
          id: 'laboratory' as ModuleType,
          label: 'Laboratory & Tests',
          icon: FlaskConical,
          perm: 'laboratory.view',
          moduleKey: 'laboratory',
        },
        {
          id: 'pharmacy' as ModuleType,
          label: 'Pharmacy & Drug POS',
          icon: Pill,
          perm: 'pharmacy.view',
          moduleKey: 'pharmacy',
        },
        {
          id: 'inventory' as ModuleType,
          label: 'Hospital Supplies',
          icon: PackageCheck,
          perm: 'inventory.view',
          moduleKey: 'inventory',
        },
      ],
    },
    {
      title: 'ADMIN & FINANCE',
      items: [
        {
          id: 'hrm' as ModuleType,
          label: 'HRM & Employee Base',
          icon: UserCog,
          perm: 'employees.view',
          moduleKey: 'hrms',
        },
        {
          id: 'payroll' as ModuleType,
          label: 'Payroll Processing',
          icon: Banknote,
          perm: 'payroll.view',
          moduleKey: 'hrms',
        },
        {
          id: 'self-service' as ModuleType,
          label: 'My Staff Portal & ID',
          icon: UserCheck,
          perm: 'patients.view',
          moduleKey: 'dashboard',
        },
        {
          id: 'it-management' as ModuleType,
          label: 'IT Assets & Telemetry',
          icon: Laptop,
          perm: 'inventory.view',
          moduleKey: 'it',
        },
        {
          id: 'billing' as ModuleType,
          label: 'Billing & Invoicing',
          icon: Receipt,
          perm: 'billing.view',
          moduleKey: 'billing',
        },
        {
          id: 'accounts' as ModuleType,
          label: 'Accounts & Ledger',
          icon: Landmark,
          perm: 'accounts.view',
          moduleKey: 'accounts',
        },
        {
          id: 'reports' as ModuleType,
          label: 'Institutional Reports',
          icon: BarChart3,
          perm: 'reports.view',
          moduleKey: 'reports',
        },
      ],
    },
    {
      title: 'SUPER ADMIN GOVERNANCE',
      items: [
        {
          id: 'access-control' as ModuleType,
          label: 'Access Control & RBAC',
          icon: KeyRound,
          perm: 'users.manage',
          moduleKey: 'accessControl',
        },
        {
          id: 'audit-logs' as ModuleType,
          label: 'Compliance Audit Logs',
          icon: ShieldAlert,
          perm: 'audit.view',
          moduleKey: 'accessControl',
        },
      ],
    },
  ];

  return (
    <aside
      id="main-sidebar"
      className="w-64 bg-white border-r border-slate-200/80 flex flex-col shrink-0 h-[calc(100vh-4rem)] overflow-y-auto"
    >
      <div className="p-3.5 space-y-6 flex-1">
        {navSections.map((section, sIdx) => {
          // If section is Super Admin Governance, only show if user has users.manage or is Super Admin
          if (section.title === 'SUPER ADMIN GOVERNANCE' && !isSuperAdmin && !hasPermission('users.manage')) {
            return null;
          }

          return (
            <div key={sIdx} className="space-y-1">
              <h3 className="px-3 text-[11px] font-bold text-slate-400 tracking-wider">
                {section.title}
              </h3>
              <div className="space-y-0.5 mt-1">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeModule === item.id;
                  const isAllowed = isSuperAdmin || hasPermission(item.perm) || hasModuleAccess(item.moduleKey);

                  // If user has no access to this module, don't show or render disabled
                  if (!isAllowed && !isSuperAdmin && item.id !== 'self-service' && item.id !== 'dashboard') {
                    return null;
                  }

                  return (
                    <button
                      key={item.id}
                      id={`nav-item-${item.id}`}
                      onClick={() => onSelectModule(item.id)}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                        isActive
                          ? 'bg-blue-600 text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <Icon
                          className={`w-4 h-4 ${
                            isActive ? 'text-white' : 'text-slate-400 group-hover:text-slate-600'
                          }`}
                        />
                        <span>{item.label}</span>
                      </div>
                      {isActive && <ChevronRight className="w-3.5 h-3.5 text-blue-200" />}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* AI Quick Banner */}
      <div className="p-3.5 border-t border-slate-200/80 bg-slate-50/70">
        <button
          id="btn-sidebar-ai-assistant"
          onClick={onOpenAiCopilot}
          className="w-full p-3 bg-gradient-to-br from-indigo-900 via-slate-900 to-blue-950 text-white rounded-xl text-left shadow-xs hover:shadow transition-all group cursor-pointer"
        >
          <div className="flex items-center justify-between mb-1">
            <span className="flex items-center gap-1.5 text-xs font-bold text-indigo-200">
              <Sparkles className="w-3.5 h-3.5 text-amber-300 animate-spin" />
              Gemini Clinical Copilot
            </span>
            <span className="px-1.5 py-0.2 text-[9px] bg-indigo-500/30 text-indigo-300 font-bold rounded">
              Online
            </span>
          </div>
          <p className="text-[11px] text-slate-300 leading-tight">
            Differential diagnosis, drug interaction checks & AI clinical notes.
          </p>
        </button>
      </div>
    </aside>
  );
};
