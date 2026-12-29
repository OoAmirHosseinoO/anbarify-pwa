import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  ClipboardCheck,
  LogOut,
  ReceiptText,
  ScanBarcode,
  UserPlus,
} from 'lucide-react';
import type { AppScreen, AuthUser, UserRole } from '../types/pharmacy';
import { ROLE_LABELS } from '../types/pharmacy';
import { api } from '../services/api';
import { APP_VERSION, formatCurrency } from '../utils/format';
import { PWAInstallButton } from '../components/PWAInstallButton';

interface Props {
  user: AuthUser;
  pharmacyName: string;
  otcTechnicalFeePerDrug: number;
  onFeeUpdated: (fee: number) => void;
  onNavigate: (screen: AppScreen) => void;
  onLogout: () => void;
}

export const SettingsScreen: React.FC<Props> = ({
  user,
  pharmacyName,
  otcTechnicalFeePerDrug,
  onFeeUpdated,
  onNavigate,
  onLogout,
}) => {
  const [feeInput, setFeeInput] = useState(String(otcTechnicalFeePerDrug));
  const [savingFee, setSavingFee] = useState(false);
  const [feeMessage, setFeeMessage] = useState<string | null>(null);
  const [staff, setStaff] = useState<AuthUser[]>([]);

  const [newUsername, setNewUsername] = useState('');
  const [newFullName, setNewFullName] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<UserRole>('technician');
  const [staffMessage, setStaffMessage] = useState<string | null>(null);

  useEffect(() => {
    setFeeInput(String(otcTechnicalFeePerDrug));
  }, [otcTechnicalFeePerDrug]);

  useEffect(() => {
    void api
      .getSettings()
      .then((res) => setStaff(res.users))
      .catch(() => {});
  }, []);

  const handleSaveFee = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingFee(true);
    setFeeMessage(null);
    try {
      const res = await api.updateTechnicalFee(Number(feeInput));
      onFeeUpdated(res.otcTechnicalFeePerDrug);
      setFeeMessage('نرخ حق فنی با موفقیت بروزرسانی شد.');
    } catch (err) {
      setFeeMessage(err instanceof Error ? err.message : 'خطا در ذخیره نرخ حق فنی.');
    } finally {
      setSavingFee(false);
    }
  };

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setStaffMessage(null);
    try {
      const res = await api.createStaffUser({
        username: newUsername,
        fullName: newFullName,
        password: newPassword,
        role: newRole,
      });
      setStaff((prev) => [...prev, res.user]);
      setNewUsername('');
      setNewFullName('');
      setNewPassword('');
      setStaffMessage(`کاربر «${res.user.fullName}» ایجاد شد.`);
    } catch (err) {
      setStaffMessage(err instanceof Error ? err.message : 'خطا در افزودن کاربر.');
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-slate-900">تنظیمات و منو</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          مدیریت حساب کاربری، ماژول‌های داروخانه و نصب اپلیکیشن
        </p>
      </div>

      {/* Mobile shortcut list for secondary screens */}
      <div className="lg:hidden bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100 overflow-hidden">
        {(
          [
            { id: 'stocktaking', label: 'انبارگردانی', icon: ClipboardCheck },
            { id: 'invoices', label: 'فاکتورهای خرید', icon: ReceiptText },
            { id: 'reports', label: 'گزارش‌گیر انبار', icon: BarChart3 },
            { id: 'barcode-mapping', label: 'نگاشت بارکد', icon: ScanBarcode },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className="w-full h-13 px-4 flex items-center gap-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
            >
              <Icon className="w-4.5 h-4.5 text-teal-600" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Profile & Version Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-base font-bold text-slate-900">{user.fullName}</p>
            <p className="text-xs text-slate-500 mt-0.5">
              {ROLE_LABELS[user.role]} · {pharmacyName}
            </p>
          </div>
          <span
            className="text-xs font-semibold text-teal-700 bg-teal-50 px-2.5 py-1 rounded-lg tabular-nums shrink-0"
            dir="ltr"
          >
            {APP_VERSION}
          </span>
        </div>

        <div className="pt-3 border-t border-slate-100 space-y-1.5 text-xs text-slate-600">
          <div className="flex justify-between">
            <span>نسخه اپلیکیشن انباری فای</span>
            <span className="font-semibold text-slate-900 tabular-nums" dir="ltr">
              {APP_VERSION}
            </span>
          </div>
          <div className="flex justify-between">
            <span>نحوه ذخیره‌سازی داده</span>
            <span className="font-semibold text-slate-900">فقط API مرکزی (بدون ذخیره محلی)</span>
          </div>
          <div className="flex justify-between">
            <span>حق فنی فعلی OTC</span>
            <span className="font-semibold text-teal-700 tabular-nums">
              {formatCurrency(otcTechnicalFeePerDrug)}
            </span>
          </div>
        </div>

        <PWAInstallButton />
      </div>

      {/* Admin Controls */}
      {user.role === 'admin' && (
        <>
          <form
            onSubmit={handleSaveFee}
            className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3"
          >
            <h2 className="text-sm font-bold text-slate-900">تنظیم تعرفه حق فنی OTC</h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              این مبلغ فقط روی اقلام دسته «دارویی» در فروش آزاد (OTC) اعمال می‌شود و برای مکمل،
              آرایشی، بهداشتی و تجهیزات صفر در نظر گرفته می‌شود.
            </p>
            <div className="flex gap-2">
              <input
                type="number"
                min="0"
                value={feeInput}
                onChange={(e) => setFeeInput(e.target.value)}
                className="flex-1 h-11 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm tabular-nums focus:outline-none focus:border-teal-500 focus:bg-white"
              />
              <button
                type="submit"
                disabled={savingFee}
                className="h-11 px-5 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 disabled:opacity-60 cursor-pointer shrink-0"
              >
                ذخیره
              </button>
            </div>
            {feeMessage && <p className="text-xs text-teal-700 font-medium">{feeMessage}</p>}
          </form>

          <form
            onSubmit={handleAddStaff}
            className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3"
          >
            <div className="flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-teal-600" />
              <h2 className="text-sm font-bold text-slate-900">مدیریت کاربران داروخانه</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                required
                value={newFullName}
                onChange={(e) => setNewFullName(e.target.value)}
                placeholder="نام و نام خانوادگی"
                className="h-11 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm focus:outline-none focus:border-teal-500 focus:bg-white"
              />
              <input
                type="text"
                required
                dir="ltr"
                value={newUsername}
                onChange={(e) => setNewUsername(e.target.value)}
                placeholder="نام کاربری (انگلیسی)"
                className="h-11 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm focus:outline-none focus:border-teal-500 focus:bg-white"
              />
              <input
                type="password"
                required
                minLength={6}
                dir="ltr"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="رمز عبور (حداقل ۶ کاراکتر)"
                className="h-11 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm focus:outline-none focus:border-teal-500 focus:bg-white"
              />
              <select
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as UserRole)}
                className="h-11 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm focus:outline-none focus:border-teal-500 focus:bg-white"
              >
                <option value="technician">نسخه‌پیچ</option>
                <option value="pharmacist">داروساز مسئول</option>
                <option value="admin">مدیر داروخانه</option>
              </select>
            </div>
            <button
              type="submit"
              className="h-10 px-4 rounded-xl bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 cursor-pointer"
            >
              افزودن کاربر
            </button>
            {staffMessage && <p className="text-xs text-teal-700 font-medium">{staffMessage}</p>}

            {staff.length > 0 && (
              <div className="pt-3 border-t border-slate-100 divide-y divide-slate-100">
                {staff.map((u) => (
                  <div key={u.id} className="py-2 flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">{u.fullName}</span>
                    <span className="text-slate-500">
                      <span dir="ltr">{u.username}</span> · {ROLE_LABELS[u.role]}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </form>
        </>
      )}

      {/* Logout */}
      <button
        type="button"
        onClick={onLogout}
        className="w-full h-12 rounded-2xl bg-white border border-rose-200 text-rose-700 text-sm font-semibold flex items-center justify-center gap-2 hover:bg-rose-50 transition cursor-pointer"
      >
        <LogOut className="w-4 h-4" />
        <span>خروج از حساب کاربری</span>
      </button>
    </div>
  );
};
