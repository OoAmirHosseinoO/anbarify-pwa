import React, { useMemo, useState } from 'react';
import { FolderPlus, Plus, X } from 'lucide-react';
import type { DrugItem, StocktakingSession, Warehouse } from '../types/pharmacy';
import { formatNumber } from '../utils/format';
import { DrugSearchSheet } from '../components/DrugSearchSheet';
import { BarcodeScannerModal } from '../components/BarcodeScannerModal';

interface Props {
  sessions: StocktakingSession[];
  drugs: DrugItem[];
  warehouses: Warehouse[];
  onCreateSession: (payload: { title: string; warehouseId: string }) => Promise<StocktakingSession>;
  onSaveCount: (sessionId: string, drugId: string, countedQty: number) => Promise<void>;
  onLookupBarcode: (code: string) => Promise<DrugItem | null>;
}

export const StocktakingScreen: React.FC<Props> = ({
  sessions,
  drugs,
  warehouses,
  onCreateSession,
  onSaveCount,
  onLookupBarcode,
}) => {
  const [selectedSessionId, setSelectedSessionId] = useState(sessions[0]?.id ?? '');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [selectedDrug, setSelectedDrug] = useState<DrugItem | null>(null);
  const [countedInput, setCountedInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [newSessionOpen, setNewSessionOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newWhId, setNewWhId] = useState(warehouses[0]?.id ?? '');

  const activeSession = useMemo(
    () => sessions.find((s) => s.id === selectedSessionId) ?? sessions[0] ?? null,
    [sessions, selectedSessionId]
  );

  const openCountDialog = (drug: DrugItem) => {
    setSelectedDrug(drug);
    const existing = activeSession?.records.find((r) => r.drugId === drug.id);
    setCountedInput(existing ? String(existing.countedQty) : String(Math.max(0, drug.quantityMax)));
    setSheetOpen(false);
  };

  const handleBarcodeScanned = async (code: string) => {
    const found = await onLookupBarcode(code);
    if (found) {
      openCountDialog(found);
    }
  };

  const handleSaveCountSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSession || !selectedDrug) return;
    const qty = Math.max(0, Math.round(Number(countedInput)));
    if (!Number.isFinite(qty)) return;
    setSaving(true);
    try {
      await onSaveCount(activeSession.id, selectedDrug.id, qty);
      setSelectedDrug(null);
      setCountedInput('');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateSessionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newWhId) return;
    const created = await onCreateSession({ title: newTitle.trim(), warehouseId: newWhId });
    setSelectedSessionId(created.id);
    setNewTitle('');
    setNewSessionOpen(false);
  };

  const liveDiscrepancy = selectedDrug
    ? Math.round(Number(countedInput || 0)) - selectedDrug.quantityMax
    : 0;

  return (
    <div className="space-y-4 pb-24">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">انبارگردانی</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            شمارش فیزیکی اقلام و ثبت مغایرت در برابر موجودی سیستم
          </p>
        </div>
        <button
          type="button"
          onClick={() => setNewSessionOpen(true)}
          className="h-10 px-3 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1.5 hover:bg-slate-50 shrink-0 cursor-pointer"
        >
          <FolderPlus className="w-4 h-4 text-teal-600" />
          <span>جلسه جدید</span>
        </button>
      </div>

      {/* Session Selector */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-2">
        <label className="block text-xs font-medium text-slate-600">
          انتخاب جلسه انبارگردانی
        </label>
        <select
          value={activeSession?.id ?? ''}
          onChange={(e) => setSelectedSessionId(e.target.value)}
          className="w-full h-11 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-slate-900 focus:outline-none focus:border-teal-500 focus:bg-white"
        >
          {sessions.map((s) => (
            <option key={s.id} value={s.id}>
              {s.title} — {s.warehouseName} ({s.dateJalali})
            </option>
          ))}
        </select>
      </div>

      {/* Counted Records */}
      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between text-xs">
          <span className="font-bold text-slate-800">اقلام شمارش‌شده</span>
          <span className="text-slate-500 tabular-nums">
            {formatNumber(activeSession?.records.length ?? 0)} قلم
          </span>
        </div>

        {!activeSession || activeSession.records.length === 0 ? (
          <div className="py-12 px-6 text-center space-y-2">
            <p className="text-sm font-medium text-slate-700">
              هنوز کالایی در این جلسه شمارش نشده است.
            </p>
            <p className="text-xs text-slate-500">
              برای اسکن یا جست‌وجوی دارو، دکمه گرد (+) پایین صفحه را لمس کنید.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {activeSession.records.map((rec) => {
              const disc = rec.discrepancy;
              return (
                <button
                  key={rec.id}
                  type="button"
                  onClick={() => {
                    const found = drugs.find((d) => d.id === rec.drugId);
                    if (found) openCountDialog(found);
                  }}
                  className="w-full text-right px-4 py-3.5 hover:bg-slate-50 transition flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {rec.drugNameFa}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                      کد <span dir="ltr">{rec.virtualCode}</span> · قفسه{' '}
                      <span dir="ltr">{rec.shomarehGhafaseh}</span> · سیستم:{' '}
                      {formatNumber(rec.systemQty)}
                    </p>
                  </div>
                  <div className="text-left shrink-0 tabular-nums">
                    <p className="text-sm font-bold text-slate-900">
                      شمارش: {formatNumber(rec.countedQty)}
                    </p>
                    <p
                      className={`text-xs font-semibold mt-0.5 ${
                        disc === 0
                          ? 'text-emerald-700'
                          : disc < 0
                          ? 'text-rose-600'
                          : 'text-amber-600'
                      }`}
                    >
                      مغایرت: {disc > 0 ? `+${formatNumber(disc)}` : formatNumber(disc)}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Floating Circular (+) Button */}
      <button
        type="button"
        onClick={() => setSheetOpen(true)}
        aria-label="افزودن یا اسکن کالا برای انبارگردانی"
        className="fixed bottom-20 left-5 lg:bottom-8 lg:left-8 z-30 w-14 h-14 rounded-full bg-teal-600 text-white shadow-lg shadow-teal-600/35 hover:bg-teal-700 active:scale-95 transition flex items-center justify-center cursor-pointer"
      >
        <Plus className="w-7 h-7" />
      </button>

      <DrugSearchSheet
        open={sheetOpen}
        drugs={drugs}
        title="جست‌وجو یا اسکن برای انبارگردانی"
        onClose={() => setSheetOpen(false)}
        onSelect={openCountDialog}
        onOpenScanner={() => setScannerOpen(true)}
      />

      <BarcodeScannerModal
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScan={(code) => void handleBarcodeScanned(code)}
      />

      {/* Count Entry Modal */}
      {selectedDrug && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4 animate-fade-fast"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveCountSubmit}
            className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-3xl bg-white shadow-2xl overflow-hidden animate-sheet-up"
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 truncate">ثبت شمارش فیزیکی</h3>
              <button
                type="button"
                onClick={() => setSelectedDrug(null)}
                className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <p className="text-sm font-bold text-slate-900">{selectedDrug.nameFa}</p>
                <p className="text-xs text-slate-500 mt-1 tabular-nums">
                  موجودی سیستم: {formatNumber(selectedDrug.quantityMax)} · قفسه{' '}
                  <span dir="ltr">{selectedDrug.shomarehGhafaseh}</span>
                </p>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  تعداد شمارش‌شده فیزیکی (جزء)
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  autoFocus
                  value={countedInput}
                  onChange={(e) => setCountedInput(e.target.value)}
                  className="w-full h-12 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-lg font-bold text-slate-900 tabular-nums focus:outline-none focus:border-teal-500 focus:bg-white"
                />
              </div>
              <div className="rounded-xl bg-slate-50 px-3.5 py-2.5 flex items-center justify-between text-xs">
                <span className="text-slate-600">مغایرت محاسبه‌شده</span>
                <span
                  className={`font-bold tabular-nums text-sm ${
                    liveDiscrepancy === 0
                      ? 'text-emerald-700'
                      : liveDiscrepancy < 0
                      ? 'text-rose-600'
                      : 'text-amber-600'
                  }`}
                >
                  {liveDiscrepancy > 0
                    ? `+${formatNumber(liveDiscrepancy)}`
                    : formatNumber(liveDiscrepancy)}
                </span>
              </div>
              <button
                type="submit"
                disabled={saving}
                className="w-full h-12 rounded-xl bg-teal-600 text-white text-sm font-bold hover:bg-teal-700 disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'در حال ثبت...' : 'ذخیره شمارش و مغایرت'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* New Session Modal */}
      {newSessionOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-fade-fast"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleCreateSessionSubmit}
            className="w-full max-w-sm rounded-3xl bg-white shadow-2xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">ایجاد جلسه انبارگردانی جدید</h3>
              <button
                type="button"
                onClick={() => setNewSessionOpen(false)}
                className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">عنوان جلسه</label>
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="مثلاً: انبارگردانی آذر بخش مکمل"
                className="w-full h-11 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm focus:outline-none focus:border-teal-500 focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">انبار</label>
              <select
                value={newWhId}
                onChange={(e) => setNewWhId(e.target.value)}
                className="w-full h-11 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm focus:outline-none focus:border-teal-500 focus:bg-white"
              >
                {warehouses.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              className="w-full h-11 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 cursor-pointer"
            >
              ایجاد جلسه
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
