import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Minus,
  Plus,
  Trash2,
  UserRound,
  Wallet,
  X,
} from 'lucide-react';
import type {
  DrugItem,
  PaymentMethod,
  PrescriptionType,
} from '../types/pharmacy';
import {
  CATEGORY_LABELS,
  PRESCRIPTION_TYPE_OPTIONS,
} from '../types/pharmacy';
import { formatCurrency, formatNumber } from '../utils/format';
import { DrugSearchSheet } from '../components/DrugSearchSheet';
import { BarcodeScannerModal } from '../components/BarcodeScannerModal';

interface CartLine {
  drug: DrugItem;
  quantity: number;
}

interface Props {
  drugs: DrugItem[];
  otcTechnicalFeePerDrug: number;
  onLookupBarcode: (code: string) => Promise<DrugItem | null>;
  onSavePrescription: (payload: {
    type: PrescriptionType;
    patientName: string;
    paymentMethod: PaymentMethod;
    discount: number;
    note: string;
    items: { drugId: string; quantity: number }[];
  }) => Promise<{ queued: boolean; number?: string }>;
  onSavedReturnHome: () => void;
}

export const NewPrescriptionScreen: React.FC<Props> = ({
  drugs,
  otcTechnicalFeePerDrug,
  onLookupBarcode,
  onSavePrescription,
  onSavedReturnHome,
}) => {
  const [prescriptionType, setPrescriptionType] = useState<PrescriptionType>('OTC');
  const [lines, setLines] = useState<CartLine[]>([]);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);

  const [patientName, setPatientName] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('POS');
  const [discountInput, setDiscountInput] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addDrugToCart = (drug: DrugItem) => {
    setLines((prev) => {
      const idx = prev.findIndex((l) => l.drug.id === drug.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
        return next;
      }
      return [...prev, { drug, quantity: 1 }];
    });
    setSheetOpen(false);
  };

  const updateQty = (drugId: string, delta: number) => {
    setLines((prev) =>
      prev
        .map((l) =>
          l.drug.id === drugId ? { ...l, quantity: l.quantity + delta } : l
        )
        .filter((l) => l.quantity > 0)
    );
  };

  const removeLine = (drugId: string) => {
    setLines((prev) => prev.filter((l) => l.drug.id !== drugId));
  };

  const handleBarcodeScanned = async (code: string) => {
    const found = await onLookupBarcode(code);
    if (found) {
      addDrugToCart(found);
    }
  };

  // Exact OTC technical fee rule: ONLY Pharmaceutical items incur OTC technical fee.
  const totals = useMemo(() => {
    const itemsSubtotal = lines.reduce(
      (sum, line) => sum + line.drug.unitPrice * line.quantity,
      0
    );
    const technicalFeeTotal = lines.reduce((sum, line) => {
      const applies = line.drug.category === 'Pharmaceutical' && otcTechnicalFeePerDrug > 0;
      return sum + (applies ? otcTechnicalFeePerDrug : 0);
    }, 0);
    const rawDiscount = Math.max(0, Math.round(Number(discountInput || 0)));
    const discount = Math.min(itemsSubtotal + technicalFeeTotal, rawDiscount);
    const grandTotal = itemsSubtotal + technicalFeeTotal - discount;
    return { itemsSubtotal, technicalFeeTotal, discount, grandTotal };
  }, [lines, otcTechnicalFeePerDrug, discountInput]);

  const handleConfirmSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lines.length === 0) return;
    setSaving(true);
    setError(null);
    try {
      await onSavePrescription({
        type: prescriptionType,
        patientName: patientName.trim() || 'مشتری آزاد',
        paymentMethod,
        discount: totals.discount,
        note: note.trim(),
        items: lines.map((l) => ({ drugId: l.drug.id, quantity: l.quantity })),
      });
      setPaymentModalOpen(false);
      setLines([]);
      setPatientName('');
      setDiscountInput('');
      setNote('');
      onSavedReturnHome();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ثبت نسخه با خطا مواجه شد.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4 pb-28">
      {/* Top Prescription Type Dropdown */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-slate-900">ثبت نسخه جدید</h1>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            حق فنی OTC فقط برای اقلام «دارویی» محاسبه می‌شود ({formatCurrency(otcTechnicalFeePerDrug)} به ازای هر قلم).
          </p>
        </div>

        <div className="sm:w-64 shrink-0">
          <label htmlFor="rx-type-select" className="block text-[11px] font-medium text-slate-500 mb-1">
            نوع نسخه
          </label>
          <select
            id="rx-type-select"
            value={prescriptionType}
            onChange={(e) => setPrescriptionType(e.target.value as PrescriptionType)}
            className="w-full h-11 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-slate-900 focus:outline-none focus:border-teal-500 focus:bg-white"
          >
            {PRESCRIPTION_TYPE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value} disabled={!opt.enabled}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Items List (top to bottom) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
        {lines.length === 0 ? (
          <div className="py-14 px-6 text-center space-y-3">
            <div className="mx-auto w-12 h-12 rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center">
              <Plus className="w-6 h-6" />
            </div>
            <p className="text-sm font-semibold text-slate-800">
              هنوز قلمی به این نسخه اضافه نشده است
            </p>
            <p className="text-xs text-slate-500 max-w-xs mx-auto leading-relaxed">
              برای جست‌وجوی دارو یا اسکن بارکد (DataMatrix/GTIN)، دکمه گرد (+) پایین صفحه را لمس
              کنید.
            </p>
            <button
              type="button"
              onClick={() => setSheetOpen(true)}
              className="mt-1 inline-flex items-center gap-1.5 h-11 px-5 rounded-xl bg-teal-600 text-white text-sm font-medium hover:bg-teal-700 transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>افزودن اولین قلم</span>
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {lines.map((line) => {
              const isPharma = line.drug.category === 'Pharmaceutical';
              const lineTotal = line.drug.unitPrice * line.quantity;
              return (
                <div key={line.drug.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-bold text-slate-900">
                          {line.drug.nameFa}
                        </p>
                        {isPharma && otcTechnicalFeePerDrug > 0 && (
                          <span className="text-[11px] font-semibold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-md whitespace-nowrap">
                            حق فنی
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-1 flex flex-wrap items-center gap-x-2">
                        <span>{CATEGORY_LABELS[line.drug.category]}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          قیمت واحد: {formatCurrency(line.drug.unitPrice)}
                        </span>
                        {!isPharma && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>بدون حق فنی</span>
                          </>
                        )}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeLine(line.drug.id)}
                      className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer shrink-0"
                      aria-label={`حذف ${line.drug.nameFa}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    {/* Quantity Stepper */}
                    <div className="flex items-center gap-1.5 bg-slate-100 rounded-xl p-1">
                      <button
                        type="button"
                        onClick={() => updateQty(line.drug.id, -1)}
                        className="w-9 h-9 rounded-lg bg-white text-slate-700 shadow-xs flex items-center justify-center hover:bg-slate-50 active:scale-95 transition cursor-pointer"
                        aria-label="کاهش تعداد"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="min-w-[36px] text-center text-sm font-bold text-slate-900 tabular-nums">
                        {formatNumber(line.quantity)}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQty(line.drug.id, 1)}
                        className="w-9 h-9 rounded-lg bg-white text-teal-700 shadow-xs flex items-center justify-center hover:bg-teal-50 active:scale-95 transition cursor-pointer"
                        aria-label="افزایش تعداد"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="text-left">
                      <p className="text-sm font-bold text-slate-900 tabular-nums">
                        {formatCurrency(lineTotal)}
                      </p>
                      {isPharma && otcTechnicalFeePerDrug > 0 && (
                        <p className="text-[11px] text-teal-700 tabular-nums">
                          + {formatCurrency(otcTechnicalFeePerDrug)} حق فنی
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer Totals & Save CTA */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3">
        <div className="space-y-2 text-sm">
          <div className="flex items-center justify-between text-slate-600">
            <span>جمع کل اقلام ({formatNumber(lines.length)} قلم)</span>
            <span className="font-semibold text-slate-900 tabular-nums">
              {formatCurrency(totals.itemsSubtotal)}
            </span>
          </div>
          <div className="flex items-center justify-between text-slate-600">
            <span>جمع حق فنی OTC</span>
            <span className="font-semibold text-teal-700 tabular-nums">
              {formatCurrency(totals.technicalFeeTotal)}
            </span>
          </div>
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-base">
            <span className="font-bold text-slate-900">مبلغ قابل پرداخت</span>
            <span className="font-bold text-slate-900 tabular-nums">
              {formatCurrency(totals.grandTotal)}
            </span>
          </div>
        </div>

        <button
          type="button"
          disabled={lines.length === 0}
          onClick={() => {
            setError(null);
            setPaymentModalOpen(true);
          }}
          className="w-full h-12 rounded-xl bg-teal-600 text-white text-sm font-bold hover:bg-teal-700 disabled:bg-slate-200 disabled:text-slate-400 active:scale-[0.99] transition shadow-sm cursor-pointer"
        >
          ذخیره نسخه
        </button>
      </div>

      {/* Floating Circular (+) Button in bottom-left (RTL end corner) */}
      <button
        type="button"
        onClick={() => setSheetOpen(true)}
        aria-label="افزودن قلم جدید به نسخه"
        className="fixed bottom-20 left-5 lg:bottom-8 lg:left-8 z-30 w-14 h-14 rounded-full bg-teal-600 text-white shadow-lg shadow-teal-600/35 hover:bg-teal-700 active:scale-95 transition flex items-center justify-center cursor-pointer"
      >
        <Plus className="w-7 h-7" />
      </button>

      {/* Bottom Sheet for Searching & Scanning */}
      <DrugSearchSheet
        open={sheetOpen}
        drugs={drugs}
        title="افزودن قلم به نسخه"
        otcTechnicalFeePerDrug={otcTechnicalFeePerDrug}
        showTechnicalFeeHint
        onClose={() => setSheetOpen(false)}
        onSelect={addDrugToCart}
        onOpenScanner={() => setScannerOpen(true)}
      />

      {/* Camera Barcode Scanner */}
      <BarcodeScannerModal
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScan={(code) => void handleBarcodeScanned(code)}
      />

      {/* Payment & Finalize Modal */}
      {paymentModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4 animate-fade-fast"
          role="dialog"
          aria-modal="true"
          aria-label="تکمیل پرداخت و ذخیره نسخه"
        >
          <form
            onSubmit={handleConfirmSave}
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white shadow-2xl overflow-hidden animate-sheet-up"
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">پرداخت و ثبت نهایی نسخه</h3>
              <button
                type="button"
                onClick={() => setPaymentModalOpen(false)}
                className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  نام بیمار / مشتری (اختیاری)
                </label>
                <div className="relative flex items-center">
                  <UserRound className="w-4 h-4 text-slate-400 absolute right-3 pointer-events-none" />
                  <input
                    type="text"
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    placeholder="مشتری آزاد"
                    className="w-full h-11 rounded-xl border border-slate-200 bg-slate-50 pr-9 pl-3 text-sm focus:outline-none focus:border-teal-500 focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  روش پرداخت
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'POS', label: 'کارتخوان', icon: CreditCard },
                      { id: 'Cash', label: 'نقدی', icon: Wallet },
                      { id: 'Mixed', label: 'ترکیبی', icon: CheckCircle2 },
                    ] as const
                  ).map((opt) => {
                    const Icon = opt.icon;
                    const active = paymentMethod === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setPaymentMethod(opt.id)}
                        className={`h-11 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                          active
                            ? 'bg-teal-50 border-teal-500 text-teal-800'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  تخفیف (تومان)
                </label>
                <input
                  type="number"
                  min="0"
                  max={totals.itemsSubtotal + totals.technicalFeeTotal}
                  value={discountInput}
                  onChange={(e) => setDiscountInput(e.target.value)}
                  placeholder="0"
                  className="w-full h-11 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm tabular-nums focus:outline-none focus:border-teal-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  یادداشت (اختیاری)
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="توضیح تکمیلی..."
                  className="w-full h-11 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm focus:outline-none focus:border-teal-500 focus:bg-white"
                />
              </div>

              <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3.5 space-y-1.5 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>جمع اقلام</span>
                  <span className="tabular-nums">{formatCurrency(totals.itemsSubtotal)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>حق فنی OTC</span>
                  <span className="tabular-nums text-teal-700">
                    {formatCurrency(totals.technicalFeeTotal)}
                  </span>
                </div>
                {totals.discount > 0 && (
                  <div className="flex justify-between text-rose-600">
                    <span>تخفیف</span>
                    <span className="tabular-nums">− {formatCurrency(totals.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between pt-2 border-t border-slate-200 font-bold text-slate-900">
                  <span>مبلغ نهایی</span>
                  <span className="tabular-nums">{formatCurrency(totals.grandTotal)}</span>
                </div>
              </div>

              {error && (
                <p className="text-xs text-rose-700 bg-rose-50 rounded-xl px-3 py-2">{error}</p>
              )}

              <button
                type="submit"
                disabled={saving}
                className="w-full h-12 rounded-xl bg-teal-600 text-white text-sm font-bold hover:bg-teal-700 disabled:opacity-60 transition cursor-pointer"
              >
                {saving ? 'در حال ثبت...' : 'تأیید و ثبت نسخه'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
