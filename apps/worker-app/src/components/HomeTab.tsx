import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Building2,
  MapPin,
  TrendingUp,
  Landmark,
  Download,
  AlertCircle,
  FileCheck2,
  Sparkles,
} from 'lucide-react';
import { Language, i18n } from '../i18n';
import { api } from '../api';

interface HomeTabProps {
  data: any;
  lang: Language;
  onNavigateTab: (tab: any) => void;
}

export const HomeTab: React.FC<HomeTabProps> = ({ data, lang, onNavigateTab }) => {
  const t = i18n[lang];
  const [downloadingKit, setDownloadingKit] = useState(false);

  const handleDownloadLoanKit = async () => {
    try {
      setDownloadingKit(true);
      await api.downloadBlob(
        '/worker/loan-kit/pdf',
        `${data.worker?.name || 'Worker'}_Bank_Loan_Ready_Kit.pdf`
      );
    } catch (err) {
      alert('Failed to download loan kit PDF. Please check server connection.');
    } finally {
      setDownloadingKit(false);
    }
  };

  const today = data.todayAttendance;
  const activeContractor = data.activeContractor;
  const activeSite = data.activeSite;
  const monthStats = data.monthStats;
  const loan = data.loanEligibility;

  return (
    <div className="p-4 space-y-4 pb-20">
      {/* 4-Way Name Match Trust Banner */}
      <div className="bg-gradient-to-r from-sky-900 via-indigo-950 to-slate-900 rounded-2xl p-4 text-white shadow-md relative overflow-hidden border border-sky-800/40">
        <div className="flex items-start justify-between">
          <div>
            <div className="inline-flex items-center space-x-1 bg-sky-500/20 text-sky-300 text-[10px] font-bold px-2 py-0.5 rounded-full border border-sky-400/30 mb-1.5">
              <FileCheck2 className="w-3 h-3" />
              <span>4-WAY BANK MATCH ENGINE</span>
            </div>
            <h2 className="text-lg font-extrabold tracking-tight">
              {activeContractor?.businessName || 'Anoop Menon Painting & Decorators'}
            </h2>
            <p className="text-xs text-sky-200/90 mt-0.5">
              MSME Reg: <span className="font-semibold text-white">{activeContractor?.udyamNumber || 'UDYAM-KL-07-0023451'}</span>
            </p>
          </div>
          <div className="bg-sky-500/20 px-2 py-1 rounded-lg text-center border border-sky-400/30">
            <span className="text-[10px] text-sky-200 block uppercase">Mode</span>
            <span className="text-xs font-bold text-sky-300">
              {activeContractor?.mode === 'GST_EOR' ? 'GST EOR' : 'Non-GST'}
            </span>
          </div>
        </div>

        <div className="mt-3 pt-3 border-t border-sky-800/50 flex items-center justify-between text-xs text-sky-200">
          <div className="flex items-center space-x-1.5">
            <MapPin className="w-3.5 h-3.5 text-sky-400" />
            <span className="truncate max-w-[210px]">{activeSite?.name || 'Marine Drive Luxury Waterfront Villas'}</span>
          </div>
          <span className="text-[11px] font-semibold bg-emerald-500/30 text-emerald-300 px-2 py-0.5 rounded border border-emerald-400/30">
            {t.salaryRemark}
          </span>
        </div>
      </div>

      {/* Today's Attendance Quick Card */}
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200">
        <div className="flex items-center justify-between mb-2.5">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">{t.todayStatus}</span>
          <span className="text-xs text-slate-400">{new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}</span>
        </div>

        {today ? (
          <div className="flex items-center justify-between bg-slate-50 rounded-xl p-3 border border-slate-100">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center space-x-1.5">
                  <span className="font-bold text-slate-900 text-sm">{t.present}</span>
                  <span className="text-[11px] text-slate-500">({today.hoursWorked || 8} hrs)</span>
                </div>
                <p className="text-xs text-slate-500 truncate max-w-[180px]">{today.siteName}</p>
              </div>
            </div>

            <div className="text-right">
              <span className="text-sm font-extrabold text-emerald-700">₹{today.netPayable?.toFixed(2)}</span>
              <span className={`block text-[10px] font-semibold ${today.contractorApprovalStatus === 'APPROVED' ? 'text-emerald-600' : 'text-amber-600'}`}>
                {today.contractorApprovalStatus === 'APPROVED' ? t.approved : t.pendingApproval}
              </span>
            </div>
          </div>
        ) : (
          <div className="text-center py-4 text-slate-500 text-xs">
            <Clock className="w-6 h-6 mx-auto mb-1 text-slate-400" />
            <span>Attendance not yet logged for today</span>
          </div>
        )}
      </div>

      {/* Month Earned & Accumulated PF / Pension */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-gradient-to-br from-emerald-50 to-teal-50 rounded-2xl p-3.5 border border-emerald-100 shadow-sm">
          <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center mb-2 shadow-sm">
            <TrendingUp className="w-4 h-4" />
          </div>
          <span className="text-[11px] font-semibold text-emerald-900/80 block leading-tight">{t.monthNetBalance}</span>
          <div className="text-lg font-black text-emerald-800 mt-1">
            ₹{monthStats?.monthEarnedNet?.toLocaleString('en-IN') || '20,760'}
          </div>
          <span className="text-[10px] text-emerald-700 font-medium">
            {monthStats?.daysWorked || 24} {lang === 'en' ? 'days worked' : 'ദിവസങ്ങൾ'}
          </span>
        </div>

        <div className="bg-gradient-to-br from-indigo-50 to-slate-50 rounded-2xl p-3.5 border border-indigo-100 shadow-sm">
          <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center mb-2 shadow-sm">
            <Landmark className="w-4 h-4" />
          </div>
          <span className="text-[11px] font-semibold text-indigo-900/80 block leading-tight">{t.pfCorpus}</span>
          <div className="text-lg font-black text-indigo-900 mt-1">
            ₹{monthStats?.accumulatedPfCorpus?.toLocaleString('en-IN') || '16,340'}
          </div>
          <span className="text-[10px] text-indigo-600 font-medium">EPFO UAN Protected</span>
        </div>
      </div>

      {/* Bank Loan-Ready Kit Hero Card */}
      <div className="bg-white rounded-2xl p-4.5 border-2 border-emerald-500 shadow-md relative overflow-hidden">
        <div className="flex items-start justify-between">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-md">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-slate-900">{t.loanMeterTitle}</h3>
              <p className="text-[11px] text-emerald-700 font-semibold">{t.loanMeterSubtitle}</p>
            </div>
          </div>
          <span className="text-xs font-black bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full border border-emerald-300">
            {loan?.readinessPercent || 100}% READY
          </span>
        </div>

        {/* Progress Bar */}
        <div className="mt-3 w-full bg-slate-100 h-2.5 rounded-full overflow-hidden p-0.5 border border-slate-200">
          <div
            className="bg-gradient-to-r from-emerald-500 to-teal-500 h-full rounded-full transition-all duration-500"
            style={{ width: `${loan?.readinessPercent || 100}%` }}
          />
        </div>

        <p className="text-xs text-slate-600 mt-2.5 leading-relaxed">{t.loanMeterDesc}</p>

        {/* Eligible loan badges */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {loan?.eligibleLoanTypes?.map((l: string, i: number) => (
            <span key={i} className="text-[10px] bg-slate-100 text-slate-700 px-2 py-1 rounded-md font-medium border border-slate-200">
              {l}
            </span>
          ))}
        </div>

        {/* 1-Click Action Button */}
        <button
          onClick={handleDownloadLoanKit}
          disabled={downloadingKit}
          className="mt-4 w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 active:scale-[0.98] text-white font-bold py-2.5 px-4 rounded-xl shadow-md flex items-center justify-center space-x-2 text-xs transition-all disabled:opacity-50"
        >
          <Download className="w-4 h-4" />
          <span>{downloadingKit ? t.generatingPdf : t.downloadLoanKit}</span>
        </button>
      </div>

      {/* Quick Navigation Cards */}
      <div className="grid grid-cols-2 gap-3 pt-1">
        <button
          onClick={() => onNavigateTab('payslips')}
          className="bg-white p-3 rounded-xl border border-slate-200 text-left hover:border-emerald-500 transition-all flex items-center justify-between"
        >
          <div>
            <span className="font-bold text-xs text-slate-800 block">{t.viewPayslip}</span>
            <span className="text-[10px] text-slate-500">Official Bank PDFs</span>
          </div>
          <FileCheck2 className="w-5 h-5 text-emerald-600" />
        </button>

        <button
          onClick={() => onNavigateTab('services')}
          className="bg-white p-3 rounded-xl border border-slate-200 text-left hover:border-emerald-500 transition-all flex items-center justify-between"
        >
          <div>
            <span className="font-bold text-xs text-slate-800 block">{t.services}</span>
            <span className="text-[10px] text-slate-500">Claims & Leaves</span>
          </div>
          <Sparkles className="w-5 h-5 text-indigo-600" />
        </button>
      </div>
    </div>
  );
};
