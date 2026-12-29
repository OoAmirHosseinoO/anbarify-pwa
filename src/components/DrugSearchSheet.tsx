import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ScanBarcode, Search, X } from 'lucide-react';
import type { DrugItem } from '../types/pharmacy';
import { CATEGORY_LABELS } from '../types/pharmacy';
import { formatCurrency, formatNumber } from '../utils/format';

interface Props {
  open: boolean;
  drugs: DrugItem[];
  title?: string;
  otcTechnicalFeePerDrug?: number;
  showTechnicalFeeHint?: boolean;
  onClose: () => void;
  onSelect: (drug: DrugItem) => void;
  onOpenScanner: () => void;
}

export const DrugSearchSheet: React.FC<Props> = ({
  open,
  drugs,
  title = 'افزودن قلم به نسخه',
  otcTechnicalFeePerDrug = 0,
  showTechnicalFeeHint = false,
  onClose,
  onSelect,
  onOpenScanner,
}) => {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 140);
    }
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return drugs.slice(0, 20);
    return drugs.filter(
      (d) =>
        d.virtualCode.toLowerCase().includes(q) ||
        d.genericCode.toLowerCase().includes(q) ||
        d.irc.toLowerCase().includes(q) ||
        d.nameFa.toLowerCase().includes(q) ||
        d.nameEn.toLowerCase().includes(q) ||
        d.barcodes.some((b) => b.toLowerCase().includes(q))
    );
  }, [drugs, query]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/45 backdrop-blur-xs animate-fade-fast"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl h-[82dvh] flex flex-col rounded-t-3xl bg-white shadow-2xl overflow-hidden animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag handle */}
        <div className="pt-2.5 pb-1 flex justify-center shrink-0">
          <div className="w-10 h-1.5 rounded-full bg-slate-300" />
        </div>

        {/* Sheet Header */}
        <div className="px-4 pb-3 flex items-center justify-between shrink-0">
          <h3 className="text-base font-bold text-slate-900">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
            aria-label="بستن"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search textbox with integrated barcode scan icon */}
        <div className="px-4 pb-3 border-b border-slate-100 shrink-0">
          <div className="relative flex items-center">
            <Search className="w-4.5 h-4.5 text-slate-400 absolute right-3.5 pointer-events-none" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="جست‌وجو با کد مجازی، نام فارسی/انگلیسی، کد ژنریک یا IRC"
              className="w-full h-12 rounded-2xl border border-slate-200 bg-slate-50 pr-10 pl-13 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-500/20"
            />
            <button
              type="button"
              onClick={onOpenScanner}
              title="اسکن بارکد با دوربین"
              aria-label="اسکن بارکد با دوربین"
              className="absolute left-1.5 w-10 h-10 rounded-xl bg-teal-600 text-white flex items-center justify-center hover:bg-teal-700 active:scale-95 transition cursor-pointer"
            >
              <ScanBarcode className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Filtered drugs list */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 px-2 pb-safe">
          {filtered.length === 0 ? (
            <div className="py-12 px-6 text-center space-y-2">
              <p className="text-sm font-medium text-slate-700">موردی با این عبارت پیدا نشد.</p>
              <p className="text-xs text-slate-500">
                می‌توانید بارکد محصول را با آیکون داخل کادر جست‌وجو اسکن کنید.
              </p>
            </div>
          ) : (
            filtered.map((drug) => {
              const isOutOrLow = drug.quantityMax <= drug.reorderPoint;
              const hasFee =
                showTechnicalFeeHint &&
                drug.category === 'Pharmaceutical' &&
                otcTechnicalFeePerDrug > 0;
              return (
                <button
                  key={drug.id}
                  type="button"
                  onClick={() => onSelect(drug)}
                  className="w-full text-right px-3 py-3.5 rounded-xl hover:bg-teal-50/60 active:bg-teal-50 transition flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {drug.nameFa}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span dir="ltr" className="tabular-nums">
                        {drug.virtualCode}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{CATEGORY_LABELS[drug.category]}</span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{drug.nameEn}</span>
                      {hasFee && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-teal-700 font-medium">مشمول حق فنی</span>
                        </>
                      )}
                    </p>
                  </div>

                  <div className="text-left shrink-0">
                    <p className="text-sm font-bold text-slate-900 tabular-nums">
                      {formatCurrency(drug.unitPrice)}
                    </p>
                    <p
                      className={`text-xs mt-0.5 tabular-nums ${
                        drug.quantityMax < 0
                          ? 'text-rose-600 font-semibold'
                          : isOutOrLow
                          ? 'text-amber-600 font-medium'
                          : 'text-slate-500'
                      }`}
                    >
                      موجودی: {formatNumber(drug.quantityMax)}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
