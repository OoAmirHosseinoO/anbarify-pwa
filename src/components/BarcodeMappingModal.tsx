import React, { useEffect, useState } from 'react';
import { GitMerge, PackagePlus, ScanBarcode, X } from 'lucide-react';
import type { DrugItem, ProductCategory, Warehouse } from '../types/pharmacy';
import { CATEGORY_LABELS } from '../types/pharmacy';
import { api } from '../services/api';

interface Props {
  open: boolean;
  barcode: string;
  drugs: DrugItem[];
  warehouses: Warehouse[];
  onClose: () => void;
  onMapped: (drug: DrugItem) => void;
}

export const BarcodeMappingModal: React.FC<Props> = ({
  open,
  barcode,
  drugs,
  warehouses,
  onClose,
  onMapped,
}) => {
  const [mappingType, setMappingType] = useState<'generic_parent' | 'standalone_brand'>(
    'generic_parent'
  );
  const [targetDrugId, setTargetDrugId] = useState('');
  const [createNewBrand, setCreateNewBrand] = useState(false);
  const [newNameFa, setNewNameFa] = useState('');
  const [newNameEn, setNewNameEn] = useState('');
  const [newCategory, setNewCategory] = useState<ProductCategory>('Supplement');
  const [newWarehouseId, setNewWarehouseId] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newShelf, setNewShelf] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const genericParents = drugs.filter((d) => d.isGenericParent || d.category === 'Pharmaceutical');
  const standaloneItems = drugs.filter((d) => d.category !== 'Pharmaceutical');

  useEffect(() => {
    if (open) {
      setError(null);
      setMappingType('generic_parent');
      setCreateNewBrand(false);
      setTargetDrugId(genericParents[0]?.id ?? '');
      setNewWarehouseId(warehouses[3]?.id ?? warehouses[0]?.id ?? '');
      setNewNameFa('');
      setNewNameEn('');
      setNewPrice('');
      setNewShelf('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, barcode]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const payload =
        mappingType === 'generic_parent'
          ? { barcode, mappingType, targetDrugId }
          : createNewBrand
          ? {
              barcode,
              mappingType,
              newBrand: {
                nameFa: newNameFa,
                nameEn: newNameEn,
                category: newCategory,
                warehouseId: newWarehouseId,
                unitPrice: Number(newPrice || 0),
                shomarehGhafaseh: newShelf,
              },
            }
          : { barcode, mappingType, targetDrugId };

      const res = await api.mapBarcode(payload);
      onMapped(res.drug);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ثبت نگاشت بارکد ناموفق بود.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-xs p-0 sm:p-4 animate-fade-fast"
      role="dialog"
      aria-modal="true"
      aria-label="نگاشت بارکد ناشناس"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full sm:max-w-lg max-h-[90dvh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-white shadow-2xl overflow-hidden animate-sheet-up"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
              <ScanBarcode className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-bold text-slate-900 truncate">
                بارکد ناشناس در سیستم
              </h3>
              <p className="text-xs text-slate-500 tabular-nums truncate" dir="ltr">
                {barcode}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
            aria-label="بستن"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          <p className="text-sm text-slate-600 leading-relaxed">
            این بارکد هنوز به هیچ کالایی متصل نیست. مشخص کنید برای تجمیع موجودی به{' '}
            <strong className="text-slate-900">داروی ژنریک مادر</strong> متصل شود یا به‌عنوان{' '}
            <strong className="text-slate-900">برند مستقل</strong> ثبت گردد.
          </p>

          <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-slate-100">
            <button
              type="button"
              onClick={() => {
                setMappingType('generic_parent');
                setTargetDrugId(genericParents[0]?.id ?? '');
                setCreateNewBrand(false);
              }}
              className={`min-h-[44px] rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                mappingType === 'generic_parent'
                  ? 'bg-white text-teal-800 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <GitMerge className="w-4 h-4" />
              <span>داروی ژنریک مادر</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMappingType('standalone_brand');
                setTargetDrugId(standaloneItems[0]?.id ?? '');
              }}
              className={`min-h-[44px] rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                mappingType === 'standalone_brand'
                  ? 'bg-white text-teal-800 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <PackagePlus className="w-4 h-4" />
              <span>برند مستقل</span>
            </button>
          </div>

          {mappingType === 'generic_parent' ? (
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-700">
                انتخاب داروی ژنریک مادر (برای تجمیع موجودی)
              </label>
              <select
                value={targetDrugId}
                onChange={(e) => setTargetDrugId(e.target.value)}
                className="w-full h-11 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 focus:outline-none focus:border-teal-500 focus:bg-white"
              >
                {genericParents.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.nameFa} — کد ژنریک {d.genericCode}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center gap-3 text-xs font-medium">
                <button
                  type="button"
                  onClick={() => setCreateNewBrand(false)}
                  className={`py-1.5 border-b-2 transition cursor-pointer ${
                    !createNewBrand
                      ? 'border-teal-600 text-teal-700'
                      : 'border-transparent text-slate-500'
                  }`}
                >
                  اتصال به برند موجود
                </button>
                <button
                  type="button"
                  onClick={() => setCreateNewBrand(true)}
                  className={`py-1.5 border-b-2 transition cursor-pointer ${
                    createNewBrand
                      ? 'border-teal-600 text-teal-700'
                      : 'border-transparent text-slate-500'
                  }`}
                >
                  تعریف برند مستقل جدید
                </button>
              </div>

              {!createNewBrand ? (
                <select
                  value={targetDrugId}
                  onChange={(e) => setTargetDrugId(e.target.value)}
                  className="w-full h-11 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 focus:outline-none focus:border-teal-500 focus:bg-white"
                >
                  {standaloneItems.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.nameFa} ({CATEGORY_LABELS[d.category]})
                    </option>
                  ))}
                </select>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      نام فارسی محصول
                    </label>
                    <input
                      type="text"
                      required
                      value={newNameFa}
                      onChange={(e) => setNewNameFa(e.target.value)}
                      placeholder="مثلاً: مکمل منیزیم B6 برند..."
                      className="w-full h-11 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm focus:outline-none focus:border-teal-500 focus:bg-white"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      نام انگلیسی (اختیاری)
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={newNameEn}
                      onChange={(e) => setNewNameEn(e.target.value)}
                      placeholder="Magnesium B6..."
                      className="w-full h-11 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm focus:outline-none focus:border-teal-500 focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      دسته‌بندی
                    </label>
                    <select
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value as ProductCategory)}
                      className="w-full h-11 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm focus:outline-none focus:border-teal-500 focus:bg-white"
                    >
                      <option value="Supplement">مکمل</option>
                      <option value="Cosmetic">آرایشی</option>
                      <option value="Hygiene">بهداشتی</option>
                      <option value="Equipment">تجهیزات</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">انبار</label>
                    <select
                      value={newWarehouseId}
                      onChange={(e) => setNewWarehouseId(e.target.value)}
                      className="w-full h-11 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm focus:outline-none focus:border-teal-500 focus:bg-white"
                    >
                      {warehouses.map((w) => (
                        <option key={w.id} value={w.id}>
                          {w.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      قیمت واحد (تومان)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={newPrice}
                      onChange={(e) => setNewPrice(e.target.value)}
                      placeholder="150000"
                      className="w-full h-11 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm tabular-nums focus:outline-none focus:border-teal-500 focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      شماره قفسه
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={newShelf}
                      onChange={(e) => setNewShelf(e.target.value)}
                      placeholder="S-12"
                      className="w-full h-11 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm focus:outline-none focus:border-teal-500 focus:bg-white"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {error && (
            <p className="text-xs text-rose-700 bg-rose-50 rounded-xl px-3 py-2.5">{error}</p>
          )}
        </div>

        <div className="px-5 py-4 border-t border-slate-100 bg-slate-50/70 flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="h-11 px-4 rounded-xl border border-slate-200 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 cursor-pointer"
          >
            انصراف
          </button>
          <button
            type="submit"
            disabled={saving}
            className="flex-1 h-11 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 disabled:opacity-60 transition cursor-pointer"
          >
            {saving ? 'در حال ثبت...' : 'ذخیره نگاشت بارکد'}
          </button>
        </div>
      </form>
    </div>
  );
};
