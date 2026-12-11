import React, { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Wallet, CheckCircle2, Printer, X } from 'lucide-react';
import { doc, setDoc } from 'firebase/firestore';
import { getSavedPrintSize, savePrintSize, printHtmlDocument, escapeHtml } from '../PrintPortal';

const shiftMonth = (monthStr, delta) => {
  const [y, m] = monthStr.split('-').map(Number);
  const dt = new Date(y, m - 1 + delta, 1);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
};

const countApprovedLeaveDaysInMonth = (leaveRequests, empId, monthStr) => {
  const [y, m] = monthStr.split('-').map(Number);
  const daysInMonth = new Date(y, m, 0).getDate();
  const approved = (leaveRequests || []).filter(l => l.employeeId === empId && l.status === 'approved');
  if (approved.length === 0) return 0;
  let count = 0;
  for (let d = 1; d <= daysInMonth; d++) {
    const iso = `${monthStr}-${String(d).padStart(2, '0')}`;
    if (approved.some(l => iso >= l.startDate && iso <= l.endDate)) {
      count += 1;
    }
  }
  return count;
};

export default function HRPayroll({
  db,
  appId,
  employees,
  records,
  leaveRequests = [],
  holidays = [],
  salaryAdvances,
  payrollSettlements,
  deductionRates = { absentDeduction: 0, leaveDeduction: 0, lateDeduction: 0 },
  showNotification
}) {
  const [monthStr, setMonthStr] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });

  // Local edits per employee for bonus, deduction, note before settling
  const [drafts, setDrafts] = useState({});
  const [payslipEmp, setPayslipEmp] = useState(null);
  const [printSize, setPrintSize] = useState(getSavedPrintSize);

  const handlePrintSizeChange = (size) => {
    setPrintSize(size);
    savePrintSize(size);
  };

  const handlePrintPayslip = (row) => {
    if (!row) return;
    const printedAt = new Date().toLocaleString('en-GB', {
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit', hour12: true
    });

    const empName = escapeHtml(row.emp.name);
    const empPos = escapeHtml(row.emp.position || 'ဝန်ထမ်း');
    const noteHtml = row.note ? `<div class="note">မှတ်ချက်: ${escapeHtml(row.note)}</div>` : '';

    if (printSize === '80mm') {
      const items = [
        `<div class="row"><span class="row-label">အခြေခံလစာ</span><span class="row-val bold">${row.baseSalary.toLocaleString()}</span></div>`,
        row.liveInBenefit > 0 ? `<div class="row"><span class="row-label">နေစား / ခံစားခွင့်</span><span class="row-val">+${row.liveInBenefit.toLocaleString()}</span></div>` : '',
        row.bonus > 0 ? `<div class="row"><span class="row-label">ဘောနပ်စ် / ကော်မရှင်</span><span class="row-val">+${row.bonus.toLocaleString()}</span></div>` : '',
        row.autoAbsentDed > 0 ? `<div class="row"><span class="row-label">ပျက်ရက်နုတ် (${row.absentCount}ရက်)</span><span class="row-val">-${row.autoAbsentDed.toLocaleString()}</span></div>` : '',
        row.autoLeaveDed > 0 ? `<div class="row"><span class="row-label">ခွင့်နုတ် (${row.leaveDays}ရက်)</span><span class="row-val">-${row.autoLeaveDed.toLocaleString()}</span></div>` : '',
        row.autoLateDed > 0 ? `<div class="row"><span class="row-label">နောက်ကျနုတ် (${row.lateMins}m)</span><span class="row-val">-${row.autoLateDed.toLocaleString()}</span></div>` : '',
        row.deduction > 0 ? `<div class="row"><span class="row-label">အခြားနုတ်ကြေး</span><span class="row-val">-${row.deduction.toLocaleString()}</span></div>` : '',
        row.advanceTotal > 0 ? `<div class="row"><span class="row-label">လစာကြိုတင်</span><span class="row-val">-${row.advanceTotal.toLocaleString()}</span></div>` : ''
      ].filter(Boolean).join('');

      const bodyHtml = `
        <div class="center">
          <div class="title">SMART ATTENDANCE · PAYSLIP</div>
          <div class="subtitle">လစာကာလ: ${escapeHtml(monthStr)} | ${escapeHtml(printedAt)}</div>
        </div>
        <div class="divider"></div>
        <div class="row">
          <span class="row-label bold">${empName}</span>
          <span class="row-val">${empPos}</span>
        </div>
        <div class="stats-bar">
          <span>တက်:${row.presentCount}</span>
          <span>ပျက်:${row.absentCount}</span>
          <span>ခွင့်:${row.leaveDays}</span>
          <span>နောက်ကျ:${row.lateMins}m</span>
        </div>
        <div>${items}</div>
        <div class="divider-thick"></div>
        <div class="net-row">
          <span>စုစုပေါင်း ရရှိငွေ</span>
          <span>${row.netPay.toLocaleString()} ကျပ်</span>
        </div>
        ${noteHtml}
        <div class="sign-row">
          <span>ပေးသူ: _________</span>
          <span>လက်ခံသူ: _________</span>
        </div>
      `;
      printHtmlDocument({ title: `Payslip - ${row.emp.name}`, paperSize: '80mm', bodyHtml });
      return;
    }

    const bodyHtml = `
      <div class="a4-card">
        <div class="a4-header">
          <div class="a4-brand">SMART ATTENDANCE · PAYSLIP</div>
          <div class="a4-sub">လစာကာလ — ${escapeHtml(monthStr)} | Printed: ${escapeHtml(printedAt)}</div>
        </div>
        <div class="row"><span>ဝန်ထမ်းအမည်</span><span style="font-weight:700">${empName}</span></div>
        <div class="row"><span>ရာထူး</span><span>${empPos}</span></div>
        <div class="stats-bar">
          <span>တက်ရက်: ${row.presentCount}</span>
          <span>ပျက်ရက်: ${row.absentCount}</span>
          <span>ခွင့်: ${row.leaveDays}</span>
          <span>နောက်ကျ: ${row.lateMins} မိနစ်</span>
        </div>
        <div class="row"><span>အခြေခံလစာ</span><span style="font-weight:600">${row.baseSalary.toLocaleString()} ကျပ်</span></div>
        <div class="row"><span>နေစား / ခံစားခွင့်</span><span>+ ${row.liveInBenefit.toLocaleString()} ကျပ်</span></div>
        <div class="row"><span>ဘောနပ်စ် / ကော်မရှင်</span><span class="text-green">+ ${row.bonus.toLocaleString()} ကျပ်</span></div>
        ${row.autoAbsentDed > 0 ? `<div class="row"><span>ပျက်ရက် နုတ်ကြေး (${row.absentCount} ရက်)</span><span class="text-red">− ${row.autoAbsentDed.toLocaleString()} ကျပ်</span></div>` : ''}
        ${row.autoLeaveDed > 0 ? `<div class="row"><span>ခွင့် နုတ်ကြေး (${row.leaveDays} ရက်)</span><span class="text-amber">− ${row.autoLeaveDed.toLocaleString()} ကျပ်</span></div>` : ''}
        ${row.autoLateDed > 0 ? `<div class="row"><span>နောက်ကျ နုတ်ကြေး (${row.lateMins} မိနစ်)</span><span class="text-orange">− ${row.autoLateDed.toLocaleString()} ကျပ်</span></div>` : ''}
        <div class="row"><span>အခြား နုတ်ကြေး</span><span class="text-amber">− ${row.deduction.toLocaleString()} ကျပ်</span></div>
        <div class="row"><span>လစာကြိုတင်</span><span class="text-rose">− ${row.advanceTotal.toLocaleString()} ကျပ်</span></div>
        <div class="net-row">
          <span>စုစုပေါင်း ရရှိငွေ</span>
          <span>${row.netPay.toLocaleString()} ကျပ်</span>
        </div>
        ${row.note ? `<div style="margin-top:10px;font-size:12px;color:#475569;">မှတ်ချက်: ${escapeHtml(row.note)}</div>` : ''}
        <div class="sign-row">
          <div>လစာပေးသူ: _____________________</div>
          <div>လက်ခံသူ: _____________________</div>
        </div>
      </div>
    `;
    printHtmlDocument({ title: `Payslip - ${row.emp.name}`, paperSize: 'a4', bodyHtml });
  };

  const renderPayslipContent = (row, size) => {
    const printedAt = new Date().toLocaleString('en-GB', {
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit', hour12: true
    });

    if (size === '80mm') {
      return (
        <div className="w-full max-w-[76mm] print:max-w-full mx-auto bg-white text-black font-sans text-[10px] leading-tight p-1 print:p-0">
          <div className="text-center border-b border-dashed border-black pb-1 mb-1">
            <div className="font-extrabold text-[12px] tracking-wide">SMART ATTENDANCE · PAYSLIP</div>
            <div className="text-[9px]">လစာကာလ: {monthStr} | {printedAt}</div>
          </div>

          <div className="flex justify-between items-baseline mb-1">
            <span className="font-bold text-[11px]">{row.emp.name}</span>
            <span className="text-[9px]">{row.emp.position || 'ဝန်ထမ်း'}</span>
          </div>

          <div className="border-y border-dashed border-black py-0.5 mb-1 text-[9px] flex justify-between">
            <span>တက်:{row.presentCount}</span>
            <span>ပျက်:{row.absentCount}</span>
            <span>ခွင့်:{row.leaveDays}</span>
            <span>နောက်ကျ:{row.lateMins}m</span>
          </div>

          <div className="space-y-0.5 mb-1">
            <div className="flex justify-between">
              <span>အခြေခံလစာ</span>
              <span className="font-semibold">{row.baseSalary.toLocaleString()}</span>
            </div>
            {row.liveInBenefit > 0 && (
              <div className="flex justify-between">
                <span>နေစား / ခံစားခွင့်</span>
                <span>+{row.liveInBenefit.toLocaleString()}</span>
              </div>
            )}
            {row.bonus > 0 && (
              <div className="flex justify-between">
                <span>ဘောနပ်စ် / ကော်မရှင်</span>
                <span>+{row.bonus.toLocaleString()}</span>
              </div>
            )}
            {row.autoAbsentDed > 0 && (
              <div className="flex justify-between">
                <span>ပျက်ရက်နုတ် ({row.absentCount}ရက်)</span>
                <span>-{row.autoAbsentDed.toLocaleString()}</span>
              </div>
            )}
            {row.autoLeaveDed > 0 && (
              <div className="flex justify-between">
                <span>ခွင့်နုတ် ({row.leaveDays}ရက်)</span>
                <span>-{row.autoLeaveDed.toLocaleString()}</span>
              </div>
            )}
            {row.autoLateDed > 0 && (
              <div className="flex justify-between">
                <span>နောက်ကျနုတ် ({row.lateMins}m)</span>
                <span>-{row.autoLateDed.toLocaleString()}</span>
              </div>
            )}
            {row.deduction > 0 && (
              <div className="flex justify-between">
                <span>အခြားနုတ်ကြေး</span>
                <span>-{row.deduction.toLocaleString()}</span>
              </div>
            )}
            {row.advanceTotal > 0 && (
              <div className="flex justify-between">
                <span>လစာကြိုတင်</span>
                <span>-{row.advanceTotal.toLocaleString()}</span>
              </div>
            )}
          </div>

          <div className="border-t-2 border-dashed border-black pt-1 flex justify-between items-center font-extrabold text-[12px]">
            <span>စုစုပေါင်း ရရှိငွေ</span>
            <span>{row.netPay.toLocaleString()} ကျပ်</span>
          </div>

          {row.note && (
            <div className="mt-1 pt-0.5 border-t border-dashed border-black text-[9px] truncate">
              မှတ်ချက်: {row.note}
            </div>
          )}

          <div className="mt-2 pt-1 border-t border-dashed border-black flex justify-between text-[9px]">
            <span>ပေးသူ: _________</span>
            <span>လက်ခံသူ: _________</span>
          </div>
        </div>
      );
    }

    return (
      <div className="p-5 border border-slate-200 rounded-2xl space-y-3 text-sm bg-white">
        <div className="text-center border-b border-slate-200 pb-3">
          <div className="font-extrabold text-base text-[#5B3EB5]">SMART ATTENDANCE · PAYSLIP</div>
          <div className="text-xs text-slate-500 mt-0.5">လစာကာလ — {monthStr}</div>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-500">ဝန်ထမ်းအမည်</span>
          <span className="font-bold text-slate-800">{row.emp.name}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-500">ရာထူး</span>
          <span className="font-semibold text-slate-700">{row.emp.position || 'ဝန်ထမ်း'}</span>
        </div>
        <div className="flex justify-between text-xs text-slate-500 border-b border-slate-100 pb-2">
          <span>တက်ရက်: {row.presentCount}</span>
          <span>ပျက်ရက်: {row.absentCount}</span>
          <span>ခွင့်: {row.leaveDays}</span>
          <span>နောက်ကျ: {row.lateMins} မိနစ်</span>
        </div>
        <div className="space-y-1.5">
          <div className="flex justify-between">
            <span className="text-slate-600">အခြေခံလစာ</span>
            <span className="font-semibold">{row.baseSalary.toLocaleString()} ကျပ်</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-600">နေစား / ခံစားခွင့်</span>
            <span className="font-semibold">+ {row.liveInBenefit.toLocaleString()} ကျပ်</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-600">ဘောနပ်စ် / ကော်မရှင်</span>
            <span className="font-semibold text-emerald-600">+ {row.bonus.toLocaleString()} ကျပ်</span>
          </div>
          {row.autoAbsentDed > 0 && (
            <div className="flex justify-between">
              <span className="text-slate-600">ပျက်ရက် နုတ်ကြေး ({row.absentCount} ရက်)</span>
              <span className="font-semibold text-red-600">− {row.autoAbsentDed.toLocaleString()} ကျပ်</span>
            </div>
          )}
          {row.autoLeaveDed > 0 && (
            <div className="flex justify-between">
              <span className="text-slate-600">ခွင့် နုတ်ကြေး ({row.leaveDays} ရက်)</span>
              <span className="font-semibold text-amber-600">− {row.autoLeaveDed.toLocaleString()} ကျပ်</span>
            </div>
          )}
          {row.autoLateDed > 0 && (
            <div className="flex justify-between">
              <span className="text-slate-600">နောက်ကျ နုတ်ကြေး ({row.lateMins} မိနစ်)</span>
              <span className="font-semibold text-orange-600">− {row.autoLateDed.toLocaleString()} ကျပ်</span>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-slate-600">အခြား နုတ်ကြေး</span>
            <span className="font-semibold text-amber-600">− {row.deduction.toLocaleString()} ကျပ်</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-600">လစာကြိုတင်</span>
            <span className="font-semibold text-rose-600">− {row.advanceTotal.toLocaleString()} ကျပ်</span>
          </div>
        </div>
        <div className="flex justify-between pt-3 border-t border-slate-200 text-base font-extrabold text-[#5B3EB5]">
          <span>စုစုပေါင်း ရရှိငွေ</span>
          <span>{row.netPay.toLocaleString()} ကျပ်</span>
        </div>
        {row.note && (
          <div className="text-xs text-slate-500 pt-1">မှတ်ချက်: {row.note}</div>
        )}
        <div className="hidden print:flex justify-between pt-8 text-xs text-slate-600">
          <div>လစာပေးသူ: _____________________</div>
          <div>လက်ခံသူ: _____________________</div>
        </div>
      </div>
    );
  };

  const activeEmployees = useMemo(
    () => employees.filter(e => e.isActive !== false),
    [employees]
  );

  const [yStr, mStr] = monthStr.split('-');
  const monthSuffix = `/${mStr}/${yStr}`;

  // Build payroll rows for every active employee (matching Reports getStats('month') exactly)
  const payrollRows = useMemo(() => {
    const now = new Date();
    const todayDateNum = now.getDate();
    const isPastNoon = now.getHours() >= 12;
    const currentMonthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const isCurrentMonthView = monthStr === currentMonthStr;

    const yearNum = parseInt(yStr, 10);
    const monthNum = parseInt(mStr, 10) - 1;
    const lastDayOfMonth = new Date(yearNum, monthNum + 1, 0).getDate();

    let limitDay = lastDayOfMonth;
    if (isCurrentMonthView) {
      limitDay = todayDateNum;
    } else if (yearNum > now.getFullYear() || (yearNum === now.getFullYear() && monthNum > now.getMonth())) {
      limitDay = 0;
    }

    const isSameDate = (dbDateStr, dNum, mNum, yNum) => {
      if (!dbDateStr) return false;
      const parts = dbDateStr.split('/');
      if (parts.length !== 3) return false;
      return parseInt(parts[0], 10) === dNum &&
             parseInt(parts[1], 10) === parseInt(mNum, 10) &&
             parseInt(parts[2], 10) === parseInt(yNum, 10);
    };

    const activeDaysCache = {};
    const isOfficeActiveDay = (dNum) => {
      if (activeDaysCache[dNum] !== undefined) return activeDaysCache[dNum];
      const active = records.some(r => isSameDate(r.date, dNum, mStr, yStr) && !r.isAutoGenerated && !r.isAbsent);
      activeDaysCache[dNum] = active;
      return active;
    };

    return activeEmployees.map(emp => {
      const settlementId = `${monthStr}_${emp.id}`;
      const saved = payrollSettlements.find(s => s.id === settlementId);
      const draft = drafts[settlementId] || {};

      const empRecords = records.filter(r => r.employeeId === emp.id);

      // Total late minutes (excluding off-days)
      const systemTotalLate = empRecords.reduce((sum, r) => {
        if (!r.date) return sum;
        const dNum = parseInt(r.date.split('/')[0], 10);
        if (!isSameDate(r.date, dNum, mStr, yStr)) return sum;
        return emp.offDays?.includes(dNum) ? sum : sum + (r.lateMinutes || 0);
      }, 0);

      // Day-by-day present & absent calculation matching Reports
      let systemAbsences = 0;
      let presentCount = 0;
      for (let d = 1; d <= limitDay; d++) {
        const dayRecords = empRecords.filter(r => isSameDate(r.date, d, mStr, yStr));
        if (dayRecords.some(r => !r.isAbsent)) {
          presentCount += 1;
        }

        if (emp.offDays?.includes(d)) continue;
        const isoDate = `${yStr}-${mStr}-${String(d).padStart(2, '0')}`;
        if (holidays.some(h => h.date === isoDate)) continue;
        if (leaveRequests.some(l => l.employeeId === emp.id && l.status === 'approved' && isoDate >= l.startDate && isoDate <= l.endDate)) continue;

        const officeActive = isOfficeActiveDay(d);
        if (dayRecords.length > 0) {
          if (dayRecords.some(r => r.isAbsent)) {
            systemAbsences += 1;
          }
        } else if (isCurrentMonthView && d === limitDay) {
          if (isPastNoon && officeActive) {
            systemAbsences += 1;
          }
        } else if (officeActive) {
          let skipBecauseNotHired = false;
          if (emp.createdAt) {
            const empCreatedAtStartOfDay = new Date(emp.createdAt);
            if (!isNaN(empCreatedAtStartOfDay.getTime())) {
              empCreatedAtStartOfDay.setHours(0, 0, 0, 0);
              const checkDate = new Date(yearNum, monthNum, d);
              if (checkDate < empCreatedAtStartOfDay) {
                skipBecauseNotHired = true;
              }
            }
          }
          if (!skipBecauseNotHired) {
            systemAbsences += 1;
          }
        }
      }

      // Apply manual adjustments from Reports (if any)
      const adjKey = `${mStr}-${yStr}`;
      const absencesDelta = emp.manualAdjustments?.[adjKey]?.absencesDelta || 0;
      const lateDelta = emp.manualAdjustments?.[adjKey]?.lateDelta || 0;

      const absentCount = Math.max(0, systemAbsences + absencesDelta);
      const lateMins = Math.max(0, systemTotalLate + lateDelta);
      const leaveDays = countApprovedLeaveDaysInMonth(leaveRequests, emp.id, monthStr);

      // Automatic deductions (Employee-specific rate first, fallback to global Settings default)
      const absentRate = Number(emp.absentDeduction ?? deductionRates?.absentDeduction ?? 0);
      const leaveRate = Number(emp.leaveDeduction ?? deductionRates?.leaveDeduction ?? 0);
      const lateRate = Number(emp.lateDeduction ?? deductionRates?.lateDeduction ?? 0);

      const autoAbsentDed = saved?.isSettled ? Number(saved?.autoAbsentDed ?? 0) : absentCount * absentRate;
      const autoLeaveDed = saved?.isSettled ? Number(saved?.autoLeaveDed ?? 0) : leaveDays * leaveRate;
      const autoLateDed = saved?.isSettled ? Number(saved?.autoLateDed ?? 0) : lateMins * lateRate;
      const autoDeductionTotal = autoAbsentDed + autoLeaveDed + autoLateDed;

      // Salary advances for this month
      const empAdvances = salaryAdvances.filter(
        a => a.employeeId === emp.id && (a.month || a.date?.slice(0, 7)) === monthStr
      );
      const advanceTotal = empAdvances.reduce((sum, a) => sum + (Number(a.amount) || 0), 0);

      const baseSalary = Number(saved?.baseSalary ?? emp.baseSalary ?? 0);
      const liveInBenefit = Number(saved?.liveInBenefit ?? emp.liveInBenefit ?? 0);
      const bonus = draft.bonus !== undefined ? Number(draft.bonus || 0) : Number(saved?.bonus ?? 0);
      const deduction = draft.deduction !== undefined ? Number(draft.deduction || 0) : Number(saved?.deduction ?? 0);
      const note = draft.note !== undefined ? draft.note : (saved?.note || '');
      const isSettled = Boolean(saved?.isSettled);

      const totalAllowance = liveInBenefit + bonus - deduction - autoDeductionTotal;
      const netPay = Math.max(0, baseSalary + totalAllowance - advanceTotal);

      return {
        emp,
        settlementId,
        baseSalary,
        liveInBenefit,
        bonus,
        deduction,
        autoAbsentDed,
        autoLeaveDed,
        autoLateDed,
        autoDeductionTotal,
        advanceTotal,
        totalAllowance,
        netPay,
        note,
        isSettled,
        settledAt: saved?.settledAt || null,
        presentCount,
        absentCount,
        leaveDays,
        lateMins
      };
    });
  }, [activeEmployees, records, leaveRequests, holidays, salaryAdvances, payrollSettlements, deductionRates, drafts, monthStr, yStr, mStr]);

  // 5 Summary KPI totals
  const totals = useMemo(() => {
    return payrollRows.reduce(
      (acc, r) => {
        acc.base += r.baseSalary;
        acc.allowance += r.totalAllowance;
        acc.advance += r.advanceTotal;
        acc.net += r.netPay;
        if (r.isSettled) acc.settledCount += 1;
        return acc;
      },
      { base: 0, allowance: 0, advance: 0, net: 0, settledCount: 0 }
    );
  }, [payrollRows]);

  const updateDraft = (settlementId, field, value) => {
    setDrafts(prev => ({
      ...prev,
      [settlementId]: {
        ...(prev[settlementId] || {}),
        [field]: value
      }
    }));
  };

  const handleSettle = async (row, nextSettled = true) => {
    try {
      await setDoc(
        doc(db, 'artifacts', appId, 'users', 'shared_company', 'payroll_settlements', row.settlementId),
        {
          month: monthStr,
          employeeId: row.emp.id,
          employeeName: row.emp.name,
          baseSalary: row.baseSalary,
          liveInBenefit: row.liveInBenefit,
          bonus: row.bonus,
          deduction: row.deduction,
          autoAbsentDed: row.autoAbsentDed,
          autoLeaveDed: row.autoLeaveDed,
          autoLateDed: row.autoLateDed,
          autoDeductionTotal: row.autoDeductionTotal,
          advanceTotal: row.advanceTotal,
          netPay: row.netPay,
          note: row.note,
          isSettled: nextSettled,
          settledAt: nextSettled ? Date.now() : null
        },
        { merge: true }
      );
      showNotification(
        nextSettled
          ? `${row.emp.name} အတွက် ${monthStr} လစာ ရှင်းပြီးကြောင်း မှတ်တမ်းတင်ပြီးပါပြီ။`
          : `${row.emp.name} လစာ မှတ်တမ်းကို ပြန်ဖွင့်ပြီးပါပြီ။`
      );
    } catch (err) {
      showNotification('လစာ မှတ်တမ်းတင်မရပါ။', 'error');
    }
  };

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

      {/* 5 Summary KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4">
          <div className="text-xs font-semibold text-slate-500">ဝန်ထမ်း</div>
          <div className="text-xl font-extrabold text-slate-800 mt-1">{payrollRows.length} ဦး</div>
          <div className="text-[11px] text-emerald-600 font-semibold">ရှင်းပြီး {totals.settledCount} ဦး</div>
        </div>
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4">
          <div className="text-xs font-semibold text-slate-500">အခြေခံလစာ စုစုပေါင်း</div>
          <div className="text-xl font-extrabold text-slate-800 mt-1">{totals.base.toLocaleString()}</div>
          <div className="text-[11px] text-slate-400">ကျပ် ({monthStr})</div>
        </div>
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4">
          <div className="text-xs font-semibold text-slate-500">ခံစားခွင့် စုစုပေါင်း</div>
          <div className="text-xl font-extrabold text-indigo-600 mt-1">{totals.allowance.toLocaleString()}</div>
          <div className="text-[11px] text-slate-400">နေစား + ဘောနပ်စ် − နုတ်ကြေး</div>
        </div>
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4">
          <div className="text-xs font-semibold text-slate-500">လစာကြိုတင်</div>
          <div className="text-xl font-extrabold text-rose-600 mt-1">− {totals.advance.toLocaleString()}</div>
          <div className="text-[11px] text-slate-400">နုတ်ပြီး</div>
        </div>
        <div className="bg-[#5B3EB5] rounded-2xl shadow-md p-4 text-white col-span-2 md:col-span-1">
          <div className="text-xs font-semibold text-white/80">ပေးရမည့် စုစုပေါင်း</div>
          <div className="text-xl font-extrabold mt-1">{totals.net.toLocaleString()}</div>
          <div className="text-[11px] text-white/75">ကျပ်</div>
        </div>
      </div>

      {/* Per-Staff Payroll Cards */}
      {payrollRows.length === 0 ? (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-8 text-center text-slate-400 text-sm">
          ဝန်ထမ်း မရှိသေးပါ။
        </div>
      ) : (
        <div className="space-y-4">
          {payrollRows.map(row => (
            <div
              key={row.emp.id}
              className={`bg-white rounded-2xl shadow-sm border p-5 transition-all ${
                row.isSettled ? 'border-emerald-200 bg-emerald-50/20' : 'border-slate-100'
              }`}
            >
              {/* Card Header */}
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-base font-bold text-slate-800">{row.emp.name}</h4>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-semibold">
                      {row.emp.position || 'ဝန်ထမ်း'}
                    </span>
                    {row.isSettled && (
                      <span className="inline-flex items-center gap-1 text-xs px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5" /> ရှင်းပြီး
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    တက်ရက် {row.presentCount} ရက် · ပျက်ရက် {row.absentCount} ရက် · ခွင့် {row.leaveDays} ရက် · နောက်ကျ {row.lateMins} မိနစ်
                  </div>
                  {row.autoDeductionTotal > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                      {row.autoAbsentDed > 0 && (
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-red-50 text-red-600">
                          ပျက်ရက်နုတ် −{row.autoAbsentDed.toLocaleString()}
                        </span>
                      )}
                      {row.autoLeaveDed > 0 && (
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700">
                          ခွင့်နုတ် −{row.autoLeaveDed.toLocaleString()}
                        </span>
                      )}
                      {row.autoLateDed > 0 && (
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-orange-50 text-orange-700">
                          နောက်ကျနုတ် −{row.autoLateDed.toLocaleString()}
                        </span>
                      )}
                    </div>
                  )}
                </div>
                <div className="text-right">
                  <div className="text-xs text-slate-400 font-semibold">ပေးရမည့် စုစုပေါင်း</div>
                  <div className="text-xl font-extrabold text-[#5B3EB5]">{row.netPay.toLocaleString()} ကျပ်</div>
                </div>
              </div>

              {/* Line Items Breakdown */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 py-4 text-sm">
                <div className="p-2.5 rounded-xl bg-slate-50">
                  <div className="text-[11px] text-slate-500 font-semibold">အခြေခံလစာ</div>
                  <div className="font-bold text-slate-800 mt-0.5">{row.baseSalary.toLocaleString()} ကျပ်</div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50">
                  <div className="text-[11px] text-slate-500 font-semibold">နေစား / ခံစားခွင့်</div>
                  <div className="font-bold text-slate-800 mt-0.5">+ {row.liveInBenefit.toLocaleString()} ကျပ်</div>
                </div>
                <div className="p-2.5 rounded-xl bg-emerald-50/60">
                  <label className="block text-[11px] text-emerald-700 font-semibold mb-0.5">ဘောနပ်စ် / ကော်မရှင် (+)</label>
                  <input
                    type="number"
                    min="0"
                    disabled={row.isSettled}
                    value={row.bonus}
                    onChange={(e) => updateDraft(row.settlementId, 'bonus', e.target.value)}
                    className="w-full px-2 py-1 text-xs font-bold bg-white border border-emerald-200 rounded-lg disabled:bg-slate-100"
                  />
                </div>
                <div className="p-2.5 rounded-xl bg-amber-50/60">
                  <label className="block text-[11px] text-amber-800 font-semibold mb-0.5">နုတ်ကြေး / ဒဏ်ကြေး (−)</label>
                  <input
                    type="number"
                    min="0"
                    disabled={row.isSettled}
                    value={row.deduction}
                    onChange={(e) => updateDraft(row.settlementId, 'deduction', e.target.value)}
                    className="w-full px-2 py-1 text-xs font-bold bg-white border border-amber-200 rounded-lg disabled:bg-slate-100"
                  />
                </div>
                <div className="p-2.5 rounded-xl bg-rose-50/70">
                  <div className="text-[11px] text-rose-700 font-semibold">လစာကြိုတင် (−)</div>
                  <div className="font-bold text-rose-600 mt-0.5">− {row.advanceTotal.toLocaleString()} ကျပ်</div>
                </div>
              </div>

              {/* Settlement Footer */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-2">
                <input
                  type="text"
                  placeholder="မှတ်ချက် (မဖြစ်မနေ မဟုတ်)"
                  disabled={row.isSettled}
                  value={row.note}
                  onChange={(e) => updateDraft(row.settlementId, 'note', e.target.value)}
                  className="flex-1 px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#5B3EB5] disabled:opacity-70"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPayslipEmp(row)}
                    className="px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 flex items-center gap-1"
                  >
                    <Printer className="w-3.5 h-3.5" /> Payslip
                  </button>
                  {row.isSettled ? (
                    <button
                      type="button"
                      onClick={() => handleSettle(row, false)}
                      className="px-4 py-2 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-800 text-xs font-bold"
                    >
                      မရှင်းရသေး ပြန်ပြောင်း
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleSettle(row, true)}
                      className="px-4 py-2 rounded-xl bg-[#5B3EB5] hover:bg-[#4c3299] text-white text-xs font-bold flex items-center gap-1.5"
                    >
                      <Wallet className="w-3.5 h-3.5" /> လစာ ရှင်းပြီး
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Printable Payslip Modal */}
      {payslipEmp && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4 no-print">
          <div className="bg-white rounded-3xl w-full max-w-md p-6 shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-bold text-slate-800">လစာဖြတ်ပိုင်း (Payslip)</h3>
              <button onClick={() => setPayslipEmp(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Paper Size Selector */}
            <div className="flex items-center justify-between gap-2 bg-slate-100 p-1.5 rounded-xl mb-4">
              <button
                type="button"
                onClick={() => handlePrintSizeChange('a4')}
                className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  printSize === 'a4'
                    ? 'bg-white text-[#5B3EB5] shadow-sm'
                    : 'text-slate-600 hover:text-slate-800'
                }`}
              >
                A4 / ရိုးရိုး Printer
              </button>
              <button
                type="button"
                onClick={() => handlePrintSizeChange('80mm')}
                className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  printSize === '80mm'
                    ? 'bg-white text-[#5B3EB5] shadow-sm'
                    : 'text-slate-600 hover:text-slate-800'
                }`}
              >
                80×80mm POS Printer
              </button>
            </div>

            {/* Live Preview */}
            <div className={printSize === '80mm' ? 'bg-slate-50 p-3 rounded-2xl border border-slate-200 flex justify-center' : ''}>
              {renderPayslipContent(payslipEmp, printSize)}
            </div>

            <div className="flex gap-2 mt-4">
              <button
                onClick={() => setPayslipEmp(null)}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 text-slate-700 font-bold text-sm"
              >
                ပိတ်မည်
              </button>
              <button
                onClick={() => handlePrintPayslip(payslipEmp)}
                className="flex-1 py-2.5 rounded-xl bg-[#5B3EB5] hover:bg-[#4c3299] text-white font-bold text-sm flex items-center justify-center gap-1.5"
              >
                <Printer className="w-4 h-4" /> Print ({printSize === '80mm' ? '80×80mm' : 'A4'})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
