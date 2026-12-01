import React, { useState, useEffect } from 'react';
import { Calendar, CheckCircle2, Clock, MapPin, AlertCircle, ChevronLeft, ChevronRight } from 'lucide-react';
import { Language, i18n } from '../i18n';
import { api } from '../api';

interface AttendanceTabProps {
  lang: Language;
}

export const AttendanceTab: React.FC<AttendanceTabProps> = ({ lang }) => {
  const t = i18n[lang];
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLogs();
  }, []);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const res = await api.getJson('/worker/attendance');
      if (res.success) {
        setLogs(res.logs || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 space-y-4 pb-20">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-extrabold text-slate-900">{t.attendance}</h2>
          <p className="text-xs text-slate-500">November 2026 Daily Wage & Overtime Records</p>
        </div>
        <div className="flex items-center space-x-1 bg-white px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700">
          <Calendar className="w-3.5 h-3.5 text-emerald-600" />
          <span>Nov 2026</span>
        </div>
      </div>

      {/* Legend */}
      <div className="bg-white p-3 rounded-xl border border-slate-200 flex items-center justify-around text-[11px] text-slate-600">
        <div className="flex items-center space-x-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
          <span>{t.present}</span>
        </div>
        <div className="flex items-center space-x-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
          <span>{t.halfDay}</span>
        </div>
        <div className="flex items-center space-x-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
          <span>{t.absent}</span>
        </div>
      </div>

      {/* Daily Logs List */}
      <div className="space-y-2.5">
        {loading ? (
          <div className="text-center py-10 text-slate-400 text-xs">Loading attendance history...</div>
        ) : logs.length === 0 ? (
          <div className="text-center py-10 text-slate-400 text-xs">No attendance records found</div>
        ) : (
          logs.map((log) => {
            const d = new Date(log.date);
            const isApproved = log.contractorApprovalStatus === 'APPROVED';

            return (
              <div
                key={log.id}
                className="bg-white rounded-xl p-3 border border-slate-200 shadow-sm flex items-center justify-between"
              >
                <div className="flex items-center space-x-3">
                  <div
                    className={`w-10 h-10 rounded-xl flex flex-col items-center justify-center font-bold text-xs ${
                      isApproved ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 text-amber-700 border border-amber-200'
                    }`}
                  >
                    <span>{d.getDate()}</span>
                    <span className="text-[9px] uppercase font-semibold">{d.toLocaleString('en-US', { weekday: 'short' })}</span>
                  </div>

                  <div>
                    <div className="flex items-center space-x-1.5">
                      <span className="text-xs font-bold text-slate-900">
                        {log.status === 'PRESENT' ? t.present : log.status}
                      </span>
                      <span className="text-[10px] text-slate-400">({log.hoursWorked} hrs)</span>
                    </div>
                    <p className="text-[11px] text-slate-500 flex items-center space-x-1 mt-0.5">
                      <MapPin className="w-3 h-3 text-slate-400" />
                      <span className="truncate max-w-[170px]">{log.workSite?.name || 'Waterfront Villas'}</span>
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-xs font-black text-emerald-700">₹{log.netPayable?.toFixed(2)}</span>
                  <span
                    className={`block text-[10px] font-semibold ${
                      isApproved ? 'text-emerald-600' : 'text-amber-600'
                    }`}
                  >
                    {isApproved ? t.approved : t.pendingApproval}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
