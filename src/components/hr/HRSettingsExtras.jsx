import React, { useState, useEffect } from 'react';
import { Calculator, Save } from 'lucide-react';
import { doc, updateDoc } from 'firebase/firestore';

export default function HRSettingsExtras({
  db,
  appId,
  employees,
  absentDeduction,
  leaveDeduction,
  lateDeduction,
  updateSettings,
  showNotification
}) {
  const activeEmployees = employees.filter(e => e.isActive !== false);

  // Local state for deduction rates (supports Global Default OR per-employee)
  const [dedEmpId, setDedEmpId] = useState('');
  const [absentInput, setAbsentInput] = useState(absentDeduction ?? 0);
  const [leaveInput, setLeaveInput] = useState(leaveDeduction ?? 0);
  const [lateInput, setLateInput] = useState(lateDeduction ?? 0);

  useEffect(() => {
    if (!dedEmpId) {
      setAbsentInput(absentDeduction ?? 0);
      setLeaveInput(leaveDeduction ?? 0);
      setLateInput(lateDeduction ?? 0);
    } else {
      const emp = employees.find(e => e.id === dedEmpId);
      if (emp) {
        setAbsentInput(emp.absentDeduction ?? absentDeduction ?? 0);
        setLeaveInput(emp.leaveDeduction ?? leaveDeduction ?? 0);
        setLateInput(emp.lateDeduction ?? lateDeduction ?? 0);
      }
    }
  }, [dedEmpId, employees, absentDeduction, leaveDeduction, lateDeduction]);

  const handleSaveDeductions = async (e) => {
    e.preventDefault();
    const payload = {
      absentDeduction: Math.max(0, Number(absentInput) || 0),
      leaveDeduction: Math.max(0, Number(leaveInput) || 0),
      lateDeduction: Math.max(0, Number(lateInput) || 0)
    };
    try {
      if (!dedEmpId) {
        await updateSettings(payload);
        showNotification('အားလုံးအတွက် (Default) နုတ်ကြေး နှုန်းထားများ သိမ်းဆည်းပြီးပါပြီ။');
      } else {
        const emp = employees.find(x => x.id === dedEmpId);
        await updateDoc(doc(db, 'artifacts', appId, 'users', 'shared_company', 'employees', dedEmpId), payload);
        showNotification(`${emp?.name || 'ဝန်ထမ်း'} အတွက် နုတ်ကြေး နှုန်းထားများ သိမ်းဆည်းပြီးပါပြီ။`);
      }
    } catch (err) {
      showNotification('နုတ်ကြေး နှုန်းထား သိမ်းဆည်းမရပါ။', 'error');
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
      <div className="mb-4">
        <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
          <Calculator className="w-5 h-5 text-[#5B3EB5]" /> လစာ နုတ်ကြေး နှုန်းထားများ
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          ဤနှုန်းထားများကို HR → လစာ (Payroll) တွက်ချက်ရာတွင် အလိုအလျောက် နုတ်ယူတွက်ချက်ပေးပါမည်။
        </p>
      </div>

      <form onSubmit={handleSaveDeductions} className="space-y-4">
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5">
            ဝန်ထမ်း ရွေးချယ်ရန် (တစ်ဦးချင်း မတူညီသော နုတ်ကြေး သတ်မှတ်နိုင်သည်)
          </label>
          <select
            value={dedEmpId}
            onChange={(e) => setDedEmpId(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm font-semibold border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-[#5B3EB5]"
          >
            <option value="">— အားလုံးအတွက် (Default နှုန်းထား) —</option>
            {activeEmployees.map(e => (
              <option key={e.id} value={e.id}>
                {e.name} ({e.position || 'ဝန်ထမ်း'}) {e.baseSalary ? `· လစာ ${Number(e.baseSalary).toLocaleString()}` : ''}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              ပျက်ရက် နုတ်ကြေး (၁ ရက်)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min="0"
                placeholder="0"
                value={absentInput}
                onChange={(e) => setAbsentInput(e.target.value)}
                className="w-full px-3 py-2 text-sm font-bold text-red-600 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#5B3EB5]"
              />
              <span className="text-xs font-semibold text-slate-500 whitespace-nowrap">ကျပ်/ရက်</span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              ခွင့်တိုင်ရင် နုတ်ကြေး (၁ ရက်)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min="0"
                placeholder="0"
                value={leaveInput}
                onChange={(e) => setLeaveInput(e.target.value)}
                className="w-full px-3 py-2 text-sm font-bold text-amber-600 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#5B3EB5]"
              />
              <span className="text-xs font-semibold text-slate-500 whitespace-nowrap">ကျပ်/ရက်</span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              အချိန်နောက်ကျ နုတ်ကြေး (၁ မိနစ်)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min="0"
                placeholder="0"
                value={lateInput}
                onChange={(e) => setLateInput(e.target.value)}
                className="w-full px-3 py-2 text-sm font-bold text-orange-600 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#5B3EB5]"
              />
              <span className="text-xs font-semibold text-slate-500 whitespace-nowrap">ကျပ်/မိနစ်</span>
            </div>
          </div>
        </div>

        <button
          type="submit"
          className="w-full sm:w-auto px-6 py-2.5 bg-[#5B3EB5] hover:bg-[#4c3299] text-white font-bold text-sm rounded-xl flex items-center justify-center gap-2 transition-colors shadow-sm"
        >
          <Save className="w-4 h-4" /> {dedEmpId ? 'ရွေးထားသော ဝန်ထမ်းအတွက် သိမ်းမည်' : 'Default နှုန်းထား သိမ်းမည်'}
        </button>
      </form>

      {/* Per-Employee Current Deduction Rates Summary */}
      {activeEmployees.length > 0 && (
        <div className="mt-5 pt-4 border-t border-slate-100">
          <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2.5">
            ဝန်ထမ်းတစ်ဦးချင်း လက်ရှိ နုတ်ကြေးနှုန်းထားများ (နှိပ်၍ ပြင်နိုင်သည်)
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {activeEmployees.map(emp => {
              const aRate = emp.absentDeduction ?? absentDeduction ?? 0;
              const lRate = emp.leaveDeduction ?? leaveDeduction ?? 0;
              const ltRate = emp.lateDeduction ?? lateDeduction ?? 0;
              const isCustom = emp.absentDeduction !== undefined || emp.leaveDeduction !== undefined || emp.lateDeduction !== undefined;
              return (
                <button
                  key={emp.id}
                  type="button"
                  onClick={() => setDedEmpId(emp.id)}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    dedEmpId === emp.id
                      ? 'border-[#5B3EB5] bg-[#5B3EB5]/5 ring-1 ring-[#5B3EB5]/30'
                      : 'border-slate-100 bg-slate-50 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-slate-800">{emp.name}</span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${isCustom ? 'bg-indigo-100 text-[#5B3EB5]' : 'bg-slate-200 text-slate-600'}`}>
                      {isCustom ? 'သီးသန့်' : 'Default'}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1 flex flex-wrap gap-x-3 gap-y-0.5">
                    <span>ပျက်: <strong className="text-red-600">{Number(aRate).toLocaleString()}</strong></span>
                    <span>ခွင့်: <strong className="text-amber-600">{Number(lRate).toLocaleString()}</strong></span>
                    <span>နောက်ကျ: <strong className="text-orange-600">{Number(ltRate).toLocaleString()}</strong>/m</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
