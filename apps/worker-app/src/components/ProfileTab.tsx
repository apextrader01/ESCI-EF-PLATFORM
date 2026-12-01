import React, { useState, useEffect } from 'react';
import {
  UserCircle2,
  Lock,
  ShieldCheck,
  FileBadge2,
  Download,
  CreditCard,
  HeartHandshake,
  CheckCircle2,
} from 'lucide-react';
import { Language, i18n } from '../i18n';
import { api } from '../api';

interface ProfileTabProps {
  lang: Language;
}

export const ProfileTab: React.FC<ProfileTabProps> = ({ lang }) => {
  const t = i18n[lang];
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [downloadingLetter, setDownloadingLetter] = useState(false);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const res = await api.getJson('/worker/profile');
      if (res.success) {
        setProfile(res.profile);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadAppointmentLetter = async () => {
    try {
      setDownloadingLetter(true);
      await api.downloadBlob(
        '/worker/appointment-letter/pdf',
        `${profile?.name || 'Worker'}_Appointment_Letter.pdf`
      );
    } catch (err) {
      alert('Failed to download appointment letter PDF');
    } finally {
      setDownloadingLetter(false);
    }
  };

  if (loading) {
    return <div className="text-center py-20 text-slate-400 text-xs">Loading worker profile...</div>;
  }

  if (!profile) {
    return <div className="text-center py-20 text-slate-400 text-xs">Profile unavailable</div>;
  }

  return (
    <div className="p-4 space-y-4 pb-20">
      {/* Profile Header */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex items-center space-x-3.5">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center font-black text-xl shadow-md">
          {profile.name?.slice(0, 2).toUpperCase() || 'SK'}
        </div>
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-base font-extrabold text-slate-900">{profile.name}</h2>
            <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full border border-emerald-300">
              Verified
            </span>
          </div>
          <p className="text-xs text-slate-500 font-semibold mt-0.5">
            {profile.tradeRole?.replace('_', ' ')} • +91 {profile.phone}
          </p>
          <p className="text-[11px] text-slate-400">Aadhaar: {profile.aadhaarNumber}</p>
        </div>
      </div>

      {/* Locked Salary Bank Account (Penny Drop Verified) */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <CreditCard className="w-4 h-4 text-emerald-600" />
            <h3 className="text-xs font-bold uppercase text-slate-600">{t.bankAccount}</h3>
          </div>
          <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full border border-emerald-300 flex items-center space-x-1">
            <Lock className="w-3 h-3" />
            <span>{t.bankVerified}</span>
          </span>
        </div>

        <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 space-y-1.5 text-xs">
          <div className="flex justify-between">
            <span className="text-slate-500">Bank Name:</span>
            <span className="font-bold text-slate-900">{profile.bankName}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Account No:</span>
            <span className="font-mono font-bold text-slate-900">{profile.bankAccountNo}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">IFSC Code:</span>
            <span className="font-mono text-slate-700">{profile.bankIfsc}</span>
          </div>
          {profile.upiId && (
            <div className="flex justify-between">
              <span className="text-slate-500">UPI ID:</span>
              <span className="font-mono text-emerald-700 font-semibold">{profile.upiId}</span>
            </div>
          )}
        </div>
        <p className="text-[10px] text-slate-400 italic">
          * Account details are locked after penny-drop verification. Contact admin to request modification.
        </p>
      </div>

      {/* Statutory Registrations Cards */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm space-y-3">
        <h3 className="text-xs font-bold uppercase text-slate-600">Statutory Identities & Coverages</h3>

        <div className="space-y-2">
          {/* UAN */}
          <div className="p-3 bg-indigo-50/70 border border-indigo-100 rounded-xl flex items-center justify-between text-xs">
            <div>
              <span className="font-bold text-indigo-950 block">{t.uan}</span>
              <span className="text-indigo-800/80 text-[11px]">Employees' Provident Fund Organization</span>
            </div>
            <span className="font-mono font-extrabold text-indigo-900 text-xs bg-white px-2 py-1 rounded border border-indigo-200">
              {profile.uanNumber || '101829402911'}
            </span>
          </div>

          {/* ESIC */}
          <div className="p-3 bg-emerald-50/70 border border-emerald-100 rounded-xl flex items-center justify-between text-xs">
            <div>
              <span className="font-bold text-emerald-950 block">{t.esicCard}</span>
              <span className="text-emerald-800/80 text-[11px]">Full Medical Cover for Self & Family</span>
            </div>
            <span className="font-mono font-extrabold text-emerald-900 text-xs bg-white px-2 py-1 rounded border border-emerald-200">
              {profile.esicNumber || '4719283748'}
            </span>
          </div>

          {/* EDLI */}
          <div className="p-3 bg-amber-50/70 border border-amber-100 rounded-xl flex items-center justify-between text-xs">
            <div>
              <span className="font-bold text-amber-950 block">{t.edliCover}</span>
              <span className="text-amber-800/80 text-[11px]">Govt of India EPFO Statutory Life Cover</span>
            </div>
            <span className="font-black text-amber-900 text-xs bg-white px-2 py-1 rounded border border-amber-200">
              ₹7,00,000
            </span>
          </div>
        </div>
      </div>

      {/* Bilingual Appointment Letter Action */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm space-y-2.5">
        <div className="flex items-center space-x-2">
          <FileBadge2 className="w-5 h-5 text-indigo-600" />
          <div>
            <h3 className="text-xs font-bold text-slate-900">{t.appointmentLetter}</h3>
            <p className="text-[11px] text-slate-500">Signed Official Letter in English & Malayalam</p>
          </div>
        </div>

        <button
          onClick={handleDownloadAppointmentLetter}
          disabled={downloadingLetter}
          className="w-full bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] text-white text-xs font-bold py-2.5 px-3 rounded-xl flex items-center justify-center space-x-2 transition-all disabled:opacity-50"
        >
          <Download className="w-4 h-4" />
          <span>{downloadingLetter ? t.generatingPdf : t.downloadAppointmentLetter}</span>
        </button>
      </div>
    </div>
  );
};
