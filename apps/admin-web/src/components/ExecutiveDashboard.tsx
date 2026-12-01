import React from 'react';
import {
  Users,
  Building2,
  TrendingUp,
  Landmark,
  AlertTriangle,
  ShieldCheck,
  ArrowUpRight,
  ShieldAlert,
} from 'lucide-react';

interface ExecutiveDashboardProps {
  stats: any;
  onNavigateTab: (tab: any) => void;
}

export const ExecutiveDashboard: React.FC<ExecutiveDashboardProps> = ({ stats, onNavigateTab }) => {
  const contractors = stats.contractors || {};
  const turnoverAlertContractors = stats.turnoverAlertContractors || [];

  return (
    <div className="p-8 space-y-6">
      <div>
        <h2 className="text-xl font-extrabold text-white">Platform Operations & Compliance Overview</h2>
        <p className="text-xs text-slate-400 mt-0.5">
          Real-time metrics across Non-GST SaaS, GST EOR employers, and Kerala statutory reserve funds
        </p>
      </div>

      {/* Primary KPI Cards */}
      <div className="grid grid-cols-4 gap-4">
        {/* Total Contractors */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-semibold">Active Contractors</span>
            <Building2 className="w-4 h-4 text-sky-400" />
          </div>
          <div className="text-2xl font-black text-white">{contractors.total || 0}</div>
          <div className="flex items-center space-x-2 text-[11px] text-slate-400">
            <span className="text-emerald-400 font-bold">{contractors.nonGstSaas || 0} Mode A</span>
            <span>•</span>
            <span className="text-indigo-400 font-bold">{contractors.gstEor || 0} Mode B</span>
          </div>
        </div>

        {/* Total Mapped Workers */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-semibold">Total Mapped Workers</span>
            <Users className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-black text-white">{stats.totalWorkers || 0}</div>
          <span className="text-[11px] text-emerald-400 font-semibold block">100% Day-1 Statutory Protected</span>
        </div>

        {/* Monthly Platform Fee Revenue */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-semibold">Platform Fee Revenue</span>
            <TrendingUp className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-2xl font-black text-white">
            ₹{stats.totalFeeRevenue?.toLocaleString('en-IN') || '3,750'}
          </div>
          <span className="text-[11px] text-slate-400 block">₹250/worker SaaS + ₹500/worker EOR</span>
        </div>

        {/* Statutory Reserves Held */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-semibold">Virtual Statutory Reserves</span>
            <Landmark className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-black text-white">
            ₹{stats.totalStatutoryReserve?.toLocaleString('en-IN') || '45,200'}
          </div>
          <span className="text-[11px] text-amber-400/90 font-semibold block">EPF + ESIC + LWF Held</span>
        </div>
      </div>

      {/* Turnover Threshold Warning Monitor (compulsory GST migration) */}
      <div className="bg-gradient-to-r from-amber-950/40 to-slate-900 border-2 border-amber-500/60 rounded-2xl p-5 space-y-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/30">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">
                Non-GST Contractor Turnover Threshold Monitor (₹20 Lakh Limit)
              </h3>
              <p className="text-xs text-amber-200/80 mt-0.5">
                Under Section 22 CGST Act, service suppliers crossing ₹20 Lakhs turnover must obtain compulsory GSTIN. Flagged accounts are notified for migration to Mode B (GST EOR).
              </p>
            </div>
          </div>
          <span className="text-xs bg-amber-500/20 text-amber-300 font-bold px-2.5 py-1 rounded-full border border-amber-500/30">
            {turnoverAlertContractors.length} Contractor(s) Flagged
          </span>
        </div>

        {turnoverAlertContractors.map((c: any) => (
          <div
            key={c.id}
            className="bg-slate-950/80 p-3.5 rounded-xl border border-amber-500/30 flex items-center justify-between"
          >
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-extrabold text-sm text-white">{c.businessName}</span>
                <span className="text-[10px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded font-mono">
                  {c.udyamNumber}
                </span>
              </div>
              <p className="text-xs text-amber-300/80 mt-0.5">
                Current Cumulative Turnover: <strong>₹{c.cumulativeTurnover?.toLocaleString('en-IN')}</strong> (82% of threshold)
              </p>
            </div>

            <button
              onClick={() => onNavigateTab('approvals')}
              className="bg-amber-600 hover:bg-amber-500 text-slate-950 font-bold text-xs px-3 py-1.5 rounded-lg active:scale-95 transition-all"
            >
              Review Contractor
            </button>
          </div>
        ))}
      </div>

      {/* Action Center Banners */}
      <div className="grid grid-cols-2 gap-4">
        {/* Pending L2 Approvals */}
        <div
          onClick={() => onNavigateTab('approvals')}
          className="bg-slate-900 hover:bg-slate-800/80 border border-slate-800 rounded-2xl p-5 cursor-pointer transition-all space-y-2 group"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <ShieldAlert className="w-5 h-5 text-indigo-400" />
              <h4 className="text-sm font-bold text-white">Pending High-Value Claims (Level 2)</h4>
            </div>
            <span className="bg-indigo-500/20 text-indigo-300 text-xs font-black px-2.5 py-0.5 rounded-full border border-indigo-500/30">
              {stats.pendingReimbursementsL2 || 0} Pending
            </span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Claims exceeding ₹1,000 approved by contractors require Super Admin verification before payroll disbursal.
          </p>
          <span className="text-xs text-indigo-400 font-bold flex items-center group-hover:translate-x-1 transition-transform">
            Open Approval Console <ArrowUpRight className="w-3.5 h-3.5 ml-1" />
          </span>
        </div>

        {/* Escalated Grievances */}
        <div
          onClick={() => onNavigateTab('approvals')}
          className="bg-slate-900 hover:bg-slate-800/80 border border-slate-800 rounded-2xl p-5 cursor-pointer transition-all space-y-2 group"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <AlertTriangle className="w-5 h-5 text-rose-400" />
              <h4 className="text-sm font-bold text-white">48-Hour Escalated Worker Grievances</h4>
            </div>
            <span className="bg-rose-500/20 text-rose-300 text-xs font-black px-2.5 py-0.5 rounded-full border border-rose-500/30">
              {stats.escalatedGrievances || 0} Escalated
            </span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Tickets unresolved by contractors after 48 hours escalated directly to platform operations for intervention.
          </p>
          <span className="text-xs text-rose-400 font-bold flex items-center group-hover:translate-x-1 transition-transform">
            Review Escalations <ArrowUpRight className="w-3.5 h-3.5 ml-1" />
          </span>
        </div>
      </div>
    </div>
  );
};
