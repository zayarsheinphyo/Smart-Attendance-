import React, { useState, useMemo } from 'react';
import {
  Users, CheckCircle, CalendarOff, Banknote, ChevronLeft, ChevronRight,
  Plus, Trash2, Check, X, Calendar, Clock, AlertCircle, XCircle
} from 'lucide-react';
import { collection, addDoc, updateDoc, deleteDoc, doc } from 'firebase/firestore';

const toIsoDate = (dateObj) => {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const isoToDbDate = (iso) => {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
};

const shiftDate = (iso, deltaDays) => {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d + deltaDays);
  return toIsoDate(dt);
};

export default function HROverview({
  db,
  appId,
  employees,
  records,
  leaveRequests,
  salaryAdvances,
  holidays,
  selectedDate,
  setSelectedDate,
  showNotification
}) {
  const activeEmployees = useMemo(
    () => employees.filter(e => e.isActive !== false),
    [employees]
  );

  // Leave request form state
  const [showLeaveForm, setShowLeaveForm] = useState(false);
  const [leaveEmpId, setLeaveEmpId] = useState('');
  const [leaveStart, setLeaveStart] = useState(selectedDate);
  const [leaveEnd, setLeaveEnd] = useState(selectedDate);
  const [leaveType, setLeaveType] = useState('ခွင့်');
  const [leaveReason, setLeaveReason] = useState('');

  // Salary advance form state
  const [advEmpId, setAdvEmpId] = useState('');
  const [advAmount, setAdvAmount] = useState('');
  const [advDate, setAdvDate] = useState(selectedDate);
  const [advNote, setAdvNote] = useState('');

  // Holiday form state
  const [holDate, setHolDate] = useState(selectedDate);
  const [holName, setHolName] = useState('');
  const [holNote, setHolNote] = useState('');

  // Attendance Log toggle
  const [attView, setAttView] = useState('day'); // 'day' | 'month'
  const [attMonth, setAttMonth] = useState(selectedDate.slice(0, 7));

  const selectedDbDate = isoToDbDate(selectedDate);
  const selectedMonthStr = selectedDate.slice(0, 7);

  // Compute day attendance status per active employee
  const dayAttendance = useMemo(() => {
    const [, , dStr] = selectedDate.split('-');
    const dayNum = parseInt(dStr, 10);
    const isHoliday = holidays.some(h => h.date === selectedDate);

    return activeEmployees.map(emp => {
      const empRecs = records.filter(r => r.employeeId === emp.id && r.date === selectedDbDate);
      const approvedLeave = leaveRequests.find(
        l => l.employeeId === emp.id && l.status === 'approved' && selectedDate >= l.startDate && selectedDate <= l.endDate
      );
      const isOffDay = emp.offDays?.includes(dayNum);

      let status = 'not_checked_in';
      let label = 'မဝင်ရသေး';
      let time = null;
      let lateMinutes = 0;

      if (empRecs.length > 0) {
        const absentRec = empRecs.find(r => r.isAbsent);
        const lateRec = empRecs.find(r => r.isLate);
        const normalRec = empRecs[0];
        if (absentRec) {
          status = 'absent';
          label = 'ပျက်ကွက်';
        } else if (lateRec) {
          status = 'late';
          label = `နောက်ကျ (${lateRec.lateMinutes} မိနစ်)`;
          time = lateRec.time;
          lateMinutes = lateRec.lateMinutes || 0;
        } else {
          status = 'present';
          label = 'အချိန်မှန်';
          time = normalRec.time;
        }
      } else if (approvedLeave) {
        status = 'leave';
        label = approvedLeave.type || 'ခွင့်';
      } else if (isHoliday) {
        status = 'holiday';
        label = 'ရုံးပိတ်ရက်';
      } else if (isOffDay) {
        status = 'offday';
        label = 'နားရက်';
      }

      return { emp, status, label, time, lateMinutes };
    });
  }, [activeEmployees, records, selectedDate, selectedDbDate, holidays, leaveRequests]);

  const checkedInCount = dayAttendance.filter(a => a.status === 'present' || a.status === 'late').length;
  const pendingLeaves = leaveRequests.filter(l => l.status === 'pending');
  const monthAdvances = salaryAdvances.filter(a => (a.month || a.date?.slice(0, 7)) === selectedMonthStr);
  const monthAdvanceTotal = monthAdvances.reduce((sum, a) => sum + (Number(a.amount) || 0), 0);

  // Filtered Attendance Log
  const filteredLogRecords = useMemo(() => {
    if (attView === 'day') {
      return records.filter(r => r.date === selectedDbDate);
    }
    const [y, m] = attMonth.split('-');
    const suffix = `/${m}/${y}`;
    return records.filter(r => r.date && r.date.endsWith(suffix));
  }, [records, attView, selectedDbDate, attMonth]);

  const logLateCount = filteredLogRecords.filter(r => r.isLate).length;

  // Handlers
  const handleAddLeave = async (e) => {
    e.preventDefault();
    const emp = activeEmployees.find(x => x.id === leaveEmpId);
    if (!emp || !leaveStart || !leaveEnd) return;
    try {
      await addDoc(collection(db, 'artifacts', appId, 'users', 'shared_company', 'leave_requests'), {
        employeeId: emp.id,
        employeeName: emp.name,
        startDate: leaveStart,
        endDate: leaveEnd < leaveStart ? leaveStart : leaveEnd,
        type: leaveType,
        reason: leaveReason.trim(),
        status: 'pending',
        createdAt: Date.now()
      });
      setLeaveEmpId('');
      setLeaveReason('');
      setShowLeaveForm(false);
      showNotification('ခွင့်တင်လွှာ ထည့်သွင်းပြီးပါပြီ။');
    } catch (err) {
      showNotification('ခွင့်တင်လွှာ သိမ်းဆည်းမရပါ။', 'error');
    }
  };

  const handleLeaveStatus = async (id, status) => {
    try {
      await updateDoc(doc(db, 'artifacts', appId, 'users', 'shared_company', 'leave_requests', id), {
        status,
        decidedAt: Date.now()
      });
      showNotification(status === 'approved' ? 'ခွင့် အတည်ပြုပြီးပါပြီ။' : 'ခွင့် ငြင်းပယ်ပြီးပါပြီ။');
    } catch (err) {
      showNotification('လုပ်ဆောင်မှု မအောင်မြင်ပါ။', 'error');
    }
  };

  const handleDeleteLeave = async (id) => {
    try {
      await deleteDoc(doc(db, 'artifacts', appId, 'users', 'shared_company', 'leave_requests', id));
      showNotification('ခွင့်မှတ်တမ်း ဖျက်ပြီးပါပြီ။');
    } catch (err) {
      showNotification('ဖျက်မရပါ။', 'error');
    }
  };

  const handleAddAdvance = async (e) => {
    e.preventDefault();
    const emp = activeEmployees.find(x => x.id === advEmpId);
    const numAmount = Number(advAmount);
    if (!emp || !numAmount || numAmount <= 0 || !advDate) return;
    try {
      await addDoc(collection(db, 'artifacts', appId, 'users', 'shared_company', 'salary_advances'), {
        employeeId: emp.id,
        employeeName: emp.name,
        amount: numAmount,
        date: advDate,
        month: advDate.slice(0, 7),
        note: advNote.trim(),
        createdAt: Date.now()
      });
      setAdvEmpId('');
      setAdvAmount('');
      setAdvNote('');
      showNotification(`${emp.name} အတွက် လစာကြိုတင် ${numAmount.toLocaleString()} ကျပ် မှတ်တမ်းတင်ပြီးပါပြီ။`);
    } catch (err) {
      showNotification('လစာကြိုတင် မှတ်တမ်းတင်မရပါ။', 'error');
    }
  };

  const handleDeleteAdvance = async (id) => {
    try {
      await deleteDoc(doc(db, 'artifacts', appId, 'users', 'shared_company', 'salary_advances', id));
      showNotification('လစာကြိုတင် မှတ်တမ်း ဖျက်ပြီးပါပြီ။');
    } catch (err) {
      showNotification('ဖျက်မရပါ။', 'error');
    }
  };

  const handleAddHoliday = async (e) => {
    e.preventDefault();
    if (!holDate || !holName.trim()) return;
    try {
      await addDoc(collection(db, 'artifacts', appId, 'users', 'shared_company', 'holidays'), {
        date: holDate,
        name: holName.trim(),
        note: holNote.trim(),
        createdAt: Date.now()
      });
      setHolName('');
      setHolNote('');
      showNotification('ရုံးပိတ်ရက် ထည့်သွင်းပြီးပါပြီ။');
    } catch (err) {
      showNotification('ရုံးပိတ်ရက် သိမ်းဆည်းမရပါ။', 'error');
    }
  };

  const handleDeleteHoliday = async (id) => {
    try {
      await deleteDoc(doc(db, 'artifacts', appId, 'users', 'shared_company', 'holidays', id));
      showNotification('ရုံးပိတ်ရက် ဖျက်ပြီးပါပြီ။');
    } catch (err) {
      showNotification('ဖျက်မရပါ။', 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Date Filter Bar */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setSelectedDate(shiftDate(selectedDate, -1))}
            className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-600 flex items-center gap-1"
          >
            <ChevronLeft className="w-4 h-4" /> မနေ့
          </button>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => {
              if (e.target.value) {
                setSelectedDate(e.target.value);
                setAdvDate(e.target.value);
                setHolDate(e.target.value);
              }
            }}
            className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#5B3EB5]"
          />
          <button
            onClick={() => setSelectedDate(shiftDate(selectedDate, 1))}
            className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-600 flex items-center gap-1"
          >
            မနက်ဖြန် <ChevronRight className="w-4 h-4" />
          </button>
        </div>
        <button
          onClick={() => setSelectedDate(toIsoDate(new Date()))}
          className="px-4 py-1.5 rounded-lg bg-[#5B3EB5]/10 text-[#5B3EB5] hover:bg-[#5B3EB5]/20 text-xs font-bold transition-colors"
        >
          ဒီနေ့
        </button>
      </div>

      {/* Top 4 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-1">
            <span>ဝန်ထမ်း</span>
            <Users className="w-4 h-4 text-[#5B3EB5]" />
          </div>
          <div className="text-2xl font-extrabold text-slate-800">{activeEmployees.length} ဦး</div>
          <div className="text-[11px] text-slate-400 mt-0.5">{selectedDate}</div>
        </div>
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-1">
            <span>ဝင်ပြီး</span>
            <CheckCircle className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-extrabold text-emerald-600">{checkedInCount} ဦး</div>
          <div className="text-[11px] text-slate-400 mt-0.5">စုစုပေါင်း {activeEmployees.length} ဦးထဲမှ</div>
        </div>
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-1">
            <span>ခွင့် တင်ထား</span>
            <CalendarOff className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-extrabold text-amber-600">{pendingLeaves.length} ခု</div>
          <div className="text-[11px] text-slate-400 mt-0.5">ဆုံးဖြတ်ရန်</div>
        </div>
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-1">
            <span>လစာကြိုတင်</span>
            <Banknote className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-2xl font-extrabold text-slate-800">{monthAdvanceTotal.toLocaleString()} <span className="text-xs font-semibold text-slate-500">ကျပ်</span></div>
          <div className="text-[11px] text-slate-400 mt-0.5">လ ({selectedMonthStr})</div>
        </div>
      </div>

      {/* Section 1: Today's Attendance */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#5B3EB5]" />
            တက်ရောက်မှု ({selectedDate})
          </h3>
          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-600">
            {checkedInCount} / {activeEmployees.length} ဦး
          </span>
        </div>
        {dayAttendance.length === 0 ? (
          <p className="text-sm text-slate-400 text-center py-4">ဝန်ထမ်း မရှိသေးပါ။</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {dayAttendance.map(({ emp, status, label, time }) => (
              <div key={emp.id} className="flex items-center justify-between p-3 rounded-xl border border-slate-100 bg-slate-50/60">
                <div>
                  <div className="font-bold text-sm text-slate-800">{emp.name}</div>
                  <div className="text-xs text-slate-500">{emp.position || 'ဝန်ထမ်း'}</div>
                </div>
                <div className="text-right">
                  <span
                    className={`inline-block px-2.5 py-1 rounded-full text-xs font-bold ${
                      status === 'present'
                        ? 'bg-emerald-100 text-emerald-700'
                        : status === 'late'
                        ? 'bg-orange-100 text-orange-700'
                        : status === 'absent'
                        ? 'bg-red-100 text-red-700'
                        : status === 'leave'
                        ? 'bg-blue-100 text-blue-700'
                        : status === 'holiday' || status === 'offday'
                        ? 'bg-indigo-100 text-indigo-700'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {label}
                  </span>
                  {time && <div className="text-[11px] text-slate-400 mt-0.5">{time}</div>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Section 2: Leave Requests */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold text-slate-800">ခွင့် တင်ထားမှုများ</h3>
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-700">
              {pendingLeaves.length} ခု
            </span>
          </div>
          <button
            onClick={() => {
              setLeaveStart(selectedDate);
              setLeaveEnd(selectedDate);
              setShowLeaveForm(!showLeaveForm);
            }}
            className="text-xs font-bold px-3 py-1.5 rounded-lg bg-[#5B3EB5] text-white hover:bg-[#4c3299] flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> ခွင့်တင်မည်
          </button>
        </div>

        {showLeaveForm && (
          <form onSubmit={handleAddLeave} className="mb-4 p-4 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <select
              value={leaveEmpId}
              onChange={(e) => setLeaveEmpId(e.target.value)}
              required
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="">— ဝန်ထမ်း ရွေးပါ —</option>
              {activeEmployees.map(e => (
                <option key={e.id} value={e.id}>{e.name}</option>
              ))}
            </select>
            <select
              value={leaveType}
              onChange={(e) => setLeaveType(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="ခွင့်">သာမန်ခွင့်</option>
              <option value="နေမကောင်းခွင့်">နေမကောင်းခွင့်</option>
              <option value="အရေးပေါ်ခွင့်">အရေးပေါ်ခွင့်</option>
              <option value="လစာမဲ့ခွင့်">လစာမဲ့ခွင့်</option>
            </select>
            <input
              type="date"
              value={leaveStart}
              onChange={(e) => setLeaveStart(e.target.value)}
              required
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            />
            <input
              type="date"
              value={leaveEnd}
              onChange={(e) => setLeaveEnd(e.target.value)}
              required
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            />
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="အကြောင်းရင်း"
                value={leaveReason}
                onChange={(e) => setLeaveReason(e.target.value)}
                className="flex-1 min-w-0 px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              />
              <button type="submit" className="px-3 py-2 bg-[#5B3EB5] text-white rounded-lg text-xs font-bold whitespace-nowrap">
                သိမ်း
              </button>
            </div>
          </form>
        )}

        {leaveRequests.length === 0 ? (
          <p className="text-sm text-slate-400 text-center py-4">ဆုံးဖြတ်ရန် ခွင့်တင်လွှာ မရှိပါ။</p>
        ) : (
          <div className="space-y-2.5">
            {leaveRequests.slice(0, 15).map(req => (
              <div key={req.id} className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl border border-slate-100 bg-slate-50/60">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-slate-800">{req.employeeName}</span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-semibold">{req.type}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${
                      req.status === 'approved' ? 'bg-emerald-100 text-emerald-700' :
                      req.status === 'rejected' ? 'bg-red-100 text-red-700' :
                      'bg-amber-100 text-amber-700'
                    }`}>
                      {req.status === 'approved' ? 'အတည်ပြုပြီး' : req.status === 'rejected' ? 'ငြင်းပယ်' : 'စောင့်ဆိုင်း'}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    {req.startDate === req.endDate ? req.startDate : `${req.startDate} → ${req.endDate}`}
                    {req.reason ? ` · ${req.reason}` : ''}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {req.status === 'pending' && (
                    <>
                      <button
                        onClick={() => handleLeaveStatus(req.id, 'approved')}
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1"
                      >
                        <Check className="w-3.5 h-3.5" /> အတည်ပြု
                      </button>
                      <button
                        onClick={() => handleLeaveStatus(req.id, 'rejected')}
                        className="px-2.5 py-1.5 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700 text-xs font-bold flex items-center gap-1"
                      >
                        <X className="w-3.5 h-3.5" /> ငြင်းပယ်
                      </button>
                    </>
                  )}
                  <button
                    onClick={() => handleDeleteLeave(req.id)}
                    className="p-1.5 text-slate-400 hover:text-red-500 rounded-lg hover:bg-red-50"
                    title="ဖျက်မည်"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Section 3 & 4: Salary Advances */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
          <h3 className="text-base font-bold text-slate-800 mb-1">လစာကြိုတင် ပေးမည်</h3>
          <p className="text-xs text-slate-400 mb-4">လစာရှင်းချိန် အလိုအလျောက် နုတ်မည်</p>
          <form onSubmit={handleAddAdvance} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">ဝန်ထမ်း</label>
                <select
                  value={advEmpId}
                  onChange={(e) => setAdvEmpId(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="">— ရွေးပါ —</option>
                  {activeEmployees.map(e => (
                    <option key={e.id} value={e.id}>{e.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">ပမာဏ (ကျပ်)</label>
                <input
                  type="number"
                  min="1"
                  placeholder="0"
                  value={advAmount}
                  onChange={(e) => setAdvAmount(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">ရက်စွဲ</label>
                <input
                  type="date"
                  value={advDate}
                  onChange={(e) => setAdvDate(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">မှတ်ချက်</label>
                <input
                  type="text"
                  placeholder="ဥပမာ — ဆေးဖိုး"
                  value={advNote}
                  onChange={(e) => setAdvNote(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full py-2.5 bg-[#5B3EB5] hover:bg-[#4c3299] text-white font-bold text-sm rounded-xl transition-colors"
            >
              ကြိုတင် မှတ်မည်
            </button>
          </form>

          {/* This Month's Advances */}
          <div className="mt-5 pt-4 border-t border-slate-100">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-bold text-slate-700">ဒီလ လစာကြိုတင်များ ({selectedMonthStr})</h4>
              <span className="text-xs font-bold text-rose-600 bg-rose-50 px-2.5 py-1 rounded-full">
                {monthAdvanceTotal.toLocaleString()} ကျပ်
              </span>
            </div>
            {monthAdvances.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-3">မရှိပါ။</p>
            ) : (
              <div className="space-y-2 max-h-56 overflow-y-auto">
                {monthAdvances.map(adv => (
                  <div key={adv.id} className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-sm">
                    <div>
                      <div className="font-bold text-slate-800">{adv.employeeName}</div>
                      <div className="text-xs text-slate-400">{adv.date}{adv.note ? ` · ${adv.note}` : ''}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-rose-600">{Number(adv.amount).toLocaleString()} ကျပ်</span>
                      <button onClick={() => handleDeleteAdvance(adv.id)} className="text-slate-400 hover:text-red-500 p-1">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Section 5: Public Holidays */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
          <h3 className="text-base font-bold text-slate-800 mb-1">ရုံးပိတ်ရက်</h3>
          <p className="text-xs text-slate-400 mb-4">ရုံးပိတ်ရက် သတ်မှတ်ထားသောနေ့များတွင် Absent အလိုအလျောက် မဝင်ပါ</p>
          <form onSubmit={handleAddHoliday} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">ရက်စွဲ</label>
                <input
                  type="date"
                  value={holDate}
                  onChange={(e) => setHolDate(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">အမည်</label>
                <input
                  type="text"
                  placeholder="ဥပမာ — သီတင်းကျွတ်"
                  value={holName}
                  onChange={(e) => setHolName(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">မှတ်ချက်</label>
              <input
                type="text"
                placeholder="မဖြစ်မနေ မဟုတ်"
                value={holNote}
                onChange={(e) => setHolNote(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 bg-slate-800 hover:bg-slate-900 text-white font-bold text-sm rounded-xl transition-colors"
            >
              ရုံးပိတ်ရက် ထည့်မည်
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-slate-100">
            <h4 className="text-sm font-bold text-slate-700 mb-3">သတ်မှတ်ထားသော ရုံးပိတ်ရက်များ ({holidays.length})</h4>
            {holidays.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-3">မရှိပါ။</p>
            ) : (
              <div className="space-y-2 max-h-56 overflow-y-auto">
                {holidays.map(h => (
                  <div key={h.id} className="flex items-center justify-between p-2.5 rounded-lg bg-rose-50/60 border border-rose-100 text-sm">
                    <div>
                      <div className="font-bold text-rose-800">{h.name}</div>
                      <div className="text-xs text-rose-600/80">{h.date}{h.note ? ` · ${h.note}` : ''}</div>
                    </div>
                    <button onClick={() => handleDeleteHoliday(h.id)} className="text-rose-400 hover:text-red-600 p-1">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Section 6: Attendance Log (Daily / Monthly) */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#5B3EB5]" /> တက်ရောက်မှု မှတ်တမ်း
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {attView === 'day' ? selectedDate : attMonth} · {filteredLogRecords.length} မှတ်တမ်း · နောက်ကျ {logLateCount} ခု
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="bg-slate-100 p-1 rounded-xl flex">
              <button
                onClick={() => setAttView('day')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors ${attView === 'day' ? 'bg-white text-[#5B3EB5] shadow-sm' : 'text-slate-500'}`}
              >
                တစ်ရက်ချင်း
              </button>
              <button
                onClick={() => setAttView('month')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors ${attView === 'month' ? 'bg-white text-[#5B3EB5] shadow-sm' : 'text-slate-500'}`}
              >
                တစ်လလုံး
              </button>
            </div>
            {attView === 'month' && (
              <input
                type="month"
                value={attMonth}
                onChange={(e) => setAttMonth(e.target.value)}
                className="px-2.5 py-1 border border-slate-300 rounded-lg text-xs font-bold"
              />
            )}
          </div>
        </div>

        {filteredLogRecords.length === 0 ? (
          <p className="text-sm text-slate-400 text-center py-6">
            {attView === 'day' ? 'ဤရက်အတွက် တက်ရောက်မှု မှတ်တမ်း မရှိပါ။' : 'ဤလအတွက် တက်ရောက်မှု မှတ်တမ်း မရှိပါ။'}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                  <th className="p-2.5">ရက်စွဲ</th>
                  <th className="p-2.5">ဝန်ထမ်း</th>
                  <th className="p-2.5">အချိန်</th>
                  <th className="p-2.5 text-right">အခြေအနေ</th>
                </tr>
              </thead>
              <tbody>
                {filteredLogRecords.slice(0, 60).map(r => (
                  <tr key={r.id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="p-2.5 text-xs text-slate-500">{r.date}</td>
                    <td className="p-2.5 font-semibold text-slate-800">{r.employeeName}</td>
                    <td className="p-2.5 text-xs text-slate-600">{r.time}</td>
                    <td className="p-2.5 text-right">
                      {r.isAbsent ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-red-100 text-red-700">
                          <XCircle className="w-3 h-3" /> ပျက်ကွက်
                        </span>
                      ) : r.isLate ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-orange-100 text-orange-700">
                          <AlertCircle className="w-3 h-3" /> နောက်ကျ ({r.lateMinutes}m)
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700">
                          <CheckCircle className="w-3 h-3" /> အချိန်မှန်
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
