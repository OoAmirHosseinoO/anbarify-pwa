import React, { useMemo, useState } from 'react';
import { MapPin, Search } from 'lucide-react';
import type { DrugItem, Warehouse } from '../types/pharmacy';
import { CATEGORY_LABELS } from '../types/pharmacy';
import { formatCurrency, formatNumber } from '../utils/format';

interface Props {
  drugs: DrugItem[];
  warehouses: Warehouse[];
}

export const InventoryScreen: React.FC<Props> = ({ drugs, warehouses }) => {
  const [selectedWarehouse, setSelectedWarehouse] = useState('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return drugs.filter((d) => {
      if (selectedWarehouse !== 'all' && d.warehouseId !== selectedWarehouse) {
        return false;
      }
      if (!q) return true;
      return (
        d.nameFa.toLowerCase().includes(q) ||
        d.nameEn.toLowerCase().includes(q) ||
        d.virtualCode.toLowerCase().includes(q) ||
        d.genericCode.toLowerCase().includes(q) ||
        d.irc.toLowerCase().includes(q) ||
        d.shomarehGhafaseh.toLowerCase().includes(q)
      );
    });
  }, [drugs, selectedWarehouse, query]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-slate-900">انبار و موجودی</h1>
        <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
          نمایش موجودی جزء (QuantityMax)، کل (QuantityMin)، تاریخ انقضا و شماره قفسه
        </p>
      </div>

      {/* Search + Warehouse Filter (Anbar) */}
      <div className="space-y-3">
        <div className="relative flex items-center">
          <Search className="w-4 h-4 text-slate-400 absolute right-3.5 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="جست‌وجو با نام دارو، کد مجازی، کد ژنریک یا شماره قفسه..."
            className="w-full h-11 rounded-2xl border border-slate-200 bg-white pr-10 pl-3 text-sm focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedWarehouse('all')}
            className={`h-10 px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition cursor-pointer ${
              selectedWarehouse === 'all'
                ? 'bg-teal-600 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            همه انبارها ({formatNumber(drugs.length)})
          </button>
          {warehouses.map((wh) => (
            <button
              key={wh.id}
              type="button"
              onClick={() => setSelectedWarehouse(wh.id)}
              className={`h-10 px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition cursor-pointer ${
                selectedWarehouse === wh.id
                  ? 'bg-teal-600 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {wh.name}
            </button>
          ))}
        </div>
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead className="bg-slate-50 text-slate-600 text-xs border-b border-slate-200/80">
              <tr>
                <th className="py-3 px-4 font-semibold">کالا / کد مجازی</th>
                <th className="py-3 px-3 font-semibold">انبار</th>
                <th className="py-3 px-3 font-semibold">قفسه</th>
                <th className="py-3 px-3 font-semibold">موجودی جزء</th>
                <th className="py-3 px-3 font-semibold">موجودی کل</th>
                <th className="py-3 px-3 font-semibold">تاریخ انقضا</th>
                <th className="py-3 px-4 font-semibold">قیمت واحد</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/70 transition">
                  <td className="py-3 px-4">
                    <p className="font-semibold text-slate-900">{item.nameFa}</p>
                    <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                      <span dir="ltr">{item.virtualCode}</span> · {CATEGORY_LABELS[item.category]} ·{' '}
                      {item.nameEn}
                    </p>
                  </td>
                  <td className="py-3 px-3 text-xs text-slate-700 whitespace-nowrap">
                    {item.warehouseName}
                  </td>
                  <td className="py-3 px-3 text-xs font-semibold text-slate-800 whitespace-nowrap tabular-nums" dir="ltr">
                    {item.shomarehGhafaseh}
                  </td>
                  <td
                    className={`py-3 px-3 font-bold tabular-nums whitespace-nowrap ${
                      item.quantityMax < 0
                        ? 'text-rose-600'
                        : item.quantityMax <= item.reorderPoint
                        ? 'text-amber-600'
                        : 'text-slate-900'
                    }`}
                  >
                    {formatNumber(item.quantityMax)}
                  </td>
                  <td className="py-3 px-3 text-slate-700 tabular-nums whitespace-nowrap">
                    {formatNumber(item.quantityMin)}
                  </td>
                  <td className="py-3 px-3 text-xs text-slate-700 tabular-nums whitespace-nowrap">
                    {item.expirDateJalali}
                  </td>
                  <td className="py-3 px-4 text-xs font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                    {formatCurrency(item.unitPrice)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Cards */}
      <div className="md:hidden space-y-2.5">
        {filtered.map((item) => (
          <div
            key={item.id}
            className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900 leading-snug">{item.nameFa}</p>
                <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  {CATEGORY_LABELS[item.category]} · کد <span dir="ltr">{item.virtualCode}</span> ·{' '}
                  {item.warehouseName}
                </p>
              </div>
              <span
                className="flex items-center gap-1 text-xs font-semibold text-slate-700 bg-slate-100 px-2 py-1 rounded-lg shrink-0 tabular-nums"
                dir="ltr"
              >
                <MapPin className="w-3 h-3 text-teal-600" />
                {item.shomarehGhafaseh}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-xs">
              <div>
                <p className="text-slate-500">موجودی جزء</p>
                <p
                  className={`font-bold text-sm mt-0.5 tabular-nums ${
                    item.quantityMax < 0
                      ? 'text-rose-600'
                      : item.quantityMax <= item.reorderPoint
                      ? 'text-amber-600'
                      : 'text-slate-900'
                  }`}
                >
                  {formatNumber(item.quantityMax)}
                </p>
              </div>
              <div>
                <p className="text-slate-500">موجودی کل</p>
                <p className="font-bold text-sm text-slate-900 mt-0.5 tabular-nums">
                  {formatNumber(item.quantityMin)}
                </p>
              </div>
              <div>
                <p className="text-slate-500">انقضا</p>
                <p className="font-semibold text-slate-800 mt-1 tabular-nums">
                  {item.expirDateJalali}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/80 py-12 text-center text-sm text-slate-500">
          کالایی با این فیلتر پیدا نشد.
        </div>
      )}
    </div>
  );
};
