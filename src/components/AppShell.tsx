import React from 'react';
import {
  BarChart3,
  ClipboardCheck,
  FilePlus2,
  FileText,
  Home,
  Package,
  ReceiptText,
  ScanBarcode,
  Settings,
  Wifi,
  WifiOff,
} from 'lucide-react';
import type { AppScreen, AuthUser } from '../types/pharmacy';
import { formatNumber } from '../utils/format';

interface Props {
  activeScreen: AppScreen;
  onNavigate: (screen: AppScreen) => void;
  pharmacyName: string;
  user: AuthUser;
  isOnline: boolean;
  offlineQueueCount: number;
  syncingQueue: boolean;
  onSyncQueue: () => void;
  children: React.ReactNode;
}

const SIDEBAR_ITEMS: { id: AppScreen; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'داشبورد', icon: Home },
  { id: 'new-prescription', label: 'ثبت نسخه جدید', icon: FilePlus2 },
  { id: 'prescriptions', label: 'لیست نسخه‌ها', icon: FileText },
  { id: 'inventory', label: 'انبار و موجودی', icon: Package },
  { id: 'stocktaking', label: 'انبارگردانی', icon: ClipboardCheck },
  { id: 'invoices', label: 'فاکتورهای خرید', icon: ReceiptText },
  { id: 'reports', label: 'گزارش‌گیر انبار', icon: BarChart3 },
  { id: 'barcode-mapping', label: 'نگاشت بارکد', icon: ScanBarcode },
  { id: 'settings', label: 'تنظیمات', icon: Settings },
];

const MOBILE_TABS: { id: AppScreen; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'خانه', icon: Home },
  { id: 'new-prescription', label: 'نسخه جدید', icon: FilePlus2 },
  { id: 'prescriptions', label: 'نسخه‌ها', icon: FileText },
  { id: 'inventory', label: 'انبار', icon: Package },
  { id: 'settings', label: 'تنظیمات', icon: Settings },
];

export const AppShell: React.FC<Props> = ({
  activeScreen,
  onNavigate,
  pharmacyName,
  user,
  isOnline,
  offlineQueueCount,
  syncingQueue,
  onSyncQueue,
  children,
}) => {
  const showQueueWarning = !isOnline || offlineQueueCount > 0;

  return (
    <div className="min-h-dvh bg-[#F8FAFC] flex">
      {/* Desktop RTL Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-white border-l border-slate-200/80 sticky top-0 h-dvh">
        <div className="px-5 h-16 flex items-center gap-3 border-b border-slate-100">
          <div className="w-9 h-9 rounded-xl bg-teal-600 text-white flex items-center justify-center shrink-0">
            <img src="/icon.svg" alt="لوگو انباری فای" className="w-9 h-9 rounded-xl" />
          </div>
          <div className="min-w-0">
            <span className="block text-base font-bold text-slate-900 truncate">انباری فای</span>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeScreen === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`w-full h-11 px-3 rounded-xl flex items-center gap-3 text-sm font-medium transition cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-teal-50 text-teal-800'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-4.5 h-4.5 shrink-0 ${active ? 'text-teal-600' : 'text-slate-400'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-100 text-xs text-slate-500">
          <p className="font-medium text-slate-700 truncate">{user.fullName}</p>
          <p className="mt-0.5 truncate">{pharmacyName}</p>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Compact Top Status Bar (Pharmacy name, User name, Online/Offline Queue indicator) */}
        <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-4 lg:px-6 flex items-center justify-between gap-3 pt-safe">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="/icon.svg"
              alt="انباری فای"
              className="w-8 h-8 rounded-lg lg:hidden shrink-0"
            />
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900 truncate leading-tight">
                {pharmacyName}
              </p>
              <p className="text-[11px] text-slate-500 truncate leading-tight mt-0.5">
                {user.fullName}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              if (offlineQueueCount > 0 && isOnline) {
                onSyncQueue();
              }
            }}
            className={`min-h-[36px] px-2.5 rounded-xl flex items-center gap-1.5 text-xs font-medium shrink-0 whitespace-nowrap transition ${
              showQueueWarning
                ? 'bg-amber-50 text-amber-800 border border-amber-200/80 cursor-pointer'
                : 'bg-emerald-50 text-emerald-800 border border-emerald-200/70'
            }`}
            title={
              showQueueWarning
                ? 'وضعیت صف آفلاین'
                : 'متصل به سرور مرکزی'
            }
          >
            {showQueueWarning ? (
              <>
                <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                <WifiOff className="w-3.5 h-3.5 shrink-0" />
                <span className="tabular-nums">
                  {syncingQueue
                    ? 'در حال ارسال...'
                    : offlineQueueCount > 0
                    ? `صف آفلاین (${formatNumber(offlineQueueCount)})`
                    : 'آفلاین'}
                </span>
              </>
            ) : (
              <>
                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                <Wifi className="w-3.5 h-3.5 shrink-0" />
                <span>آنلاین</span>
              </>
            )}
          </button>
        </header>

        {/* Scrollable screen canvas */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 lg:px-6 pt-4 pb-24 lg:pb-8">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/80 pb-safe"
        aria-label="منوی اصلی"
      >
        <div className="grid grid-cols-5 h-15 items-center">
          {MOBILE_TABS.map((tab) => {
            const Icon = tab.icon;
            const active =
              activeScreen === tab.id ||
              (tab.id === 'dashboard' &&
                (activeScreen === 'stocktaking' ||
                  activeScreen === 'invoices' ||
                  activeScreen === 'reports' ||
                  activeScreen === 'barcode-mapping'));
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onNavigate(tab.id)}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition cursor-pointer ${
                  active ? 'text-teal-700' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[11px] font-medium whitespace-nowrap">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
