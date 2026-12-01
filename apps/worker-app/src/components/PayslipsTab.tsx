import React, { useState, useEffect } from 'react';
import { FileText, Download, CheckCircle2, ShieldCheck, Banknote, Building2 } from 'lucide-react';
import { Language, i18n } from '../i18n';
import { api } from '../api';

interface PayslipsTabProps {
  lang: Language;
}

export const PayslipsTab: React.FC<PayslipsTabProps> = ({ lang }) => {
  const t = i18n[lang];
  const [payslips, setPayslips] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState<string | null>(null);

  useEffect(() => {
    fetchPayslips();
  }, []);

  const fetchPayslips = async () => {
    try {
      setLoading(true);
      const res = await api.getJson('/worker/payslips');
      if (res.success) {
        setPayslips(res.payslips || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPdf = async (monthName: string) => {
    try {
      setDownloading(monthName);
      await api.downloadBlob('/worker/payslip/pdf', `Payslip_${monthName}_2026.pdf`);
    } catch (err) {
      alert('Failed to download payslip PDF');
    } finally {
      setDownloading(null);
    }
  };

  return (
    <div className="p-4 space-y-4 pb-20">
      <div>
        <h2 className="text-base font-extrabold text-slate-900">{t.payslips}</h2>
        <p className="text-xs text-slate-500">Official Bank-Loan Ready Monthly Payslip Records</p>
      </div>

      {/* 4-Way Match Explanation Alert */}
      <div className="bg-sky-50 border border-sky-200 rounded-xl p-3 text-sky-900 text-xs flex items-start space-x-2.5">
        <ShieldCheck className="w-5 h-5 text-sky-700 flex-shrink-0 mt-0.5" />
        <div className="leading-relaxed">
          <span className="font-bold block text-sky-950">4-Way Loan Match Compliance</span>
          <span>{t.fourWayMatchNotice}</span>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-10 text-slate-400 text-xs">Loading payslips...</div>
      ) : payslips.length === 0 ? (
        <div className="text-center py-10 text-slate-400 text-xs">No payslips generated yet</div>
      ) : (
        payslips.map((p) => (
          <div key={p.monthKey} className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-slate-500 uppercase">Wage Period</span>
                <h3 className="text-base font-extrabold text-slate-900">{p.monthName} {p.year}</h3>
              </div>
              <span className="text-xs bg-emerald-50 text-emerald-700 font-bold px-2.5 py-1 rounded-full border border-emerald-200 flex items-center space-x-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Bank Disbursed</span>
              </span>
            </div>

            {/* Employer info */}
            <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-xs space-y-1">
              <div className="flex items-center justify-between text-slate-600">
                <span>Employer / Firm:</span>
                <span className="font-bold text-slate-900">{p.contractorName}</span>
              </div>
              <div className="flex items-center justify-between text-slate-600">
                <span>MSME Udyam:</span>
                <span className="font-semibold text-slate-800">{p.contractorUdyam}</span>
              </div>
              <div className="flex items-center justify-between text-slate-600">
                <span>Bank UTR Ref:</span>
                <span className="font-mono text-emerald-700 font-bold">{p.bankUtrRef}</span>
              </div>
            </div>

            {/* Wage summary breakdown */}
            <div className="grid grid-cols-3 gap-2 text-center pt-1">
              <div className="p-2 bg-slate-50 rounded-lg">
                <span className="text-[10px] text-slate-500 block">Gross Earned</span>
                <span className="text-xs font-bold text-slate-800">₹{p.grossEarned?.toFixed(2)}</span>
              </div>
              <div className="p-2 bg-slate-50 rounded-lg">
                <span className="text-[10px] text-slate-500 block">PF & ESIC Ded.</span>
                <span className="text-xs font-bold text-amber-700">-₹{p.employeeDeductions?.toFixed(2)}</span>
              </div>
              <div className="p-2 bg-emerald-50 rounded-lg border border-emerald-200">
                <span className="text-[10px] text-emerald-800 font-semibold block">Net Paid</span>
                <span className="text-xs font-black text-emerald-700">₹{p.netPaid?.toFixed(2)}</span>
              </div>
            </div>

            {/* Download Button */}
            <button
              onClick={() => handleDownloadPdf(p.monthName)}
              disabled={downloading === p.monthName}
              className="w-full bg-slate-900 hover:bg-slate-800 active:scale-[0.98] text-white text-xs font-bold py-2.5 px-3 rounded-xl flex items-center justify-center space-x-2 transition-all disabled:opacity-50"
            >
              <Download className="w-4 h-4 text-emerald-400" />
              <span>{downloading === p.monthName ? t.generatingPdf : t.downloadPdf}</span>
            </button>
          </div>
        ))
      )}
    </div>
  );
};
