import React, { useState, useEffect } from 'react';
import {
  Briefcase, Wallet, CalendarDays, BookOpen, CheckSquare, UserPlus, LayoutGrid
} from 'lucide-react';
import { collection, onSnapshot } from 'firebase/firestore';
import HROverview from './HROverview';
import HRPayroll from './HRPayroll';
import HRCalendar from './HRCalendar';
import HRSop from './HRSop';
import HRChecklist from './HRChecklist';
import HRRecruitment from './HRRecruitment';

const SUB_TABS = [
  { id: 'overview', label: 'ခြုံငုံကြည့်ရှုရန်', icon: LayoutGrid },
  { id: 'payroll', label: 'လစာ', icon: Wallet },
  { id: 'calendar', label: 'နားရက် Calendar', icon: CalendarDays },
  { id: 'sop', label: 'SOP', icon: BookOpen },
  { id: 'checklist', label: 'Checklist', icon: CheckSquare },
  { id: 'recruitment', label: 'လူခေါ်', icon: UserPlus }
];

const getTodayIso = () => {
  const n = new Date();
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`;
};

export default function HRModule({
  db,
  appId,
  user,
  employees,
  records,
  leaveRequests,
  holidays,
  showNotification
}) {
  const [subTab, setSubTab] = useState('overview');
  const [selectedDate, setSelectedDate] = useState(getTodayIso);

  const [salaryAdvances, setSalaryAdvances] = useState([]);
  const [payrollSettlements, setPayrollSettlements] = useState([]);
  const [sops, setSops] = useState([]);
  const [checklists, setChecklists] = useState([]);
  const [jobOpenings, setJobOpenings] = useState([]);
  const [applicants, setApplicants] = useState([]);

  useEffect(() => {
    if (!user || !db) return;
    const base = ['artifacts', appId, 'users', 'shared_company'];

    const unsubAdv = onSnapshot(collection(db, ...base, 'salary_advances'), (snap) => {
      const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      setSalaryAdvances(list);
    });

    const unsubPay = onSnapshot(collection(db, ...base, 'payroll_settlements'), (snap) => {
      setPayrollSettlements(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });

    const unsubSop = onSnapshot(collection(db, ...base, 'hr_sops'), (snap) => {
      setSops(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });

    const unsubCheck = onSnapshot(collection(db, ...base, 'hr_checklists'), (snap) => {
      setChecklists(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });

    const unsubJobs = onSnapshot(collection(db, ...base, 'hr_job_openings'), (snap) => {
      const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      setJobOpenings(list);
    });

    const unsubApps = onSnapshot(collection(db, ...base, 'hr_applicants'), (snap) => {
      const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      setApplicants(list);
    });

    return () => {
      unsubAdv();
      unsubPay();
      unsubSop();
      unsubCheck();
      unsubJobs();
      unsubApps();
    };
  }, [user, db, appId]);

  const handleSelectDayFromCalendar = (isoDate) => {
    setSelectedDate(isoDate);
    setSubTab('overview');
  };

  return (
    <div className="space-y-6">
      {/* HR Module Header & Sub-Navigation Pills */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5 no-print">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#5B3EB5]/10 text-[#5B3EB5] flex items-center justify-center">
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-slate-800">HR / ဝန်ထမ်းစီမံခန့်ခွဲမှု</h2>
              <p className="text-xs text-slate-500">တက်ရောက်မှု · ခွင့် · လစာကြိုတင် · လစာ · SOP · Checklist · လူခေါ်</p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {SUB_TABS.map(tab => {
            const Icon = tab.icon;
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setSubTab(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                  active
                    ? 'bg-[#5B3EB5] text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Sub-Tab */}
      {subTab === 'overview' && (
        <HROverview
          db={db}
          appId={appId}
          employees={employees}
          records={records}
          leaveRequests={leaveRequests}
          salaryAdvances={salaryAdvances}
          holidays={holidays}
          selectedDate={selectedDate}
          setSelectedDate={setSelectedDate}
          showNotification={showNotification}
        />
      )}

      {subTab === 'payroll' && (
        <HRPayroll
          db={db}
          appId={appId}
          employees={employees}
          records={records}
          salaryAdvances={salaryAdvances}
          payrollSettlements={payrollSettlements}
          showNotification={showNotification}
        />
      )}

      {subTab === 'calendar' && (
        <HRCalendar
          employees={employees}
          leaveRequests={leaveRequests}
          holidays={holidays}
          onSelectDay={handleSelectDayFromCalendar}
        />
      )}

      {subTab === 'sop' && (
        <HRSop
          db={db}
          appId={appId}
          sops={sops}
          showNotification={showNotification}
        />
      )}

      {subTab === 'checklist' && (
        <HRChecklist
          db={db}
          appId={appId}
          checklists={checklists}
          selectedDate={selectedDate}
          setSelectedDate={setSelectedDate}
          showNotification={showNotification}
        />
      )}

      {subTab === 'recruitment' && (
        <HRRecruitment
          db={db}
          appId={appId}
          jobOpenings={jobOpenings}
          applicants={applicants}
          showNotification={showNotification}
        />
      )}
    </div>
  );
}
