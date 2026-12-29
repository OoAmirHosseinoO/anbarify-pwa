import React, { useState } from 'react';
import { Eye, EyeOff, Lock, ShieldCheck, User } from 'lucide-react';
import type { AuthUser } from '../types/pharmacy';
import { api } from '../services/api';
import { APP_VERSION } from '../utils/format';
import { PWAInstallButton } from '../components/PWAInstallButton';

interface Props {
  pharmacyName: string;
  needsSetup: boolean;
  onAuthenticated: (data: { user: AuthUser; token: string; pharmacyName: string }) => void;
}

export const LoginScreen: React.FC<Props> = ({
  pharmacyName,
  needsSetup,
  onAuthenticated,
}) => {
  const [username, setUsername] = useState(needsSetup ? 'admin' : '');
  const [fullName, setFullName] = useState(needsSetup ? 'دکتر مدیر داروخانه' : '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (needsSetup) {
        const res = await api.setupAdmin({ username, fullName, password });
        onAuthenticated(res);
      } else {
        const res = await api.login({ username, password });
        onAuthenticated(res);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ورود ناموفق بود.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[#F8FAFC] flex flex-col items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md space-y-6">
        {/* Brand lockup */}
        <div className="text-center space-y-3">
          <div className="mx-auto w-16 h-16 rounded-2xl bg-teal-600 shadow-lg shadow-teal-600/20 flex items-center justify-center overflow-hidden">
            <img src="/icon.svg" alt="انباری فای" className="w-16 h-16" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">انباری فای</h1>
            <p className="text-sm text-slate-500 mt-1">{pharmacyName}</p>
          </div>
        </div>

        {/* Auth Card */}
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 sm:p-7 space-y-4"
        >
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-slate-900">
              {needsSetup ? 'تنظیم اولیه حساب مدیر' : 'ورود به سیستم داروخانه'}
            </h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              {needsSetup
                ? 'برای راه‌اندازی اولیه انباری فای، یک نام کاربری و رمز عبور برای مدیر داروخانه تعریف کنید.'
                : 'اطلاعات کاربری خود را برای اتصال به سرور مرکزی وارد کنید.'}
            </p>
          </div>

          {needsSetup && (
            <div className="flex items-start gap-2.5 rounded-2xl bg-teal-50 border border-teal-100 p-3 text-xs text-teal-900">
              <ShieldCheck className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                این فرم فقط یک‌بار در اولین اجرا نمایش داده می‌شود و رمز عبور به صورت امن روی سرور
                ذخیره خواهد شد.
              </p>
            </div>
          )}

          <div className="space-y-3.5 pt-1">
            {needsSetup && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  نام و نام خانوادگی
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="دکتر سارا کریمی"
                  className="w-full h-12 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 focus:outline-none focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-500/20"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                نام کاربری
              </label>
              <div className="relative flex items-center">
                <User className="w-4.5 h-4.5 text-slate-400 absolute right-3.5 pointer-events-none" />
                <input
                  type="text"
                  required
                  autoComplete="username"
                  dir="ltr"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="admin"
                  className="w-full h-12 rounded-xl border border-slate-200 bg-slate-50 pr-10 pl-3.5 text-sm text-slate-900 text-left placeholder:text-slate-400 focus:outline-none focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-500/20"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                رمز عبور
              </label>
              <div className="relative flex items-center">
                <Lock className="w-4.5 h-4.5 text-slate-400 absolute right-3.5 pointer-events-none" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={needsSetup ? 6 : 1}
                  autoComplete={needsSetup ? 'new-password' : 'current-password'}
                  dir="ltr"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={needsSetup ? 'حداقل ۶ کاراکتر' : '••••••••'}
                  className="w-full h-12 rounded-xl border border-slate-200 bg-slate-50 pr-10 pl-11 text-sm text-slate-900 text-left placeholder:text-slate-400 focus:outline-none focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-500/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute left-1.5 w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 cursor-pointer"
                  aria-label={showPassword ? 'مخفی کردن رمز' : 'نمایش رمز'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-100 px-3.5 py-2.5 text-xs text-rose-700 font-medium">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full h-12 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 active:scale-[0.99] disabled:opacity-60 transition shadow-sm shadow-teal-600/20 cursor-pointer"
          >
            {loading
              ? 'در حال بررسی...'
              : needsSetup
              ? 'ایجاد حساب مدیر و ورود'
              : 'ورود به انباری فای'}
          </button>

          <PWAInstallButton />
        </form>

        <p className="text-center text-xs text-slate-400 tabular-nums">
          انباری فای (Anbarify) · نسخه {APP_VERSION}
        </p>
      </div>
    </div>
  );
};
