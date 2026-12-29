import React, { useEffect, useState } from 'react';
import { ScanBarcode } from 'lucide-react';
import type { BarcodeMappingLog, DrugItem } from '../types/pharmacy';
import { api } from '../services/api';
import { BarcodeScannerModal } from '../components/BarcodeScannerModal';

interface Props {
  onLookupBarcode: (code: string) => Promise<DrugItem | null>;
  refreshKey: number;
}

export const BarcodeMappingScreen: React.FC<Props> = ({ onLookupBarcode, refreshKey }) => {
  const [logs, setLogs] = useState<BarcodeMappingLog[]>([]);
  const [manualCode, setManualCode] = useState('');
  const [scannerOpen, setScannerOpen] = useState(false);

  useEffect(() => {
    void api.barcodeLogs().then((res) => setLogs(res.logs)).catch(() => {});
  }, [refreshKey]);

  const handleCheckCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = manualCode.trim();
    if (!cleaned) return;
    setManualCode('');
    await onLookupBarcode(cleaned);
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-slate-900">نگاشت بارکد (Barcode Mapping)</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          اتصال بارکدهای ناشناس به داروی ژنریک مادر یا تعریف برند مستقل
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4">
        <p className="text-sm text-slate-600 leading-relaxed">
          بارکد (GTIN یا DataMatrix) را با دوربین اسکن کنید یا به صورت دستی وارد نمایید. در صورتی
          که بارکد در سرور مرکزی ناشناس باشد، پنجره نگاشت به‌صورت خودکار باز می‌شود.
        </p>
        <form onSubmit={handleCheckCode} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            dir="ltr"
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value)}
            placeholder="06260000123456"
            className="flex-1 h-11 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm tabular-nums focus:outline-none focus:border-teal-500 focus:bg-white"
          />
          <button
            type="submit"
            className="h-11 px-4 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 cursor-pointer shrink-0"
          >
            بررسی بارکد
          </button>
          <button
            type="button"
            onClick={() => setScannerOpen(true)}
            className="h-11 px-4 rounded-xl border border-teal-200 bg-teal-50 text-teal-800 text-sm font-semibold flex items-center justify-center gap-2 hover:bg-teal-100 cursor-pointer shrink-0"
          >
            <ScanBarcode className="w-4 h-4" />
            <span>اسکن دوربین</span>
          </button>
        </form>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 text-sm font-bold text-slate-900">
          تاریخچه نگاشت‌های ثبت‌شده
        </div>
        {logs.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500">
            هنوز نگاشت بارکدی در این نشست ثبت نشده است.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {logs.map((log) => (
              <div key={log.id} className="px-4 py-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 truncate">
                    {log.targetDrugNameFa}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                    <span dir="ltr">{log.barcode}</span> ·{' '}
                    {log.mappingType === 'generic_parent' ? 'داروی ژنریک مادر' : 'برند مستقل'}
                  </p>
                </div>
                <div className="text-left text-xs text-slate-500 shrink-0 tabular-nums">
                  <p>{log.mappedBy}</p>
                  <p className="mt-0.5">{log.mappedAtJalali}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <BarcodeScannerModal
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScan={(code) => void onLookupBarcode(code)}
      />
    </div>
  );
};
