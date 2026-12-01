import React from 'react';
import {
  LayoutDashboard,
  ShieldAlert,
  FileSpreadsheet,
  Banknote,
  ShieldCheck,
  Building2,
  Users,
} from 'lucide-react';

export type NavItem = 'dashboard' | 'approvals' | 'statutory' | 'billing';

interface SidebarProps {
  currentNav: NavItem;
  onSelectNav: (item: NavItem) => void;
  pendingL2Count?: number;
  escalatedCount?: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentNav,
  onSelectNav,
  pendingL2Count = 0,
  escalatedCount = 0,
}) => {
  const totalBadges = pendingL2Count + escalatedCount;

  const items = [
    { id: 'dashboard' as NavItem, label: 'Executive Dashboard', icon: <LayoutDashboard className="w-5 h-5" /> },
    {
      id: 'approvals' as NavItem,
      label: 'Approval Center',
      icon: <ShieldAlert className="w-5 h-5" />,
      badge: totalBadges,
    },
    { id: 'statutory' as NavItem, label: 'Statutory Filings (EPF/ESI)', icon: <FileSpreadsheet className="w-5 h-5" /> },
    { id: 'billing' as NavItem, label: 'Billing & Loan Commissions', icon: <Banknote className="w-5 h-5" /> },
  ];

  return (
    <aside className="w-64 bg-slate-950 border-r border-slate-800 flex flex-col h-screen sticky top-0">
      {/* Brand Header */}
      <div className="p-5 border-b border-slate-800 flex items-center space-x-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-sky-500 flex items-center justify-center shadow-lg shadow-indigo-600/30">
          <ShieldCheck className="w-6 h-6 text-white" />
        </div>
        <div>
          <h1 className="font-extrabold text-base tracking-tight text-white">ShortEdge Ops</h1>
          <span className="text-[10px] text-indigo-400 font-semibold uppercase tracking-wider block">
            Super Admin Console
          </span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="p-3 space-y-1.5 flex-1">
        {items.map((item) => {
          const isActive = currentNav === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelectNav(item.id)}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900'
              }`}
            >
              <div className="flex items-center space-x-3">
                {item.icon}
                <span>{item.label}</span>
              </div>
              {Boolean(item.badge && item.badge > 0) && (
                <span className="bg-rose-500 text-white text-[10px] font-bold px-1.5 py-0.2 rounded-full">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* System Status Footer */}
      <div className="p-4 border-t border-slate-800/80 bg-slate-950/60">
        <div className="flex items-center space-x-2 text-xs text-slate-400">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="font-semibold text-slate-300">Kerala 2026 Engine Active</span>
        </div>
        <p className="text-[10px] text-slate-500 mt-1">EPFO ₹25k Ceiling • Section 31(3)</p>
      </div>
    </aside>
  );
};
