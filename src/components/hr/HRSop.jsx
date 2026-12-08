import React, { useState } from 'react';
import { BookOpen, Edit2, Trash2, Save, X } from 'lucide-react';
import { collection, addDoc, updateDoc, deleteDoc, doc } from 'firebase/firestore';

const CATEGORIES = ['SOP', 'တာဝန်', 'JD'];

export default function HRSop({ db, appId, sops, showNotification }) {
  const [category, setCategory] = useState('SOP');
  const [sortOrder, setSortOrder] = useState(0);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [editingId, setEditingId] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    try {
      const payload = {
        category,
        sortOrder: Number(sortOrder) || 0,
        title: title.trim(),
        content: content.trim(),
        updatedAt: Date.now()
      };
      if (editingId) {
        await updateDoc(doc(db, 'artifacts', appId, 'users', 'shared_company', 'hr_sops', editingId), payload);
        showNotification('SOP / တာဝန် ပြင်ဆင်ပြီးပါပြီ။');
      } else {
        await addDoc(collection(db, 'artifacts', appId, 'users', 'shared_company', 'hr_sops'), {
          ...payload,
          createdAt: Date.now()
        });
        showNotification('SOP / တာဝန် အသစ် သိမ်းဆည်းပြီးပါပြီ။');
      }
      setEditingId(null);
      setTitle('');
      setContent('');
      setSortOrder(0);
    } catch (err) {
      showNotification('သိမ်းဆည်းမှု မအောင်မြင်ပါ။', 'error');
    }
  };

  const handleEdit = (item) => {
    setEditingId(item.id);
    setCategory(item.category || 'SOP');
    setSortOrder(item.sortOrder ?? 0);
    setTitle(item.title || '');
    setContent(item.content || '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id) => {
    try {
      await deleteDoc(doc(db, 'artifacts', appId, 'users', 'shared_company', 'hr_sops', id));
      showNotification('ဖျက်ပြီးပါပြီ။');
    } catch (err) {
      showNotification('ဖျက်မရပါ။', 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Create / Edit Inline Card */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-[#5B3EB5]" />
            {editingId ? 'SOP / တာဝန် ပြင်ဆင်မည်' : 'အသစ် ထည့်မည် (SOP · တာဝန် · JD)'}
          </h3>
          {editingId && (
            <button
              onClick={() => {
                setEditingId(null);
                setTitle('');
                setContent('');
                setSortOrder(0);
              }}
              className="text-xs font-semibold text-slate-500 hover:text-slate-700 flex items-center gap-1"
            >
              <X className="w-4 h-4" /> ပယ်ဖျက်
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">အမျိုးအစား</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">အစဉ်</label>
              <input
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">ခေါင်းစဉ်</label>
              <input
                type="text"
                placeholder="ဥပမာ — ဖုန်းလက်ခံပုံ"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">အကြောင်းအရာ</label>
            <textarea
              rows={4}
              placeholder="အဆင့်လိုက် ရေးပါ"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              required
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 bg-[#5B3EB5] hover:bg-[#4c3299] text-white font-bold text-sm rounded-xl flex items-center gap-2 transition-colors"
          >
            <Save className="w-4 h-4" /> {editingId ? 'ပြင်ဆင်သိမ်းမည်' : 'သိမ်းမည်'}
          </button>
        </form>
      </div>

      {/* 3 Grouped Display Cards */}
      <div className="grid grid-cols-1 gap-5">
        {CATEGORIES.map(cat => {
          const items = sops
            .filter(s => (s.category || 'SOP') === cat)
            .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));

          return (
            <div key={cat} className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
              <div className="flex items-center justify-between mb-4">
                <h4 className="text-base font-bold text-slate-800">{cat}</h4>
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-indigo-50 text-[#5B3EB5]">
                  {items.length} ခု
                </span>
              </div>
              {items.length === 0 ? (
                <p className="text-sm text-slate-400 text-center py-4">မှတ်တမ်း မရှိသေးပါ။</p>
              ) : (
                <div className="space-y-3">
                  {items.map(item => (
                    <div key={item.id} className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="font-bold text-sm text-slate-800 flex items-center gap-2">
                            <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-slate-200 text-slate-600">
                              #{item.sortOrder ?? 0}
                            </span>
                            {item.title}
                          </div>
                          <p className="text-sm text-slate-600 mt-2 whitespace-pre-line leading-relaxed">
                            {item.content}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            onClick={() => handleEdit(item)}
                            className="p-1.5 text-blue-500 hover:bg-blue-50 rounded-lg"
                            title="ပြင်မည်"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(item.id)}
                            className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg"
                            title="ဖျက်မည်"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
