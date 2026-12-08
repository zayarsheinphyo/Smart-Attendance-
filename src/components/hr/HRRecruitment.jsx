import React, { useState } from 'react';
import { Briefcase, UserPlus, Trash2, CheckCircle, Phone } from 'lucide-react';
import { collection, addDoc, updateDoc, deleteDoc, doc } from 'firebase/firestore';

const SOURCES = ['Facebook', 'Walk-in', 'မိတ်ဆက်', 'အခြား'];
const APPLICANT_STATUSES = [
  { value: 'new', label: 'လျှောက်လွှာ အသစ်', color: 'bg-blue-100 text-blue-700' },
  { value: 'interview', label: 'Interview', color: 'bg-amber-100 text-amber-700' },
  { value: 'hired', label: 'အလုပ်ခန့်ပြီး', color: 'bg-emerald-100 text-emerald-700' },
  { value: 'rejected', label: 'ပယ်ချ', color: 'bg-slate-200 text-slate-600' }
];

export default function HRRecruitment({ db, appId, jobOpenings, applicants, showNotification }) {
  // Opening Form
  const [position, setPosition] = useState('');
  const [qty, setQty] = useState(1);
  const [salaryMin, setSalaryMin] = useState('');
  const [salaryMax, setSalaryMax] = useState('');
  const [requirements, setRequirements] = useState('');
  const [deadline, setDeadline] = useState('');

  // Applicant Form
  const [appName, setAppName] = useState('');
  const [appPhone, setAppPhone] = useState('');
  const [appPosition, setAppPosition] = useState('');
  const [appSource, setAppSource] = useState('Facebook');
  const [appOpeningId, setAppOpeningId] = useState('');
  const [appNote, setAppNote] = useState('');

  const openPositions = jobOpenings.filter(j => j.status !== 'closed');
  const newAppsCount = applicants.filter(a => a.status === 'new').length;
  const interviewCount = applicants.filter(a => a.status === 'interview').length;
  const hiredCount = applicants.filter(a => a.status === 'hired').length;

  const handleCreateOpening = async (e) => {
    e.preventDefault();
    if (!position.trim()) return;
    try {
      await addDoc(collection(db, 'artifacts', appId, 'users', 'shared_company', 'hr_job_openings'), {
        position: position.trim(),
        qty: Number(qty) || 1,
        salaryMin: Number(salaryMin) || 0,
        salaryMax: Number(salaryMax) || 0,
        requirements: requirements.trim(),
        deadline: deadline || '',
        status: 'open',
        createdAt: Date.now()
      });
      setPosition('');
      setQty(1);
      setSalaryMin('');
      setSalaryMax('');
      setRequirements('');
      setDeadline('');
      showNotification('ရာထူး အသစ် ဖွင့်ပြီးပါပြီ။');
    } catch (err) {
      showNotification('ရာထူး ဖွင့်မရပါ။', 'error');
    }
  };

  const handleToggleOpening = async (job) => {
    try {
      await updateDoc(doc(db, 'artifacts', appId, 'users', 'shared_company', 'hr_job_openings', job.id), {
        status: job.status === 'closed' ? 'open' : 'closed'
      });
    } catch (err) {}
  };

  const handleDeleteOpening = async (id) => {
    try {
      await deleteDoc(doc(db, 'artifacts', appId, 'users', 'shared_company', 'hr_job_openings', id));
      showNotification('ရာထူး ဖျက်ပြီးပါပြီ။');
    } catch (err) {}
  };

  const handleAddApplicant = async (e) => {
    e.preventDefault();
    if (!appName.trim()) return;
    try {
      const linkedJob = jobOpenings.find(j => j.id === appOpeningId);
      await addDoc(collection(db, 'artifacts', appId, 'users', 'shared_company', 'hr_applicants'), {
        name: appName.trim(),
        phone: appPhone.trim(),
        position: appPosition.trim() || linkedJob?.position || 'ဝန်ထမ်း',
        source: appSource,
        openingId: appOpeningId,
        note: appNote.trim(),
        status: 'new',
        addedToEmployees: false,
        createdAt: Date.now()
      });
      setAppName('');
      setAppPhone('');
      setAppPosition('');
      setAppOpeningId('');
      setAppNote('');
      showNotification('လျှောက်လွှာ ထည့်သွင်းပြီးပါပြီ။');
    } catch (err) {
      showNotification('လျှောက်လွှာ သိမ်းဆည်းမရပါ။', 'error');
    }
  };

  const handleApplicantStatus = async (id, status) => {
    try {
      await updateDoc(doc(db, 'artifacts', appId, 'users', 'shared_company', 'hr_applicants', id), { status });
      showNotification('လျှောက်လွှာ အခြေအနေ ပြောင်းပြီးပါပြီ။');
    } catch (err) {}
  };

  const handleConvertToEmployee = async (app) => {
    try {
      await addDoc(collection(db, 'artifacts', appId, 'users', 'shared_company', 'employees'), {
        name: app.name,
        position: app.position || 'ဝန်ထမ်း',
        offDays: [],
        baseSalary: 0,
        liveInBenefit: 0,
        isActive: true,
        createdAt: Date.now()
      });
      await updateDoc(doc(db, 'artifacts', appId, 'users', 'shared_company', 'hr_applicants', app.id), {
        status: 'hired',
        addedToEmployees: true
      });
      showNotification(`${app.name} ကို ဝန်ထမ်းစာရင်းထဲ ထည့်သွင်းပြီးပါပြီ။`);
    } catch (err) {
      showNotification('ဝန်ထမ်းစာရင်းထဲ ထည့်မရပါ။', 'error');
    }
  };

  const handleDeleteApplicant = async (id) => {
    try {
      await deleteDoc(doc(db, 'artifacts', appId, 'users', 'shared_company', 'hr_applicants', id));
      showNotification('လျှောက်လွှာ ဖျက်ပြီးပါပြီ။');
    } catch (err) {}
  };

  return (
    <div className="space-y-6">
      {/* 4 Pipeline KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4">
          <div className="text-xs font-semibold text-slate-500">ဖွင့်ထားသော ရာထူး</div>
          <div className="text-2xl font-extrabold text-[#5B3EB5] mt-1">{openPositions.length}</div>
          <div className="text-[11px] text-slate-400">လူခေါ်နေ</div>
        </div>
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4">
          <div className="text-xs font-semibold text-slate-500">လျှောက်လွှာ အသစ်</div>
          <div className="text-2xl font-extrabold text-blue-600 mt-1">{newAppsCount}</div>
          <div className="text-[11px] text-slate-400">စစ်ရန်</div>
        </div>
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4">
          <div className="text-xs font-semibold text-slate-500">Interview</div>
          <div className="text-2xl font-extrabold text-amber-600 mt-1">{interviewCount}</div>
          <div className="text-[11px] text-slate-400">ရက်ချိန်း</div>
        </div>
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4">
          <div className="text-xs font-semibold text-slate-500">အလုပ်ခန့်ပြီး</div>
          <div className="text-2xl font-extrabold text-emerald-600 mt-1">{hiredCount}</div>
          <div className="text-[11px] text-slate-400">ဝန်ထမ်းစာရင်းသွင်းရန်</div>
        </div>
      </div>

      {/* Two Inline Forms */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Form 1: New Job Opening */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
          <h3 className="text-base font-bold text-slate-800 mb-4 flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-[#5B3EB5]" /> ရာထူး အသစ်
          </h3>
          <form onSubmit={handleCreateOpening} className="space-y-3">
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1">ရာထူး</label>
                <input
                  type="text"
                  placeholder="ဥပမာ — Service / Reception"
                  value={position}
                  onChange={(e) => setPosition(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">လိုအပ်သူ</label>
                <input
                  type="number"
                  min="1"
                  value={qty}
                  onChange={(e) => setQty(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">လစာ အနည်းဆုံး</label>
                <input
                  type="number"
                  placeholder="0"
                  value={salaryMin}
                  onChange={(e) => setSalaryMin(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">လစာ အများဆုံး</label>
                <input
                  type="number"
                  placeholder="0"
                  value={salaryMax}
                  onChange={(e) => setSalaryMax(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">လိုအပ်ချက် / တာဝန်</label>
              <textarea
                rows={2}
                placeholder="အတွေ့အကြုံ / အရည်အချင်း"
                value={requirements}
                onChange={(e) => setRequirements(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">နောက်ဆုံးရက်</label>
              <input
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <button type="submit" className="w-full py-2.5 bg-[#5B3EB5] hover:bg-[#4c3299] text-white font-bold text-sm rounded-xl">
              ရာထူး ဖွင့်မည်
            </button>
          </form>
        </div>

        {/* Form 2: New Applicant */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
          <h3 className="text-base font-bold text-slate-800 mb-4 flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-[#5B3EB5]" /> လျှောက်လွှာ အသစ်
          </h3>
          <form onSubmit={handleAddApplicant} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">အမည်</label>
                <input
                  type="text"
                  placeholder="ဥပမာ — ကိုဇော်"
                  value={appName}
                  onChange={(e) => setAppName(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">ဖုန်း</label>
                <input
                  type="text"
                  placeholder="09 xxx"
                  value={appPhone}
                  onChange={(e) => setAppPhone(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">ရာထူး</label>
                <input
                  type="text"
                  placeholder="Service"
                  value={appPosition}
                  onChange={(e) => setAppPosition(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Source</label>
                <select
                  value={appSource}
                  onChange={(e) => setAppSource(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {SOURCES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">ဖွင့်ထားသော ရာထူးနှင့် ချိတ်ရန်</label>
              <select
                value={appOpeningId}
                onChange={(e) => setAppOpeningId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="">— မချိတ်ပါ —</option>
                {openPositions.map(j => (
                  <option key={j.id} value={j.id}>{j.position} ({j.qty} ဦး)</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">မှတ်ချက်</label>
              <textarea
                rows={2}
                placeholder="အတွေ့အကြုံ / မှတ်ချက်"
                value={appNote}
                onChange={(e) => setAppNote(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <button type="submit" className="w-full py-2.5 bg-slate-800 hover:bg-slate-900 text-white font-bold text-sm rounded-xl">
              လျှောက်လွှာ ထည့်မည်
            </button>
          </form>
        </div>
      </div>

      {/* Job Openings List */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
        <h3 className="text-base font-bold text-slate-800 mb-4">ဖွင့်ထားသော ရာထူးများ ({jobOpenings.length})</h3>
        {jobOpenings.length === 0 ? (
          <p className="text-sm text-slate-400 text-center py-4">ရာထူး မဖွင့်ရသေးပါ။</p>
        ) : (
          <div className="space-y-2.5">
            {jobOpenings.map(job => (
              <div key={job.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-slate-800">{job.position}</span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-indigo-50 text-[#5B3EB5] font-bold">{job.qty} ဦး</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${job.status === 'closed' ? 'bg-slate-200 text-slate-600' : 'bg-emerald-100 text-emerald-700'}`}>
                      {job.status === 'closed' ? 'ပိတ်ပြီး' : 'ဖွင့်ထား'}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    {(job.salaryMin > 0 || job.salaryMax > 0) && (
                      <span>လစာ: {Number(job.salaryMin).toLocaleString()} ~ {Number(job.salaryMax).toLocaleString()} ကျပ်</span>
                    )}
                    {job.deadline && <span className="ml-2">· နောက်ဆုံးရက်: {job.deadline}</span>}
                  </div>
                  {job.requirements && <p className="text-xs text-slate-600 mt-1">{job.requirements}</p>}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleToggleOpening(job)}
                    className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-600 hover:bg-slate-100"
                  >
                    {job.status === 'closed' ? 'ပြန်ဖွင့်' : 'ပိတ်မည်'}
                  </button>
                  <button onClick={() => handleDeleteOpening(job.id)} className="p-1.5 text-slate-400 hover:text-red-500">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Applicants List */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
        <h3 className="text-base font-bold text-slate-800 mb-4">လျှောက်လွှာများ ({applicants.length})</h3>
        {applicants.length === 0 ? (
          <p className="text-sm text-slate-400 text-center py-4">လျှောက်လွှာ မရှိသေးပါ။</p>
        ) : (
          <div className="space-y-2.5">
            {applicants.map(app => {
              const statusObj = APPLICANT_STATUSES.find(s => s.value === app.status) || APPLICANT_STATUSES[0];
              return (
                <div key={app.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-sm text-slate-800">{app.name}</span>
                      <span className="text-xs text-slate-500">({app.position})</span>
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-200 text-slate-600 font-semibold">{app.source}</span>
                      <span className={`text-[11px] px-2 py-0.5 rounded-full font-bold ${statusObj.color}`}>{statusObj.label}</span>
                    </div>
                    <div className="text-xs text-slate-500 mt-1 flex items-center gap-3">
                      {app.phone && <span className="flex items-center gap-1"><Phone className="w-3 h-3" /> {app.phone}</span>}
                      {app.note && <span>{app.note}</span>}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={app.status || 'new'}
                      onChange={(e) => handleApplicantStatus(app.id, e.target.value)}
                      className="px-2.5 py-1 text-xs font-bold border border-slate-300 rounded-lg bg-white"
                    >
                      {APPLICANT_STATUSES.map(s => (
                        <option key={s.value} value={s.value}>{s.label}</option>
                      ))}
                    </select>
                    {!app.addedToEmployees ? (
                      <button
                        onClick={() => handleConvertToEmployee(app)}
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1"
                        title="ဝန်ထမ်းစာရင်းထဲ တိုက်ရိုက်ထည့်မည်"
                      >
                        <CheckCircle className="w-3.5 h-3.5" /> ဝန်ထမ်းခန့်မည်
                      </button>
                    ) : (
                      <span className="text-xs font-bold text-emerald-600 px-2 py-1">ဝန်ထမ်းထည့်ပြီး ✓</span>
                    )}
                    <button onClick={() => handleDeleteApplicant(app.id)} className="p-1.5 text-slate-400 hover:text-red-500">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
