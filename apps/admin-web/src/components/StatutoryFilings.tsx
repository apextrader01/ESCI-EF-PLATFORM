import React, { useState, useEffect } from 'react';
import { FileSpreadsheet, Download, Calendar, CheckCircle2, AlertCircle, ShieldCheck } from 'lucide-react';
import { api } from '../api';

export const StatutoryFilings: React.FC = () => {
  const [challans, setChallans] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [downloadingEcr, setDownloadingEcr] = useState(false);
  const [downloadingEsic, setDownloadingEsic] = useState(false);

  useEffect(() => {
    fetchChallans();
  }, []);

  const fetchChallans = async () => {
    try {
      setLoading(true);
      const res = await api.getJson('/admin/statutory/filings');
      if (res.success) setChallans(res.challans || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadEpfoEcr = async () => {
    try {
      setDownloadingEcr(true);
      await api.downloadBlob('/admin/statutory/epfo-ecr', 'EPFO_ECR_Nov2026.txt');
    } catch (err) {
      alert('Failed to download EPFO ECR text file');
    } finally {
      setDownloadingEcr(false);
    }
  };

  const handleDownloadEsicCsv = async () => {
    try {
      setDownloadingEsic(true);
      await api.downloadBlob('/admin/statutory/esic-monthly', 'ESIC_Monthly_Nov2026.csv');
    } catch (err) {
      alert('Failed to download ESIC Monthly CSV');
    } finally {
      setDownloadingEsic(false);
    }
  };

  return (
    <div className="p-8 space-y-6">
      <div>
        <h2 className="text-xl font-extrabold text-white">Monthly Statutory Filing & Challan Engine</h2>
        <p className="text-xs text-slate-400 mt-0.5">
          Government Unified Portal Formats (EPFO ECR #~# Format & ESIC Monthly Returns)
        </p>
      </div>

      {/* 1-Click Generators Action Cards */}
      <div className="grid grid-cols-2 gap-4">
        {/* EPFO ECR Generator */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="flex items-start justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center border border-indigo-500/30">
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-sm text-white">EPFO ECR Text Export</h3>
                <span className="text-[11px] text-slate-400">Electronic Challan cum Return (#~# Delimited)</span>
              </div>
            </div>
            <span className="text-[10px] bg-indigo-500/20 text-indigo-300 font-bold px-2 py-0.5 rounded border border-indigo-500/30">
              Sept 2026 ₹25k Cap
            </span>
          </div>

          <p className="text-xs text-slate-400 leading-relaxed">
            Generates standardized text file adhering to EPFO Unified Portal specification with UAN, Basic wages, EE share (12%), EPS share (8.33%), and ER share (3.67%).
          </p>

          <button
            onClick={handleDownloadEpfoEcr}
            disabled={downloadingEcr}
            className="w-full bg-indigo-600 hover:bg-indigo-500 active:scale-[0.98] text-white text-xs font-bold py-2.5 rounded-xl shadow-md flex items-center justify-center space-x-2 transition-all disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            <span>{downloadingEcr ? 'Generating...' : 'Download EPFO ECR Text File (.txt)'}</span>
          </button>
        </div>

        {/* ESIC Monthly Sheet */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="flex items-start justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30">
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-sm text-white">ESIC Monthly Contribution Sheet</h3>
                <span className="text-[11px] text-slate-400">Official Monthly Return CSV (10-Digit IP No)</span>
              </div>
            </div>
            <span className="text-[10px] bg-emerald-500/20 text-emerald-300 font-bold px-2 py-0.5 rounded border border-emerald-500/30">
              ₹21k Gross Ceiling
            </span>
          </div>

          <p className="text-xs text-slate-400 leading-relaxed">
            Formats monthly contribution returns for insurance person coverage under the ESI Act with IP number, monthly gross wages, and reason code for zero days.
          </p>

          <button
            onClick={handleDownloadEsicCsv}
            disabled={downloadingEsic}
            className="w-full bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white text-xs font-bold py-2.5 rounded-xl shadow-md flex items-center justify-center space-x-2 transition-all disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            <span>{downloadingEsic ? 'Generating...' : 'Download ESIC Monthly Return (.csv)'}</span>
          </button>
        </div>
      </div>

      {/* Kerala Statutory Compliance Calendar */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
        <div className="flex items-center space-x-2.5 text-white">
          <Calendar className="w-5 h-5 text-indigo-400" />
          <h3 className="font-extrabold text-sm">Kerala State Statutory Compliance Calendar (2026 Schedule)</h3>
        </div>

        <div className="grid grid-cols-4 gap-3 text-xs">
          <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-1">
            <span className="text-[10px] text-indigo-400 font-bold uppercase block">15th of Every Month</span>
            <h4 className="font-bold text-white">EPFO ECR Filing & Challan</h4>
            <p className="text-[11px] text-slate-400">TRRN Payment & Member Passbook credit</p>
          </div>

          <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-1">
            <span className="text-[10px] text-emerald-400 font-bold uppercase block">15th of Every Month</span>
            <h4 className="font-bold text-white">ESIC Monthly Return</h4>
            <p className="text-[11px] text-slate-400">IP contribution remittance</p>
          </div>

          <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-1">
            <span className="text-[10px] text-sky-400 font-bold uppercase block">Monthly / Bi-Annual</span>
            <h4 className="font-bold text-white">Kerala Labour Welfare Fund</h4>
            <p className="text-[11px] text-slate-400">₹50 EE + ₹50 ER per employee/month</p>
          </div>

          <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-1">
            <span className="text-[10px] text-amber-400 font-bold uppercase block">Bi-Annual (Sep & Mar)</span>
            <h4 className="font-bold text-white">Kerala Professional Tax</h4>
            <p className="text-[11px] text-slate-400">60-Day Rule Enforced per local body</p>
          </div>
        </div>
      </div>

      {/* Generated Challans List */}
      <div className="space-y-3">
        <h3 className="text-xs font-bold uppercase text-slate-400 tracking-wider">Historical Challan Filings</h3>
        <div className="space-y-2">
          {challans.map((ch) => (
            <div key={ch.id} className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex items-center justify-between">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="font-extrabold text-sm text-white">{ch.challanType.replace('_', ' ')}</span>
                  <span className="text-[10px] bg-slate-800 text-slate-300 font-mono px-2 py-0.5 rounded">
                    {ch.challanReference}
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  Employer: {ch.contractor?.businessName} • Period: {ch.month}/{ch.year} ({ch.totalWorkers} Workers)
                </p>
              </div>

              <div className="text-right">
                <span className="text-sm font-black text-emerald-400 block">₹{ch.totalChallanAmount?.toFixed(2)}</span>
                <span className="text-[10px] bg-emerald-500/20 text-emerald-300 font-bold px-2 py-0.5 rounded border border-emerald-500/30 inline-block mt-0.5">
                  {ch.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
