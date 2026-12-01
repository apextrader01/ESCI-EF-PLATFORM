import React, { useState } from 'react';
import {
  Building2,
  Users,
  CheckCircle2,
  AlertTriangle,
  Wallet,
  Download,
  FileCheck2,
  ShieldCheck,
  TrendingUp,
  MapPin,
  Clock,
} from 'lucide-react';
import { api } from '../api';

interface DashboardTabProps {
  data: any;
  onNavigateTab: (tab: any) => void;
}

export const DashboardTab: React.FC<DashboardTabProps> = ({ data, onNavigateTab }) => {
  const [downloadingConsent, setDownloadingConsent] = useState(false);
  const contractor = data.contractor || {};
  const stats = data.stats || {};
  const turnoverAlert = data.turnoverAlert;
  const escrowHealth = data.escrowHealth;
  const isGst = contractor.mode === 'GST_EOR';

  const handleDownloadConsentPdf = async () => {
    try {
      setDownloadingConsent(true);
      await api.downloadBlob(
        '/contractor/voluntary-consent-pdf',
        `${contractor.businessName || 'Contractor'}_Voluntary_Consent.pdf`
      );
    } catch (err) {
      alert('Failed to download consent PDF');
    } finally {
      setDownloadingConsent(false);
    }
  };

  return (
    <div className="p-4 space-y-4 pb-20">
      {/* TurnOver Threshold Alert Banner (Non-GST approaching ₹20 Lakhs) */}
      {turnoverAlert && (
        <div className="bg-amber-50 border-2 border-amber-400 rounded-2xl p-3.5 text-amber-900 shadow-sm space-y-1.5">
          <div className="flex items-center space-x-2">
            <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0" />
            <h3 className="font-extrabold text-xs text-amber-950 uppercase tracking-wide">
              ₹20 Lakh GST Turnover Exemption Alert
            </h3>
          </div>
          <p className="text-xs text-amber-800 leading-relaxed">{turnoverAlert.message}</p>
          <div className="flex items-center justify-between text-[11px] font-bold text-amber-900 pt-1 border-t border-amber-200/80">
            <span>Cumulative Turnover: ₹{turnoverAlert.cumulativeTurnover?.toLocaleString('en-IN')}</span>
            <span>Limit: ₹20,00,000</span>
          </div>
        </div>
      )}

      {/* Escrow Health Card for Mode B */}
      {isGst && escrowHealth && (
        <div
          className={`rounded-2xl p-4 border shadow-sm space-y-2.5 ${
            escrowHealth.isPaused
              ? 'bg-rose-50 border-rose-300 text-rose-950'
              : escrowHealth.isLow
              ? 'bg-amber-50 border-amber-300 text-amber-950'
              : 'bg-emerald-50 border-emerald-200 text-emerald-950'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Wallet className="w-5 h-5 text-sky-700" />
              <div>
                <h3 className="font-bold text-xs uppercase tracking-wider">5-Day Advance Escrow Vault</h3>
                <span className="text-[11px] text-slate-600">
                  Buffer: <strong className="text-slate-900">{escrowHealth.daysBuffer} Days</strong> (Min 2 Days)
                </span>
              </div>
            </div>
            <span className="text-base font-black text-slate-900">
              ₹{contractor.escrowBalance?.toLocaleString('en-IN')}
            </span>
          </div>

          <p className="text-[11px] leading-relaxed opacity-90">{escrowHealth.message}</p>

          <button
            onClick={() => onNavigateTab('payouts')}
            className="w-full bg-slate-900 hover:bg-slate-800 active:scale-[0.98] text-white text-xs font-bold py-2 rounded-xl"
          >
            Top Up Escrow Balance
          </button>
        </div>
      )}

      {/* Business Identity Card */}
      <div className="bg-gradient-to-br from-slate-900 to-sky-950 text-white rounded-2xl p-4 shadow-md border border-slate-800 space-y-3">
        <div className="flex items-start justify-between">
          <div>
            <div className="inline-flex items-center space-x-1 bg-sky-500/20 text-sky-300 text-[10px] font-bold px-2 py-0.5 rounded border border-sky-400/30 mb-1">
              <span>{contractor.tradeCategory || 'Surface Coating'}</span>
            </div>
            <h2 className="text-base font-extrabold">{contractor.businessName}</h2>
            <p className="text-xs text-slate-300">MSME Udyam: {contractor.udyamNumber}</p>
          </div>

          <div className="text-right">
            <span className="text-[10px] text-slate-400 block uppercase">Billing Tier</span>
            <span className="text-xs font-extrabold text-emerald-400">
              ₹{contractor.feePerWorker}/worker/mo
            </span>
          </div>
        </div>

        <div className="bg-slate-800/80 rounded-xl p-2.5 border border-slate-700 text-xs flex items-center justify-between">
          <div>
            <span className="text-[10px] text-slate-400 block">Bank Current Account:</span>
            <span className="font-mono font-bold text-slate-200">{contractor.bankAccountNo}</span>
          </div>
          <span className="text-[10px] bg-emerald-500/20 text-emerald-300 font-semibold px-2 py-0.5 rounded border border-emerald-500/30">
            Remark: "SALARY"
          </span>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-3">
        <div
          onClick={() => onNavigateTab('workforce')}
          className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-sm cursor-pointer hover:border-sky-500 transition-all"
        >
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-bold">Active Workers</span>
            <Users className="w-4 h-4 text-sky-600" />
          </div>
          <div className="text-2xl font-black text-slate-900">{stats.activeWorkersCount || 0}</div>
          <span className="text-[10px] text-slate-400">Mapped across {stats.activeSitesCount || 0} site(s)</span>
        </div>

        <div
          onClick={() => onNavigateTab('approvals')}
          className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-sm cursor-pointer hover:border-sky-500 transition-all"
        >
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-bold">Pending Attendance</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-black text-amber-600">{stats.pendingAttendanceCount || 0}</div>
          <span className="text-[10px] text-slate-400">Awaiting 1-Tap Approval</span>
        </div>
      </div>

      {/* Voluntary PF/ESIC Consent Assistant Action (<10 workers) */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm space-y-2.5">
        <div className="flex items-start space-x-2.5">
          <FileCheck2 className="w-5 h-5 text-indigo-600 flex-shrink-0 mt-0.5" />
          <div>
            <h4 className="text-xs font-bold text-slate-900">Voluntary EPF/ESIC Majority Worker Consent</h4>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Generate 1-page printable legal consent form under Section 1(4) EPF Act for your team to unlock voluntary registration and worker bank loans.
            </p>
          </div>
        </div>

        <button
          onClick={handleDownloadConsentPdf}
          disabled={downloadingConsent}
          className="w-full bg-indigo-50 hover:bg-indigo-100 text-indigo-800 text-xs font-bold py-2.5 rounded-xl border border-indigo-200 flex items-center justify-center space-x-2 transition-all active:scale-95 disabled:opacity-50"
        >
          <Download className="w-4 h-4" />
          <span>{downloadingConsent ? 'Generating...' : 'Download Signed Majority Consent Form (PDF)'}</span>
        </button>
      </div>

      {/* Quick Links */}
      <div className="grid grid-cols-2 gap-3">
        <button
          onClick={() => onNavigateTab('workforce')}
          className="bg-white p-3 rounded-xl border border-slate-200 text-left hover:border-sky-500 text-xs font-bold text-slate-800 flex items-center justify-between shadow-sm"
        >
          <span>Map My Employees</span>
          <Users className="w-4 h-4 text-sky-600" />
        </button>

        <button
          onClick={() => onNavigateTab('payouts')}
          className="bg-white p-3 rounded-xl border border-slate-200 text-left hover:border-sky-500 text-xs font-bold text-slate-800 flex items-center justify-between shadow-sm"
        >
          <span>Export NEFT CSV</span>
          <Download className="w-4 h-4 text-emerald-600" />
        </button>
      </div>
    </div>
  );
};
