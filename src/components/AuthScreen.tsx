import React, { useState } from 'react';
import { Eye, EyeOff, Lock, Mail, User, AlertCircle, Check, ArrowRight } from 'lucide-react';
import type { ThemeMode } from '../types';
import { OnyxLogo } from './OnyxLogo';
import { SpiderManThemeSwitch } from './SpiderManThemeSwitch';
import { isFirebaseConfigured } from '../firebase';
import {
  loginWithEmail,
  registerWithEmail,
  mapFirebaseErrorToTurkish,
} from '../services/firestoreService';
import { buildShareUrl } from '../utils/onyxLogic';

interface AuthScreenProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ theme, onToggleTheme }) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [adminCopied, setAdminCopied] = useState(false);

  const dynamicName =
    mode === 'register'
      ? username.trim()
      : email.includes('@')
        ? email.split('@')[0].trim()
        : '';

  const greetingText = dynamicName ? `Hoş geldin, ${dynamicName}` : 'Hoş geldin';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError('Lütfen e-posta ve şifre alanlarını doldurun.');
      return;
    }

    if (mode === 'register' && username.trim().length < 2) {
      setError('Kullanıcı adı en az 2 karakter olmalıdır.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        await loginWithEmail(email, password);
      } else {
        await registerWithEmail(email, password, username);
      }
    } catch (err) {
      setError(mapFirebaseErrorToTurkish(err));
    } finally {
      setLoading(false);
    }
  };

  const handleCopyAdminLink = async () => {
    const adminUrl = buildShareUrl('/admin-x9k2');
    try {
      await navigator.clipboard.writeText(adminUrl);
    } catch {
      // Fallback copy
      const input = document.createElement('input');
      input.value = adminUrl;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
    }
    setAdminCopied(true);
    window.setTimeout(() => setAdminCopied(false), 3000);
  };

  return (
    <div className="onyx-canvas min-h-screen flex flex-col justify-between px-4 py-4 sm:px-8 sm:py-6">
      {/* Top Bar */}
      <header className="max-w-6xl w-full mx-auto flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 shrink-0">
          <OnyxLogo size={36} />
          <span className="font-display text-lg font-bold tracking-tight text-amber-950 dark:text-slate-100 whitespace-nowrap">
            Vox Hub
          </span>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <SpiderManThemeSwitch theme={theme} onToggle={onToggleTheme} />
        </div>
      </header>

      {/* Main Auth Container */}
      <main className="max-w-5xl w-full mx-auto my-auto py-4 sm:py-8 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-center">
        {/* Left Editorial Intro */}
        <section className="lg:col-span-6 space-y-3 sm:space-y-5 text-center lg:text-left">
          <h1
            className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-amber-950 dark:text-white leading-[1.12]"
            style={{ textWrap: 'balance' }}
          >
            {greetingText}
          </h1>
          <p className="text-sm sm:text-lg text-amber-950/75 dark:text-slate-300 max-w-xl mx-auto lg:mx-0 leading-relaxed">
            Arkadaşlarınla aynı anda video izle, mini oyunlarda rekabet et, sesli ve görüntülü
            sohbet odalarında buluş. Sıfır medya depolamasıyla hızlı, hafif ve doğrudan bağlantı.
          </p>

          <div className="hidden sm:flex flex-wrap items-center justify-center lg:justify-start gap-x-4 gap-y-2 text-xs font-medium text-amber-900/70 dark:text-slate-400">
            <span>Anlık WebRTC Ses & Video</span>
            <span aria-hidden="true">·</span>
            <span>Senkronize YouTube & Oyunlar</span>
            <span aria-hidden="true">·</span>
            <span>Otomatik Temizlenen Odalar</span>
          </div>
        </section>

        {/* Right Smoked Glass Form Card */}
        <section className="lg:col-span-6 w-full max-w-md mx-auto">
          <div className="onyx-glass-elevated rounded-3xl p-5 sm:p-8 space-y-5">
            <div className="flex items-center justify-between gap-4">
              <OnyxLogo size={42} className="hidden lg:block shrink-0" />
              <div
                role="tablist"
                aria-label="Hesap işlemi seçimi"
                className="flex-1 grid grid-cols-2 p-1 rounded-xl bg-amber-950/8 dark:bg-white/6 border border-amber-950/10 dark:border-white/8"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'login'}
                  onClick={() => {
                    setMode('login');
                    setError(null);
                  }}
                  className={`min-h-[40px] px-3 py-2 text-sm font-semibold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                    mode === 'login'
                      ? 'bg-white dark:bg-slate-800/95 text-amber-950 dark:text-white shadow-sm'
                      : 'text-amber-900/70 dark:text-slate-400 hover:text-amber-950 dark:hover:text-slate-200'
                  }`}
                >
                  Giriş Yap
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'register'}
                  onClick={() => {
                    setMode('register');
                    setError(null);
                  }}
                  className={`min-h-[40px] px-3 py-2 text-sm font-semibold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                    mode === 'register'
                      ? 'bg-white dark:bg-slate-800/95 text-amber-950 dark:text-white shadow-sm'
                      : 'text-amber-900/70 dark:text-slate-400 hover:text-amber-950 dark:hover:text-slate-200'
                  }`}
                >
                  Kayıt Ol
                </button>
              </div>
            </div>

            {!isFirebaseConfigured && (
              <div
                role="status"
                className="rounded-2xl p-3.5 text-xs leading-relaxed bg-amber-500/12 dark:bg-cyan-500/10 border border-amber-600/25 dark:border-cyan-400/25 text-amber-950 dark:text-cyan-100"
              >
                <p className="font-semibold mb-1">Firebase Kurulumu Bekleniyor</p>
                <p className="opacity-90">
                  Gerçek giriş ve kayıt için <code className="font-mono">src/firebase.js</code>{' '}
                  dosyasındaki <code className="font-mono">firebaseConfig</code> alanına kendi
                  proje bilgilerinizi yapıştırın.
                </p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {mode === 'register' && (
                <div>
                  <label
                    htmlFor="auth-username"
                    className="block text-xs font-semibold text-amber-950/85 dark:text-slate-300 mb-1.5"
                  >
                    Kullanıcı Adı
                  </label>
                  <div className="relative">
                    <User
                      size={17}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-amber-900/50 dark:text-slate-400 pointer-events-none"
                    />
                    <input
                      id="auth-username"
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="Örn: Kaan"
                      autoComplete="username"
                      className="onyx-input w-full h-11 pl-10 pr-4 rounded-xl text-sm"
                      required
                    />
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="block text-xs font-semibold text-amber-950/85 dark:text-slate-300 mb-1.5"
                >
                  E-posta Adresi
                </label>
                <div className="relative">
                  <Mail
                    size={17}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-amber-900/50 dark:text-slate-400 pointer-events-none"
                  />
                  <input
                    id="auth-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="ornek@eposta.com"
                    autoComplete="email"
                    className="onyx-input w-full h-11 pl-10 pr-4 rounded-xl text-sm"
                    required
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="block text-xs font-semibold text-amber-950/85 dark:text-slate-300 mb-1.5"
                >
                  Şifre
                </label>
                <div className="relative">
                  <Lock
                    size={17}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-amber-900/50 dark:text-slate-400 pointer-events-none"
                  />
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    className="onyx-input w-full h-11 pl-10 pr-11 rounded-xl text-sm"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    aria-label={showPassword ? 'Şifreyi gizle' : 'Şifreyi göster'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-amber-900/60 dark:text-slate-400 hover:text-amber-950 dark:hover:text-white cursor-pointer"
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-500/12 border border-rose-500/30 text-xs text-rose-800 dark:text-rose-200"
                >
                  <AlertCircle size={16} className="shrink-0 mt-0.5 text-rose-500" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full h-12 rounded-xl font-semibold text-sm text-white bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 dark:from-emerald-600 dark:to-cyan-600 dark:hover:from-emerald-500 dark:hover:to-cyan-500 shadow-lg shadow-orange-600/20 dark:shadow-emerald-500/20 flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <span>
                  {loading
                    ? 'İşleniyor...'
                    : mode === 'login'
                      ? 'Giriş Yap'
                      : 'Hesap Oluştur'}
                </span>
                {!loading && <ArrowRight size={16} />}
              </button>
            </form>
          </div>
        </section>
      </main>

      {/* Footer with discreet Admin link */}
      <footer className="max-w-6xl w-full mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 text-xs text-amber-900/55 dark:text-slate-500">
        <span>Vox Hub · Sıfır Medya Depolama Mimarisi</span>
        <div className="flex items-center gap-3">
          {adminCopied && (
            <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
              <Check size={13} />
              Gizli admin bağlantısı panoya kopyalandı
            </span>
          )}
          <button
            type="button"
            onClick={handleCopyAdminLink}
            className="opacity-50 hover:opacity-100 transition-opacity underline-offset-4 hover:underline cursor-pointer px-2 py-1"
            title="Gizli yönetim paneli bağlantısını kopyala"
          >
            Admin
          </button>
        </div>
      </footer>
    </div>
  );
};
