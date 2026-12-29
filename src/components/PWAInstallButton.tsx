import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface Props {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<Props> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={`flex items-center justify-center gap-2 rounded-xl bg-teal-600 text-white font-medium hover:bg-teal-700 active:scale-[0.98] transition whitespace-nowrap shrink-0 cursor-pointer ${
          compact ? 'h-10 px-3 text-xs' : 'w-full h-11 px-4 text-sm'
        }`}
      >
        <Download className="w-4 h-4" />
        <span>نصب اپلیکیشن</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`flex items-center justify-center gap-2 rounded-xl border border-teal-200 bg-teal-50 text-teal-800 font-medium hover:bg-teal-100 transition whitespace-nowrap shrink-0 cursor-pointer ${
            compact ? 'h-10 px-3 text-xs' : 'w-full h-11 px-4 text-sm'
          }`}
        >
          <Share className="w-4 h-4" />
          <span>نصب روی iOS</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-fade-fast">
            <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-base font-bold text-slate-900">
                  نصب انباری فای روی آیفون و آیپد
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
                  aria-label="بستن"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <ol className="space-y-2 text-sm text-slate-600 leading-relaxed list-decimal list-inside">
                <li>
                  در مرورگر Safari دکمه <strong className="text-slate-900">Share</strong> را لمس
                  کنید.
                </li>
                <li>
                  گزینه <strong className="text-slate-900">Add to Home Screen</strong> را انتخاب
                  کنید.
                </li>
                <li>
                  روی <strong className="text-slate-900">Add</strong> بزنید تا آیکون انباری فای به
                  صفحه اصلی اضافه شود.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full h-11 rounded-xl bg-teal-600 text-white text-sm font-medium hover:bg-teal-700 transition cursor-pointer"
              >
                متوجه شدم
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
