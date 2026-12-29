import React, { useMemo, useState } from 'react';
import { Monitor, Search, Smartphone, X } from 'lucide-react';
import type { Prescription } from '../types/pharmacy';
import {
  CATEGORY_LABELS,
  PAYMENT_METHOD_LABELS,
  PRESCRIPTION_TYPE_OPTIONS,
} from '../types/pharmacy';
import { formatCurrency, formatNumber } from '../utils/format';

interface Props {
  prescriptions: Prescription[];
  loading: boolean;
}

export const PrescriptionsListScreen: React.FC<Props> = ({
  prescriptions,
  loading,
}) => {
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('all');
  const [selectedRx, setSelectedRx] = useState<Prescription | null>(null);

  const uniqueDates = useMemo(() => {
    const set = new Set<string>();
    prescriptions.forEach((p) => set.add(p.dateJalali));
    return Array.from(set);
  }, [prescriptions]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return prescriptions.filter((rx) => {
      if (typeFilter !== 'all' && rx.type !== typeFilter) return false;
      if (dateFilter !== 'all' && rx.dateJalali !== dateFilter) return false;
      if (!q) return true;
      return (
        rx.number.toLowerCase().includes(q) ||
        rx.patientName.toLowerCase().includes(q) ||
        rx.items.some((i) => i.nameFa.toLowerCase().includes(q))
      );
    });
  }, [prescriptions, query, typeFilter, dateFilter]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-slate-900">لیست نسخه‌ها</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          نمایش یکپارچه نسخه‌های ثبت‌شده از موبایل و نرم‌افزار ویندوزی داروخانه
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <div className="relative flex items-center">
          <Search className="w-4 h-4 text-slate-400 absolute right-3 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="جست‌وجو شماره نسخه یا نام بیمار..."
            className="w-full h-11 rounded-xl border border-slate-200 bg-slate-50 pr-9 pl-3 text-sm focus:outline-none focus:border-teal-500 focus:bg-white"
          />
        </div>

        <select
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="h-11 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-800 focus:outline-none focus:border-teal-500 focus:bg-white"
        >
          <option value="all">همه تاریخ‌ها</option>
          {uniqueDates.map((d) => (
            <option key={d} value={d}>
              تاریخ {d}
            </option>
          ))}
        </select>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="h-11 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-800 focus:outline-none focus:border-teal-500 focus:bg-white"
        >
          <option value="all">همه انواع نسخه</option>
          {PRESCRIPTION_TYPE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {/* List */}
      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
        {loading && prescriptions.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">در حال بارگذاری نسخه‌ها...</div>
        ) : filtered.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">
            نسخه‌ای با فیلتر انتخاب‌شده یافت نشد.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filtered.map((rx) => (
              <button
                key={rx.id}
                type="button"
                onClick={() => setSelectedRx(rx)}
                className="w-full text-right px-4 py-3.5 hover:bg-teal-50/40 active:bg-teal-50/70 transition flex items-center justify-between gap-3 cursor-pointer"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-900 truncate">
                      {rx.patientName}
                    </span>
                    <span className="text-[11px] text-slate-500 flex items-center gap-1 shrink-0">
                      {rx.source === 'windows' ? (
                        <>
                          <Monitor className="w-3.5 h-3.5 text-slate-400" />
                          <span>ویندوز</span>
                        </>
                      ) : (
                        <>
                          <Smartphone className="w-3.5 h-3.5 text-teal-600" />
                          <span>موبایل</span>
                        </>
                      )}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1 flex flex-wrap items-center gap-x-2 tabular-nums">
                    <span dir="ltr">{rx.number}</span>
                    <span aria-hidden="true">·</span>
                    <span>{rx.dateJalali}</span>
                    <span aria-hidden="true">·</span>
                    <span>{rx.timeLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatNumber(rx.items.length)} قلم</span>
                  </p>
                </div>

                <div className="text-left shrink-0">
                  <p className="text-sm font-bold text-slate-900 tabular-nums">
                    {formatCurrency(rx.grandTotal)}
                  </p>
                  <p className="text-[11px] text-teal-700 mt-0.5 tabular-nums">
                    {rx.paymentStatus === 'Paid' ? 'پرداخت‌شده' : 'در انتظار'} ·{' '}
                    {PAYMENT_METHOD_LABELS[rx.paymentMethod]}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Detail Modal */}
      {selectedRx && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4 animate-fade-fast"
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedRx(null)}
        >
          <div
            className="w-full sm:max-w-lg max-h-[88dvh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-white shadow-2xl overflow-hidden animate-sheet-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between shrink-0">
              <div className="min-w-0">
                <h3 className="text-base font-bold text-slate-900 truncate">
                  جزئیات نسخه <span dir="ltr" className="tabular-nums">{selectedRx.number}</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  {selectedRx.patientName} · {selectedRx.dateJalali} ساعت {selectedRx.timeLabel}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRx(null)}
                className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-slate-500">ثبت‌کننده</p>
                  <p className="font-semibold text-slate-900 mt-1">{selectedRx.createdBy}</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-slate-500">مبدأ ثبت</p>
                  <p className="font-semibold text-slate-900 mt-1">
                    {selectedRx.source === 'windows' ? 'نرم‌افزار ویندوزی' : 'وب‌اپ موبایل انباری فای'}
                  </p>
                </div>
              </div>

              <div className="border border-slate-200/80 rounded-2xl overflow-hidden divide-y divide-slate-100">
                {selectedRx.items.map((item, idx) => (
                  <div key={`${item.drugId}-${idx}`} className="p-3.5 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900">{item.nameFa}</p>
                      <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                        {CATEGORY_LABELS[item.category]} · {formatNumber(item.quantity)} ×{' '}
                        {formatCurrency(item.unitPrice)}
                      </p>
                      {item.technicalFeeApplied && (
                        <p className="text-[11px] text-teal-700 font-medium mt-0.5 tabular-nums">
                          حق فنی: {formatCurrency(item.technicalFeeAmount)}
                        </p>
                      )}
                    </div>
                    <p className="text-sm font-bold text-slate-900 tabular-nums shrink-0">
                      {formatCurrency(item.lineTotal)}
                    </p>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl bg-slate-50 p-4 space-y-2 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>جمع اقلام</span>
                  <span className="tabular-nums">{formatCurrency(selectedRx.itemsSubtotal)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>جمع حق فنی OTC</span>
                  <span className="tabular-nums text-teal-700">
                    {formatCurrency(selectedRx.technicalFeeTotal)}
                  </span>
                </div>
                {selectedRx.discount > 0 && (
                  <div className="flex justify-between text-rose-600">
                    <span>تخفیف</span>
                    <span className="tabular-nums">− {formatCurrency(selectedRx.discount)}</span>
                  </div>
                )}
                <div className="pt-2 border-t border-slate-200 flex justify-between font-bold text-slate-900">
                  <span>قابل پرداخت</span>
                  <span className="tabular-nums">{formatCurrency(selectedRx.grandTotal)}</span>
                </div>
                <div className="pt-1 flex justify-between text-xs text-slate-500">
                  <span>وضعیت پرداخت</span>
                  <span className="font-semibold text-emerald-700">
                    {selectedRx.paymentStatus === 'Paid' ? 'پرداخت‌شده' : 'در انتظار پرداخت'} ·{' '}
                    {PAYMENT_METHOD_LABELS[selectedRx.paymentMethod]}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
