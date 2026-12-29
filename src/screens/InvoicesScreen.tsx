import React, { useMemo, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import type { Distributor, DrugItem, PurchaseFactor } from '../types/pharmacy';
import { formatCurrency, formatNumber } from '../utils/format';
import { DrugSearchSheet } from '../components/DrugSearchSheet';
import { BarcodeScannerModal } from '../components/BarcodeScannerModal';

interface DraftFactorItem {
  drug: DrugItem;
  quantity: number;
  qtAward: number;
  buyPrice: number;
  consumerPrice: number;
  expirDate: string;
}

interface Props {
  factors: PurchaseFactor[];
  distributors: Distributor[];
  drugs: DrugItem[];
  onLookupBarcode: (code: string) => Promise<DrugItem | null>;
  onCreateFactor: (payload: {
    factorNumber: string;
    distributorId: string;
    invoiceDate: string;
    dueDate: string;
    items: {
      drugId: string;
      quantity: number;
      qtAward: number;
      buyPrice: number;
      consumerPrice: number;
      expirDate: string;
    }[];
  }) => Promise<void>;
}

export const InvoicesScreen: React.FC<Props> = ({
  factors,
  distributors,
  drugs,
  onLookupBarcode,
  onCreateFactor,
}) => {
  const [tab, setTab] = useState<'list' | 'new'>('list');
  const [selectedFactor, setSelectedFactor] = useState<PurchaseFactor | null>(null);

  const todayIso = new Date().toISOString().slice(0, 10);
  const defaultDueIso = new Date(Date.now() + 45 * 86400000).toISOString().slice(0, 10);

  const [factorNumber, setFactorNumber] = useState('');
  const [distributorId, setDistributorId] = useState(distributors[0]?.id ?? '');
  const [invoiceDate, setInvoiceDate] = useState(todayIso);
  const [dueDate, setDueDate] = useState(defaultDueIso);
  const [draftItems, setDraftItems] = useState<DraftFactorItem[]>([]);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addDraftDrug = (drug: DrugItem) => {
    setDraftItems((prev) => {
      if (prev.some((i) => i.drug.id === drug.id)) return prev;
      return [
        ...prev,
        {
          drug,
          quantity: 10,
          qtAward: 0,
          buyPrice: drug.buyPrice,
          consumerPrice: drug.consumerPrice,
          expirDate: drug.expirDate,
        },
      ];
    });
    setSheetOpen(false);
  };

  const updateDraftItem = (drugId: string, patch: Partial<DraftFactorItem>) => {
    setDraftItems((prev) =>
      prev.map((i) => (i.drug.id === drugId ? { ...i, ...patch } : i))
    );
  };

  const totalDraftAmount = useMemo(
    () => draftItems.reduce((s, i) => s + i.quantity * i.buyPrice, 0),
    [draftItems]
  );

  const handleSubmitFactor = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!factorNumber.trim()) {
      setError('شماره فاکتور را وارد کنید.');
      return;
    }
    if (draftItems.length === 0) {
      setError('حداقل یک قلم به فاکتور اضافه کنید.');
      return;
    }
    setSaving(true);
    try {
      await onCreateFactor({
        factorNumber: factorNumber.trim(),
        distributorId,
        invoiceDate,
        dueDate,
        items: draftItems.map((i) => ({
          drugId: i.drug.id,
          quantity: i.quantity,
          qtAward: i.qtAward,
          buyPrice: i.buyPrice,
          consumerPrice: i.consumerPrice,
          expirDate: i.expirDate,
        })),
      });
      setFactorNumber('');
      setDraftItems([]);
      setTab('list');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ثبت فاکتور ناموفق بود.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-slate-900">فاکتورهای خرید</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          مدیریت فاکتورهای پخش (Factors)، جایزه (QTAward) و سررسیدها
        </p>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-slate-200/70 max-w-md">
        <button
          type="button"
          onClick={() => setTab('list')}
          className={`h-10 rounded-xl text-xs font-bold transition cursor-pointer ${
            tab === 'list' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
          }`}
        >
          لیست فاکتورها (Factors)
        </button>
        <button
          type="button"
          onClick={() => setTab('new')}
          className={`h-10 rounded-xl text-xs font-bold transition cursor-pointer ${
            tab === 'new' ? 'bg-white text-teal-800 shadow-xs' : 'text-slate-600'
          }`}
        >
          ثبت فاکتور جدید
        </button>
      </div>

      {tab === 'list' ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden divide-y divide-slate-100">
          {factors.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              فاکتوری ثبت نشده است.
            </div>
          ) : (
            factors.map((fac) => (
              <button
                key={fac.id}
                type="button"
                onClick={() => setSelectedFactor(fac)}
                className="w-full text-right px-4 py-3.5 hover:bg-teal-50/40 transition flex items-center justify-between gap-3 cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-bold text-slate-900 truncate">
                      {fac.distributorName}
                    </p>
                    <span
                      className={`text-[11px] font-semibold ${
                        fac.status === 'Settled' ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {fac.status === 'Settled' ? 'تسویه‌شده' : 'باز'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1 flex flex-wrap items-center gap-x-2 tabular-nums">
                    <span dir="ltr">{fac.factorNumber}</span>
                    <span aria-hidden="true">·</span>
                    <span>تاریخ: {fac.invoiceDateJalali}</span>
                    <span aria-hidden="true">·</span>
                    <span>سررسید: {fac.dueDateJalali}</span>
                  </p>
                </div>
                <div className="text-left shrink-0">
                  <p className="text-sm font-bold text-slate-900 tabular-nums">
                    {formatCurrency(fac.totalAmount)}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                    {formatNumber(fac.items.length)} قلم · جایزه: {formatNumber(fac.totalAwardQty)}
                  </p>
                </div>
              </button>
            ))
          )}
        </div>
      ) : (
        <form onSubmit={handleSubmitFactor} className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                شرکت پخش
              </label>
              <select
                value={distributorId}
                onChange={(e) => setDistributorId(e.target.value)}
                className="w-full h-11 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm focus:outline-none focus:border-teal-500 focus:bg-white"
              >
                {distributors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                شماره فاکتور
              </label>
              <input
                type="text"
                required
                dir="ltr"
                value={factorNumber}
                onChange={(e) => setFactorNumber(e.target.value)}
                placeholder="RZ-99012"
                className="w-full h-11 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm tabular-nums focus:outline-none focus:border-teal-500 focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                تاریخ فاکتور
              </label>
              <input
                type="date"
                dir="ltr"
                value={invoiceDate}
                onChange={(e) => setInvoiceDate(e.target.value)}
                className="w-full h-11 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm tabular-nums focus:outline-none focus:border-teal-500 focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                تاریخ سررسید
              </label>
              <input
                type="date"
                dir="ltr"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full h-11 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm tabular-nums focus:outline-none focus:border-teal-500 focus:bg-white"
              />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
              <span className="text-sm font-bold text-slate-800">اقلام فاکتور</span>
              <button
                type="button"
                onClick={() => setSheetOpen(true)}
                className="h-9 px-3 rounded-xl bg-teal-600 text-white text-xs font-semibold flex items-center gap-1 hover:bg-teal-700 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>افزودن قلم</span>
              </button>
            </div>

            {draftItems.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500">
                برای افزودن دارو به فاکتور روی «افزودن قلم» بزنید.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {draftItems.map((item) => (
                  <div key={item.drug.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-slate-900">{item.drug.nameFa}</p>
                        <p className="text-xs text-slate-500 tabular-nums mt-0.5">
                          کد مجازی <span dir="ltr">{item.drug.virtualCode}</span> · جمع:{' '}
                          {formatCurrency(item.quantity * item.buyPrice)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setDraftItems((prev) =>
                            prev.filter((d) => d.drug.id !== item.drug.id)
                          )
                        }
                        className="min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                      <div>
                        <label className="block text-[11px] text-slate-500 mb-1">تعداد</label>
                        <input
                          type="number"
                          min="1"
                          value={item.quantity}
                          onChange={(e) =>
                            updateDraftItem(item.drug.id, {
                              quantity: Math.max(1, Number(e.target.value)),
                            })
                          }
                          className="w-full h-10 rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-sm tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-500 mb-1">
                          جایزه (QTAward)
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={item.qtAward}
                          onChange={(e) =>
                            updateDraftItem(item.drug.id, {
                              qtAward: Math.max(0, Number(e.target.value)),
                            })
                          }
                          className="w-full h-10 rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-sm tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-500 mb-1">قیمت خرید</label>
                        <input
                          type="number"
                          min="0"
                          value={item.buyPrice}
                          onChange={(e) =>
                            updateDraftItem(item.drug.id, {
                              buyPrice: Math.max(0, Number(e.target.value)),
                            })
                          }
                          className="w-full h-10 rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-sm tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-500 mb-1">
                          مصرف‌کننده
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={item.consumerPrice}
                          onChange={(e) =>
                            updateDraftItem(item.drug.id, {
                              consumerPrice: Math.max(0, Number(e.target.value)),
                            })
                          }
                          className="w-full h-10 rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-sm tabular-nums"
                        />
                      </div>
                      <div className="col-span-2 sm:col-span-1">
                        <label className="block text-[11px] text-slate-500 mb-1">
                          تاریخ انقضا
                        </label>
                        <input
                          type="date"
                          dir="ltr"
                          value={item.expirDate}
                          onChange={(e) =>
                            updateDraftItem(item.drug.id, { expirDate: e.target.value })
                          }
                          className="w-full h-10 rounded-xl border border-slate-200 bg-slate-50 px-2 text-xs tabular-nums"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-100 px-3.5 py-2.5 text-xs text-rose-700 font-medium">
              {error}
            </div>
          )}

          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs text-slate-500">جمع کل فاکتور</p>
              <p className="text-lg font-bold text-slate-900 tabular-nums">
                {formatCurrency(totalDraftAmount)}
              </p>
            </div>
            <button
              type="submit"
              disabled={saving || draftItems.length === 0}
              className="h-12 px-6 rounded-xl bg-teal-600 text-white text-sm font-bold hover:bg-teal-700 disabled:bg-slate-200 disabled:text-slate-400 transition cursor-pointer"
            >
              {saving ? 'در حال ثبت...' : 'ثبت فاکتور خرید'}
            </button>
          </div>
        </form>
      )}

      {/* Factor Detail Modal */}
      {selectedFactor && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4 animate-fade-fast"
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedFactor(null)}
        >
          <div
            className="w-full sm:max-w-lg max-h-[85dvh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-white shadow-2xl overflow-hidden animate-sheet-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  فاکتور <span dir="ltr">{selectedFactor.factorNumber}</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  {selectedFactor.distributorName} · سررسید {selectedFactor.dueDateJalali}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedFactor(null)}
                className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto space-y-3">
              <div className="divide-y divide-slate-100 border border-slate-200/80 rounded-2xl overflow-hidden">
                {selectedFactor.items.map((it, idx) => (
                  <div key={`${it.drugId}-${idx}`} className="p-3.5 text-xs space-y-1">
                    <div className="flex justify-between font-bold text-slate-900 text-sm">
                      <span>{it.drugNameFa}</span>
                      <span className="tabular-nums">{formatCurrency(it.lineTotal)}</span>
                    </div>
                    <p className="text-slate-500 tabular-nums">
                      تعداد: {formatNumber(it.quantity)} · جایزه (QTAward):{' '}
                      {formatNumber(it.qtAward)} · انقضا: {it.expirDateJalali}
                    </p>
                    <p className="text-slate-500 tabular-nums">
                      خرید: {formatCurrency(it.buyPrice)} · مصرف‌کننده:{' '}
                      {formatCurrency(it.consumerPrice)}
                    </p>
                  </div>
                ))}
              </div>
              <div className="rounded-xl bg-slate-50 p-3.5 flex justify-between text-sm font-bold text-slate-900">
                <span>جمع فاکتور</span>
                <span className="tabular-nums">{formatCurrency(selectedFactor.totalAmount)}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      <DrugSearchSheet
        open={sheetOpen}
        drugs={drugs}
        title="افزودن قلم به فاکتور خرید"
        onClose={() => setSheetOpen(false)}
        onSelect={addDraftDrug}
        onOpenScanner={() => setScannerOpen(true)}
      />

      <BarcodeScannerModal
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScan={(code) => {
          void onLookupBarcode(code).then((found) => {
            if (found) addDraftDrug(found);
          });
        }}
      />
    </div>
  );
};
