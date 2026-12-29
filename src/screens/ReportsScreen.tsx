import React, { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import type {
  CategorySalesRow,
  FactorWeightedDueReport,
  LowStockRow,
  NearExpiryRow,
} from '../types/pharmacy';
import { CATEGORY_LABELS } from '../types/pharmacy';
import { api } from '../services/api';
import { exportToExcelCsv, formatCurrency, formatNumber } from '../utils/format';

type ReportTab = 'near-expiry' | 'low-stock' | 'factor-due' | 'category-sales';

export const ReportsScreen: React.FC = () => {
  const [tab, setTab] = useState<ReportTab>('near-expiry');
  const [expiryDays, setExpiryDays] = useState(90);
  const [loading, setLoading] = useState(false);

  const [nearExpiryRows, setNearExpiryRows] = useState<NearExpiryRow[]>([]);
  const [lowStockRows, setLowStockRows] = useState<LowStockRow[]>([]);
  const [factorDue, setFactorDue] = useState<FactorWeightedDueReport | null>(null);
  const [categorySales, setCategorySales] = useState<CategorySalesRow[]>([]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        if (tab === 'near-expiry') {
          const res = await api.nearExpiryReport(expiryDays);
          if (active) setNearExpiryRows(res.rows);
        } else if (tab === 'low-stock') {
          const res = await api.lowStockReport();
          if (active) setLowStockRows(res.rows);
        } else if (tab === 'factor-due') {
          const res = await api.factorDueReport();
          if (active) setFactorDue(res);
        } else {
          const res = await api.salesByCategoryReport();
          if (active) setCategorySales(res.rows);
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [tab, expiryDays]);

  const handleExport = () => {
    if (tab === 'near-expiry') {
      exportToExcelCsv(
        `anbarify-near-expiry-${expiryDays}d`,
        ['کد مجازی', 'نام کالا', 'دسته', 'انبار', 'قفسه', 'موجودی جزء', 'تاریخ انقضا', 'روز مانده', 'ارزش ریالی/تومان'],
        nearExpiryRows.map((r) => [
          r.virtualCode,
          r.nameFa,
          CATEGORY_LABELS[r.category],
          r.warehouseName,
          r.shomarehGhafaseh,
          r.quantityMax,
          r.expirDateJalali,
          r.daysRemaining,
          r.stockValue,
        ])
      );
    } else if (tab === 'low-stock') {
      exportToExcelCsv(
        'anbarify-low-stock',
        ['کد مجازی', 'نام کالا', 'دسته', 'انبار', 'قفسه', 'موجودی فعلی', 'نقطه سفارش', 'کسری'],
        lowStockRows.map((r) => [
          r.virtualCode,
          r.nameFa,
          CATEGORY_LABELS[r.category],
          r.warehouseName,
          r.shomarehGhafaseh,
          r.quantityMax,
          r.reorderPoint,
          r.deficit,
        ])
      );
    } else if (tab === 'factor-due' && factorDue) {
      exportToExcelCsv(
        'anbarify-factor-weighted-due',
        ['شماره فاکتور', 'شرکت پخش', 'تاریخ فاکتور', 'تاریخ سررسید', 'روز تا سررسید', 'مبلغ', 'وزن درصد'],
        factorDue.factors.map((f) => [
          f.factorNumber,
          f.distributorName,
          f.invoiceDateJalali,
          f.dueDateJalali,
          f.daysUntilDue,
          f.totalAmount,
          f.weightPercent,
        ])
      );
    } else if (tab === 'category-sales') {
      exportToExcelCsv(
        'anbarify-sales-by-category',
        ['دسته‌بندی', 'تعداد ردیف', 'تعداد واحد فروش', 'فروش کل', 'جمع حق فنی', 'سهم درصد'],
        categorySales.map((c) => [
          c.categoryLabel,
          c.itemCount,
          c.unitsSold,
          c.grossSales,
          c.technicalFeeTotal,
          c.sharePercent,
        ])
      );
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">گزارش‌گیر انبار</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            گزارش‌های لحظه‌ای با قابلیت دریافت خروجی اکسل (CSV UTF-8)
          </p>
        </div>
        <button
          type="button"
          onClick={handleExport}
          className="h-10 px-3.5 rounded-xl bg-teal-600 text-white text-xs font-semibold flex items-center gap-1.5 hover:bg-teal-700 transition shrink-0 cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>خروجی اکسل</span>
        </button>
      </div>

      {/* Report Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {(
          [
            { id: 'near-expiry', label: 'نزدیک به انقضا' },
            { id: 'low-stock', label: 'کسری / موجودی منفی' },
            { id: 'factor-due', label: 'راس فاکتورهای خرید' },
            { id: 'category-sales', label: 'فروش به تفکیک دسته' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`h-10 px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition cursor-pointer ${
              tab === t.id
                ? 'bg-teal-600 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'near-expiry' && (
        <div className="flex items-center gap-2 text-xs">
          <span className="text-slate-600">بازه بررسی:</span>
          {[30, 60, 90, 180].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setExpiryDays(d)}
              className={`h-8 px-3 rounded-lg font-medium tabular-nums cursor-pointer ${
                expiryDays === d
                  ? 'bg-amber-100 text-amber-900'
                  : 'bg-white border border-slate-200 text-slate-600'
              }`}
            >
              {formatNumber(d)} روز
            </button>
          ))}
        </div>
      )}

      {/* Weighted Due Summary Card */}
      {tab === 'factor-due' && factorDue && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4">
            <p className="text-xs text-slate-500">جمع فاکتورهای باز</p>
            <p className="text-lg font-bold text-slate-900 mt-1 tabular-nums">
              {formatCurrency(factorDue.totalPendingAmount)}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4">
            <p className="text-xs text-slate-500">راس وزنی تا سررسید</p>
            <p className="text-lg font-bold text-teal-700 mt-1 tabular-nums">
              {formatNumber(factorDue.weightedDaysFromBase)} روز
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4">
            <p className="text-xs text-slate-500">تاریخ راس فاکتورها</p>
            <p className="text-lg font-bold text-slate-900 mt-1 tabular-nums">
              {factorDue.weightedDueDateJalali}
            </p>
          </div>
        </div>
      )}

      {/* Report Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
        {loading ? (
          <div className="py-12 text-center text-sm text-slate-500">در حال محاسبه گزارش...</div>
        ) : (
          <div className="overflow-x-auto">
            {tab === 'near-expiry' && (
              <table className="w-full text-right text-sm">
                <thead className="bg-slate-50 text-xs text-slate-600 border-b border-slate-200/80">
                  <tr>
                    <th className="py-3 px-4 font-semibold">نام کالا</th>
                    <th className="py-3 px-3 font-semibold">انبار / قفسه</th>
                    <th className="py-3 px-3 font-semibold">موجودی جزء</th>
                    <th className="py-3 px-3 font-semibold">تاریخ انقضا</th>
                    <th className="py-3 px-3 font-semibold">روز مانده</th>
                    <th className="py-3 px-4 font-semibold">ارزش موجودی</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {nearExpiryRows.map((row) => (
                    <tr key={row.id}>
                      <td className="py-3 px-4 font-semibold text-slate-900 whitespace-nowrap">
                        {row.nameFa}
                      </td>
                      <td className="py-3 px-3 text-xs text-slate-600 whitespace-nowrap">
                        {row.warehouseName} · <span dir="ltr">{row.shomarehGhafaseh}</span>
                      </td>
                      <td className="py-3 px-3 tabular-nums">{formatNumber(row.quantityMax)}</td>
                      <td className="py-3 px-3 tabular-nums text-xs">{row.expirDateJalali}</td>
                      <td
                        className={`py-3 px-3 tabular-nums font-bold ${
                          row.daysRemaining <= 30 ? 'text-rose-600' : 'text-amber-700'
                        }`}
                      >
                        {formatNumber(row.daysRemaining)} روز
                      </td>
                      <td className="py-3 px-4 tabular-nums text-xs font-semibold">
                        {formatCurrency(row.stockValue)}
                      </td>
                    </tr>
                  ))}
                  {nearExpiryRows.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-sm text-slate-500">
                        کالایی در این بازه انقضا یافت نشد.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}

            {tab === 'low-stock' && (
              <table className="w-full text-right text-sm">
                <thead className="bg-slate-50 text-xs text-slate-600 border-b border-slate-200/80">
                  <tr>
                    <th className="py-3 px-4 font-semibold">نام کالا</th>
                    <th className="py-3 px-3 font-semibold">انبار / قفسه</th>
                    <th className="py-3 px-3 font-semibold">موجودی فعلی</th>
                    <th className="py-3 px-3 font-semibold">نقطه سفارش</th>
                    <th className="py-3 px-4 font-semibold">میزان کسری</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {lowStockRows.map((row) => (
                    <tr key={row.id}>
                      <td className="py-3 px-4 font-semibold text-slate-900 whitespace-nowrap">
                        {row.nameFa}
                      </td>
                      <td className="py-3 px-3 text-xs text-slate-600 whitespace-nowrap">
                        {row.warehouseName} · <span dir="ltr">{row.shomarehGhafaseh}</span>
                      </td>
                      <td
                        className={`py-3 px-3 tabular-nums font-bold ${
                          row.isNegative ? 'text-rose-600' : 'text-amber-700'
                        }`}
                      >
                        {formatNumber(row.quantityMax)}
                      </td>
                      <td className="py-3 px-3 tabular-nums">{formatNumber(row.reorderPoint)}</td>
                      <td className="py-3 px-4 tabular-nums font-bold text-slate-900">
                        {formatNumber(row.deficit)}
                      </td>
                    </tr>
                  ))}
                  {lowStockRows.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-sm text-slate-500">
                        کالای کسری یا موجودی منفی وجود ندارد.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}

            {tab === 'factor-due' && factorDue && (
              <table className="w-full text-right text-sm">
                <thead className="bg-slate-50 text-xs text-slate-600 border-b border-slate-200/80">
                  <tr>
                    <th className="py-3 px-4 font-semibold">شماره فاکتور</th>
                    <th className="py-3 px-3 font-semibold">شرکت پخش</th>
                    <th className="py-3 px-3 font-semibold">تاریخ سررسید</th>
                    <th className="py-3 px-3 font-semibold">مانده روز</th>
                    <th className="py-3 px-3 font-semibold">مبلغ</th>
                    <th className="py-3 px-4 font-semibold">وزن</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {factorDue.factors.map((f) => (
                    <tr key={f.factorNumber}>
                      <td className="py-3 px-4 tabular-nums font-semibold" dir="ltr">
                        {f.factorNumber}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">{f.distributorName}</td>
                      <td className="py-3 px-3 tabular-nums text-xs">{f.dueDateJalali}</td>
                      <td className="py-3 px-3 tabular-nums">{formatNumber(f.daysUntilDue)} روز</td>
                      <td className="py-3 px-3 tabular-nums font-semibold">
                        {formatCurrency(f.totalAmount)}
                      </td>
                      <td className="py-3 px-4 tabular-nums text-teal-700 font-semibold">
                        {formatNumber(f.weightPercent)}٪
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {tab === 'category-sales' && (
              <table className="w-full text-right text-sm">
                <thead className="bg-slate-50 text-xs text-slate-600 border-b border-slate-200/80">
                  <tr>
                    <th className="py-3 px-4 font-semibold">دسته‌بندی</th>
                    <th className="py-3 px-3 font-semibold">تعداد واحد</th>
                    <th className="py-3 px-3 font-semibold">فروش اقلام</th>
                    <th className="py-3 px-3 font-semibold">جمع حق فنی</th>
                    <th className="py-3 px-4 font-semibold">سهم فروش</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {categorySales.map((row) => (
                    <tr key={row.category}>
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        {row.categoryLabel}
                      </td>
                      <td className="py-3 px-3 tabular-nums">{formatNumber(row.unitsSold)}</td>
                      <td className="py-3 px-3 tabular-nums font-semibold">
                        {formatCurrency(row.grossSales)}
                      </td>
                      <td className="py-3 px-3 tabular-nums text-teal-700 font-semibold">
                        {formatCurrency(row.technicalFeeTotal)}
                      </td>
                      <td className="py-3 px-4 tabular-nums">{formatNumber(row.sharePercent)}٪</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
