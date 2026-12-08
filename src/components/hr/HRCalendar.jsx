import React, { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight, CalendarDays } from 'lucide-react';

const MYANMAR_DAYS = ['နွေ', 'တန်', 'အင်း', 'ဗု', 'ကြာ', 'သော', 'စနေ'];

const shiftMonth = (monthStr, delta) => {
  const [y, m] = monthStr.split('-').map(Number);
  const dt = new Date(y, m - 1 + delta, 1);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
};

export default function HRCalendar({
  employees,
  leaveRequests,
  holidays,
  onSelectDay
}) {
  const [monthStr, setMonthStr] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });

  const activeEmployees = useMemo(
    () => employees.filter(e => e.isActive !== false),
    [employees]
  );

  const [year, month] = monthStr.split('-').map(Number);
  const firstDayOfWeek = new Date(year, month - 1, 1).getDay(); // 0 = Sun
  const daysInMonth = new Date(year, month, 0).getDate();

  const monthHolidays = useMemo(
    () => holidays.filter(h => h.date && h.date.startsWith(monthStr)),
    [holidays, monthStr]
  );

  const monthLeaves = useMemo(() => {
    const monthStart = `${monthStr}-01`;
    const monthEnd = `${monthStr}-${String(daysInMonth).padStart(2, '0')}`;
    return leaveRequests.filter(
      l => l.status !== 'rejected' && l.startDate <= monthEnd && l.endDate >= monthStart
    );
  }, [leaveRequests, monthStr, daysInMonth]);

  const cells = [];
  for (let i = 0; i < firstDayOfWeek; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const todayIso = (() => {
    const n = new Date();
    return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`;
  })();

  return (
    <div className="space-y-6">
      {/* Month Controls */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setMonthStr(shiftMonth(monthStr, -1))}
            className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-600 flex items-center gap-1"
          >
            <ChevronLeft className="w-4 h-4" /> ယခင်လ
          </button>
          <input
            type="month"
            value={monthStr}
            onChange={(e) => e.target.value && setMonthStr(e.target.value)}
            className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm font-bold text-slate-700"
          />
          <button
            onClick={() => setMonthStr(shiftMonth(monthStr, 1))}
            className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-600 flex items-center gap-1"
          >
            နောက်လ <ChevronRight className="w-4 h-4" />
          </button>
        </div>
        <button
          onClick={() => {
            const n = new Date();
            setMonthStr(`${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}`);
          }}
          className="px-4 py-1.5 rounded-lg bg-[#5B3EB5]/10 text-[#5B3EB5] hover:bg-[#5B3EB5]/20 text-xs font-bold"
        >
          ဒီလ
        </button>
      </div>

      {/* Calendar Grid Card */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <CalendarDays className="w-5 h-5 text-[#5B3EB5]" />
            <h3 className="text-base font-bold text-slate-800">{monthStr} ပြက္ခဒိန်</h3>
            <span className="text-xs text-slate-500">
              ({monthLeaves.length} ခွင့် · {monthHolidays.length} ရုံးပိတ်ရက်)
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
            <span className="flex items-center gap-1 text-emerald-700">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span> အတည်ပြု
            </span>
            <span className="flex items-center gap-1 text-amber-700">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400"></span> စောင့်ဆိုင်း
            </span>
            <span className="flex items-center gap-1 text-rose-700">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span> ရုံးပိတ်
            </span>
            <span className="flex items-center gap-1 text-indigo-700">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-400"></span> နားရက်
            </span>
          </div>
        </div>

        {/* 7-column Burmese day header */}
        <div className="grid grid-cols-7 gap-1.5 mb-1.5">
          {MYANMAR_DAYS.map((dayName, idx) => (
            <div
              key={dayName}
              className={`text-center py-2 text-xs font-bold rounded-lg ${
                idx === 0 ? 'bg-rose-50 text-rose-600' : 'bg-slate-50 text-slate-600'
              }`}
            >
              {dayName}
            </div>
          ))}
        </div>

        {/* Calendar Cells */}
        <div className="grid grid-cols-7 gap-1.5">
          {cells.map((dayNum, idx) => {
            if (!dayNum) {
              return <div key={`empty-${idx}`} className="min-h-[76px] rounded-xl bg-slate-50/40" />;
            }
            const iso = `${monthStr}-${String(dayNum).padStart(2, '0')}`;
            const dayHols = monthHolidays.filter(h => h.date === iso);
            const dayLeaves = monthLeaves.filter(l => iso >= l.startDate && iso <= l.endDate);
            const offDayEmps = activeEmployees.filter(e => e.offDays?.includes(dayNum));
            const isToday = iso === todayIso;

            return (
              <button
                key={iso}
                type="button"
                onClick={() => onSelectDay && onSelectDay(iso)}
                className={`min-h-[76px] p-1.5 rounded-xl border text-left transition-all hover:border-[#5B3EB5] hover:shadow-sm flex flex-col justify-between ${
                  isToday
                    ? 'border-[#5B3EB5] bg-[#5B3EB5]/5 ring-1 ring-[#5B3EB5]/30'
                    : dayHols.length > 0
                    ? 'border-rose-200 bg-rose-50/40'
                    : 'border-slate-100 bg-white'
                }`}
              >
                <div className={`text-xs font-bold ${isToday ? 'text-[#5B3EB5]' : 'text-slate-700'}`}>
                  {dayNum}
                </div>
                <div className="space-y-0.5 w-full overflow-hidden">
                  {dayHols.map(h => (
                    <div key={h.id} className="truncate text-[10px] font-bold px-1 py-0.5 rounded bg-rose-500 text-white">
                      {h.name}
                    </div>
                  ))}
                  {dayLeaves.slice(0, 2).map(l => (
                    <div
                      key={l.id}
                      className={`truncate text-[10px] font-bold px-1 py-0.5 rounded ${
                        l.status === 'approved' ? 'bg-emerald-500 text-white' : 'bg-amber-400 text-amber-950'
                      }`}
                    >
                      {l.employeeName}
                    </div>
                  ))}
                  {offDayEmps.length > 0 && (
                    <div className="truncate text-[10px] font-semibold px-1 py-0.5 rounded bg-indigo-100 text-indigo-700">
                      နားရက် ({offDayEmps.length})
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
        <p className="text-[11px] text-slate-400 mt-3 text-center">
          * မည်သည့်ရက်စွဲကိုမဆို နှိပ်၍ ထိုနေ့၏ တက်ရောက်မှု မှတ်တမ်းကို ကြည့်ရှုနိုင်ပါသည်။
        </p>
      </div>

      {/* Monthly Leave & Holiday Summary */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-base font-bold text-slate-800">ဒီလ ခွင့်/ရုံးပိတ်ရက် စာရင်း</h3>
          <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600">
            {monthLeaves.length + monthHolidays.length} ခု
          </span>
        </div>
        {monthLeaves.length === 0 && monthHolidays.length === 0 ? (
          <p className="text-sm text-slate-400 text-center py-4">မရှိပါ။</p>
        ) : (
          <div className="space-y-2">
            {monthHolidays.map(h => (
              <div key={h.id} className="flex items-center justify-between p-3 rounded-xl bg-rose-50/60 border border-rose-100 text-sm">
                <div>
                  <span className="font-bold text-rose-800">{h.name}</span>
                  {h.note && <span className="text-xs text-rose-600 ml-2">({h.note})</span>}
                </div>
                <span className="text-xs font-bold text-rose-700">{h.date}</span>
              </div>
            ))}
            {monthLeaves.map(l => (
              <div key={l.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100 text-sm">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-800">{l.employeeName}</span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-semibold">{l.type}</span>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${
                    l.status === 'approved' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                  }`}>
                    {l.status === 'approved' ? 'အတည်ပြု' : 'စောင့်ဆိုင်း'}
                  </span>
                </div>
                <span className="text-xs font-semibold text-slate-500">
                  {l.startDate === l.endDate ? l.startDate : `${l.startDate} → ${l.endDate}`}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
