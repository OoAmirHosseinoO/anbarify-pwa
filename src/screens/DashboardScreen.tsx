import React from 'react';
import {
  AlertTriangle,
  BarChart3,
  ChevronLeft,
  ClipboardCheck,
  Clock,
  FilePlus2,
  FileText,
  Package,
  ReceiptText,
  RefreshCw,
} from 'lucide-react';
import type { AppScreen, DashboardSummary } from '../types/pharmacy';
import { PAYMENT_METHOD_LABELS } from '../types/pharmacy';
import { formatCurrency, formatNumber } from '../utils/format';

interface Props {
  summary: DashboardSummary | null;
  loading: boolean;
  isOnline: boolean;
  offlineQueueCount: number;
  onNavigate: (screen: AppScreen) => void;
  onRefresh: () => void;
}

const QUICK_ACTIONS: {
  id: AppScreen;
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  primary?: boolean;
}[] = [
  {
    id: 'new-prescription',
    title: 'ثبت نسخه جدید',
    subtitle: 'فروش آزاد (OTC) و اسکن سریع',
    icon: FilePlus2,
    primary: true,
  },
  {
    id: 'prescriptions',
    title: 'لیست نسخه‌ها',
    subtitle: 'نسخه‌های موبایل و ویندوزی',
    icon: FileText,
  },
  {
    id: 'inventory',
    title: 'انبار و موجودی',
    subtitle: 'فیلتر انبار، قفسه و تاریخ انقضا',
    icon: Package,
  },
  {
    id: 'stocktaking',
    title: 'انبارگردانی',
    subtitle: 'شمارش فیزیکی و ثبت مغایرت',
    icon: ClipboardCheck,
  },
  {
    id: 'invoices',
    title: 'فاکتورها',
    subtitle: 'لیست و ثبت فاکتور خرید جدید',
    icon: ReceiptText,
  },
  {
    id: 'reports',
    title: 'گزارش‌ها',
    subtitle: 'انقضا، کسری، راس فاکتور و اکسل',
    icon: BarChart3,
  },
];

export const DashboardScreen: React.FC<Props> = ({
  summary,
  loading,
  isOnline,
  offlineQueueCount,
  onNavigate,
  onRefresh,
}) => {
  return (
    <div className="space-y-5">
      {/* Header row */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">داشبورد داروخانه</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            خلاصه وضعیت لحظه‌ای موجودی و عملیات روزانه
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="h-10 px-3 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-medium flex items-center gap-1.5 hover:bg-slate-50 transition cursor-pointer shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>بروزرسانی</span>
        </button>
      </div>

      {/* Offline Queue Warning Banner (only shown when offline or queued) */}
      {(!isOnline || offlineQueueCount > 0) && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-amber-900">
                {offlineQueueCount > 0
                  ? `${formatNumber(offlineQueueCount)} عملیات در صف انتظار ارسال`
                  : 'اتصال به سرور مرکزی قطع است'}
              </p>
              <p className="text-xs text-amber-700 mt-0.5">
                داده‌ها در حافظه موقت صفحه نگه داشته می‌شوند و پس از اتصال خودکار ارسال می‌شوند.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Key Metrics Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4">
          <p className="text-xs text-slate-500">فروش امروز</p>
          <p className="text-lg sm:text-xl font-bold text-slate-900 mt-1 tabular-nums">
            {summary ? formatCurrency(summary.todaySalesTotal) : '—'}
          </p>
          <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
            {summary ? `${formatNumber(summary.todaySalesCount)} نسخه ثبت‌شده` : '...'}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4">
          <p className="text-xs text-slate-500">حق فنی امروز (OTC)</p>
          <p className="text-lg sm:text-xl font-bold text-teal-700 mt-1 tabular-nums">
            {summary ? formatCurrency(summary.todayTechnicalFeeTotal) : '—'}
          </p>
          <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
            {summary
              ? `تعرفه هر قلم دارویی: ${formatNumber(summary.otcTechnicalFeePerDrug)}`
              : '...'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('reports')}
          className="text-right bg-white rounded-2xl border border-slate-200/80 p-4 hover:border-amber-300 transition cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-slate-500">نزدیک به انقضا</p>
            <Clock className="w-4 h-4 text-amber-500 shrink-0" />
          </div>
          <p className="text-lg sm:text-xl font-bold text-amber-700 mt-1 tabular-nums">
            {summary ? `${formatNumber(summary.nearExpiryCount)} قلم` : '—'}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">کمتر از ۹۰ روز مانده</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('reports')}
          className="text-right bg-white rounded-2xl border border-slate-200/80 p-4 hover:border-rose-300 transition cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-slate-500">کسری / موجودی منفی</p>
            <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
          </div>
          <p className="text-lg sm:text-xl font-bold text-rose-700 mt-1 tabular-nums">
            {summary ? `${formatNumber(summary.lowOrNegativeStockCount)} قلم` : '—'}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">نیازمند بررسی و سفارش</p>
        </button>
      </div>

      {/* Quick Action Cards */}
      <section className="space-y-3">
        <h2 className="text-sm font-bold text-slate-800">دسترسی سریع</h2>
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
          {QUICK_ACTIONS.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.id}
                type="button"
                onClick={() => onNavigate(action.id)}
                className={`group text-right rounded-2xl p-4 sm:p-5 transition active:scale-[0.98] cursor-pointer flex flex-col justify-between min-h-[116px] ${
                  action.primary
                    ? 'bg-teal-600 text-white shadow-sm shadow-teal-600/20 hover:bg-teal-700'
                    : 'bg-white text-slate-900 border border-slate-200/80 hover:border-teal-300'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                      action.primary
                        ? 'bg-white/15 text-white'
                        : 'bg-teal-50 text-teal-700 group-hover:bg-teal-100'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <ChevronLeft
                    className={`w-4 h-4 ${
                      action.primary ? 'text-white/80' : 'text-slate-300 group-hover:text-teal-600'
                    }`}
                  />
                </div>
                <div className="mt-3">
                  <p className="text-sm font-bold leading-snug">{action.title}</p>
                  <p
                    className={`text-[11px] mt-0.5 leading-snug ${
                      action.primary ? 'text-teal-50' : 'text-slate-500'
                    }`}
                  >
                    {action.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Recent Unified Prescriptions */}
      {summary && summary.recentPrescriptions.length > 0 && (
        <section className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
          <div className="px-4 py-3.5 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">آخرین نسخه‌های ثبت‌شده</h2>
            <button
              type="button"
              onClick={() => onNavigate('prescriptions')}
              className="text-xs font-medium text-teal-700 hover:text-teal-800 flex items-center gap-0.5 cursor-pointer"
            >
              <span>مشاهده همه</span>
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {summary.recentPrescriptions.map((rx) => (
              <button
                key={rx.id}
                type="button"
                onClick={() => onNavigate('prescriptions')}
                className="w-full text-right px-4 py-3 hover:bg-slate-50 transition flex items-center justify-between gap-3 cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">
                    {rx.patientName}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5 tabular-nums">
                    <span dir="ltr">{rx.number}</span>
                    <span aria-hidden="true">·</span>
                    <span>{rx.source === 'windows' ? 'ویندوز' : 'موبایل'}</span>
                    <span aria-hidden="true">·</span>
                    <span>{rx.timeLabel}</span>
                  </p>
                </div>
                <div className="text-left shrink-0">
                  <p className="text-sm font-bold text-slate-900 tabular-nums">
                    {formatCurrency(rx.grandTotal)}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {PAYMENT_METHOD_LABELS[rx.paymentMethod]}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
