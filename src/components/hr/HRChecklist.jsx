import React, { useState, useEffect } from 'react';
import { CheckSquare, Square, Plus, Trash2 } from 'lucide-react';
import { collection, addDoc, deleteDoc, doc, setDoc, onSnapshot } from 'firebase/firestore';

export default function HRChecklist({ db, appId, checklists, selectedDate, setSelectedDate, showNotification }) {
  const [title, setTitle] = useState('');
  const [sortOrder, setSortOrder] = useState(0);
  const [completedIds, setCompletedIds] = useState([]);

  useEffect(() => {
    if (!db || !selectedDate) return;
    const unsub = onSnapshot(
      doc(db, 'artifacts', appId, 'users', 'shared_company', 'hr_checklist_logs', selectedDate),
      (snap) => {
        if (snap.exists()) {
          setCompletedIds(snap.data().completedIds || []);
        } else {
          setCompletedIds([]);
        }
      }
    );
    return () => unsub();
  }, [db, appId, selectedDate]);

  const sortedItems = [...checklists].sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
  const totalCount = sortedItems.length;
  const doneCount = sortedItems.filter(item => completedIds.includes(item.id)).length;
  const pct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

  const toggleItem = async (id) => {
    const next = completedIds.includes(id)
      ? completedIds.filter(x => x !== id)
      : [...completedIds, id];
    try {
      await setDoc(
        doc(db, 'artifacts', appId, 'users', 'shared_company', 'hr_checklist_logs', selectedDate),
        { completedIds: next, date: selectedDate, updatedAt: Date.now() },
        { merge: true }
      );
    } catch (err) {
      showNotification('Checklist သိမ်းဆည်းမရပါ။', 'error');
    }
  };

  const handleAddItem = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    try {
      await addDoc(collection(db, 'artifacts', appId, 'users', 'shared_company', 'hr_checklists'), {
        title: title.trim(),
        sortOrder: Number(sortOrder) || 0,
        createdAt: Date.now()
      });
      setTitle('');
      setSortOrder(0);
      showNotification('Checklist အသစ် ထည့်သွင်းပြီးပါပြီ။');
    } catch (err) {
      showNotification('ထည့်သွင်းမရပါ။', 'error');
    }
  };

  const handleDeleteItem = async (id) => {
    try {
      await deleteDoc(doc(db, 'artifacts', appId, 'users', 'shared_company', 'hr_checklists', id));
      showNotification('Checklist ဖျက်ပြီးပါပြီ။');
    } catch (err) {
      showNotification('ဖျက်မရပါ။', 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Progress Card */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div>
            <h3 className="text-base font-bold text-slate-800">နေ့စဉ် ပြီးစီးမှု</h3>
            <p className="text-xs text-slate-400">နေ့စဉ် လုပ်ငန်းစဉ်များကို အမှတ်အသား ပြုလုပ်နိုင်ပါသည်</p>
          </div>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
            className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm font-bold text-slate-700"
          />
        </div>
        <div className="flex items-end justify-between mb-2">
          <div className="text-2xl font-extrabold text-slate-800">
            {doneCount} <span className="text-sm font-semibold text-slate-400">/ {totalCount}</span>
          </div>
          <div className="text-sm font-bold text-[#5B3EB5]">{pct}% ပြီးစီး</div>
        </div>
        <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-[#5B3EB5] transition-all duration-300 rounded-full"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Checklist Items */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-slate-800">Checklist များ</h3>
          <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600">
            {totalCount} ခု
          </span>
        </div>
        {sortedItems.length === 0 ? (
          <p className="text-sm text-slate-400 text-center py-6">Checklist မရှိသေးပါ။ အောက်တွင် အသစ်ထည့်ပါ။</p>
        ) : (
          <div className="space-y-2">
            {sortedItems.map(item => {
              const checked = completedIds.includes(item.id);
              return (
                <div
                  key={item.id}
                  className={`flex items-center justify-between p-3.5 rounded-xl border transition-all ${
                    checked ? 'bg-emerald-50/70 border-emerald-200' : 'bg-slate-50/60 border-slate-100 hover:bg-slate-100/60'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleItem(item.id)}
                    className="flex items-center gap-3 flex-1 text-left"
                  >
                    {checked ? (
                      <CheckSquare className="w-5 h-5 text-emerald-600 shrink-0" />
                    ) : (
                      <Square className="w-5 h-5 text-slate-400 shrink-0" />
                    )}
                    <span className={`text-sm font-semibold ${checked ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                      {item.title}
                    </span>
                  </button>
                  <button
                    onClick={() => handleDeleteItem(item.id)}
                    className="p-1.5 text-slate-400 hover:text-red-500 rounded-lg"
                    title="ဖျက်မည်"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add Checklist Item Form */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
        <div className="flex items-center gap-2 mb-4">
          <h3 className="text-base font-bold text-slate-800">Checklist အသစ်</h3>
          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-[#5B3EB5]">Admin</span>
        </div>
        <form onSubmit={handleAddItem} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            placeholder="ဥပမာ — ဆိုင်ခန်း သန့်ရှင်းရေး"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
          <input
            type="number"
            placeholder="အစဉ် (0)"
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
            className="w-full sm:w-28 px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
          <button
            type="submit"
            className="px-5 py-2 bg-[#5B3EB5] hover:bg-[#4c3299] text-white font-bold text-sm rounded-xl flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" /> ထည့်မည်
          </button>
        </form>
      </div>
    </div>
  );
}
