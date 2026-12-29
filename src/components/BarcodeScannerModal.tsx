import React, { useEffect, useId, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, CameraOff, Keyboard, ScanLine, X } from 'lucide-react';

interface Props {
  open: boolean;
  onClose: () => void;
  onScan: (code: string) => void;
  title?: string;
}

export const BarcodeScannerModal: React.FC<Props> = ({
  open,
  onClose,
  onScan,
  title = 'اسکن بارکد (DataMatrix / GTIN)',
}) => {
  const readerId = useId().replace(/:/g, '');
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [manualCode, setManualCode] = useState('');

  useEffect(() => {
    if (!open) return;
    let mounted = true;
    setCameraError(null);
    setCameraActive(false);

    const startScanner = async () => {
      try {
        const elementId = `anbarify-qr-reader-${readerId}`;
        const el = document.getElementById(elementId);
        if (!el) return;

        const scanner = new Html5Qrcode(elementId);
        scannerRef.current = scanner;

        await scanner.start(
          { facingMode: 'environment' },
          {
            fps: 10,
            qrbox: { width: 220, height: 150 },
          },
          (decodedText) => {
            if (!mounted) return;
            const value = decodedText.trim();
            if (value) {
              void stopScanner().then(() => {
                onScan(value);
                onClose();
              });
            }
          },
          () => {
            // Frame scan miss is expected; stay quiet
          }
        );

        if (mounted) {
          setCameraActive(true);
        }
      } catch {
        if (mounted) {
          setCameraError(
            'دسترسی به دوربین در دسترس نیست یا رد شده است. می‌توانید کد بارکد یا DataMatrix را به صورت دستی وارد کنید.'
          );
          setCameraActive(false);
        }
      }
    };

    const stopScanner = async () => {
      const s = scannerRef.current;
      scannerRef.current = null;
      if (s) {
        try {
          if (s.isScanning) {
            await s.stop();
          }
          s.clear();
        } catch {
          // Ignore cleanup race
        }
      }
    };

    const timer = setTimeout(() => {
      void startScanner();
    }, 120);

    return () => {
      mounted = false;
      clearTimeout(timer);
      void stopScanner();
    };
  }, [open, onClose, onScan, readerId]);

  if (!open) return null;

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = manualCode.trim();
    if (!cleaned) return;
    setManualCode('');
    onScan(cleaned);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-xs p-0 sm:p-4 animate-fade-fast"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white shadow-2xl overflow-hidden animate-sheet-up">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
              <ScanLine className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-slate-900 truncate">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
            aria-label="بستن اسکنر"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Camera viewport */}
          <div className="relative w-full h-56 rounded-2xl bg-slate-900 overflow-hidden flex items-center justify-center">
            <div
              id={`anbarify-qr-reader-${readerId}`}
              className="w-full h-full"
            />
            {cameraActive && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="w-56 h-36 rounded-2xl border-2 border-teal-400/90 shadow-[0_0_0_9999px_rgba(15,23,42,0.35)]" />
              </div>
            )}
            {!cameraActive && !cameraError && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-slate-300 text-sm">
                <Camera className="w-7 h-7 animate-pulse text-teal-400" />
                <span>در حال فعال‌سازی دوربین...</span>
              </div>
            )}
            {cameraError && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-5 text-center bg-slate-900 text-slate-200">
                <CameraOff className="w-8 h-8 text-amber-400" />
                <p className="text-xs leading-relaxed text-slate-300">{cameraError}</p>
              </div>
            )}
          </div>

          {/* Manual barcode input */}
          <form onSubmit={handleManualSubmit} className="space-y-2.5">
            <label className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
              <Keyboard className="w-3.5 h-3.5" />
              <span>ورود دستی کد GTIN / DataMatrix / IRC</span>
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                dir="ltr"
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value)}
                placeholder="مثال: 0106260154600124..."
                className="flex-1 h-11 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-500/20 tabular-nums"
              />
              <button
                type="submit"
                className="h-11 px-4 rounded-xl bg-teal-600 text-white text-sm font-medium hover:bg-teal-700 active:scale-[0.98] transition whitespace-nowrap shrink-0 cursor-pointer"
              >
                ثبت کد
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
