import React, { useState } from 'react';
import {
  Check,
  Copy,
  KeyRound,
  LogOut,
  Pencil,
  Upload,
  Volume2,
  Bell,
  Shield,
  X,
} from 'lucide-react';
import type {
  QuotaStats,
  ThemeMode,
  UserPreferences,
  UserProfile,
  UserStatus,
} from '../types';
import {
  changeUserPassword,
  logoutUser,
  updateUserProfile,
  mapFirebaseErrorToTurkish,
} from '../services/firestoreService';
import { UserAvatar } from './UserAvatar';
import { MagSafeQuotaBar } from './MagSafeQuotaBar';
import { SpiderManThemeSwitch } from './SpiderManThemeSwitch';

interface ProfileViewProps {
  currentUser: UserProfile;
  theme: ThemeMode;
  onToggleTheme: () => void;
  quotaStats: QuotaStats;
  friendsCount: number;
  threadsCount: number;
  preferences: UserPreferences;
  onUpdatePreferences: (next: UserPreferences) => void;
}

const STATUS_OPTIONS: Array<{ id: UserStatus; label: string; dot: string }> = [
  { id: 'cevrimici', label: 'Çevrimiçi', dot: 'bg-emerald-500' },
  { id: 'oyunda', label: 'Oyunda', dot: 'bg-cyan-400' },
  { id: 'rahatsiz_etme', label: 'Rahatsız Etme', dot: 'bg-rose-500' },
  { id: 'gorunmez', label: 'Görünmez', dot: 'bg-slate-400' },
];

export const ProfileView: React.FC<ProfileViewProps> = ({
  currentUser,
  theme,
  onToggleTheme,
  quotaStats,
  friendsCount,
  threadsCount,
  preferences,
  onUpdatePreferences,
}) => {
  const [copiedTag, setCopiedTag] = useState(false);
  const [editingBio, setEditingBio] = useState(false);
  const [bioInput, setBioInput] = useState(currentUser.bio);
  const [avatarUrlInput, setAvatarUrlInput] = useState(currentUser.avatarUrl);
  const [showAvatarEditor, setShowAvatarEditor] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleCopyUserTag = async () => {
    const full = `${currentUser.username}#${currentUser.tag}`;
    await navigator.clipboard.writeText(full).catch(() => {});
    setCopiedTag(true);
    window.setTimeout(() => setCopiedTag(false), 2500);
  };

  const handleSaveBio = async () => {
    setError(null);
    try {
      await updateUserProfile(currentUser.uid, { bio: bioInput.trim() || 'Vox Hub kullanıcısı' });
      setEditingBio(false);
      setFeedback('Durum yazısı güncellendi.');
    } catch (err) {
      setError(mapFirebaseErrorToTurkish(err));
    }
  };

  const handleSaveAvatarUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await updateUserProfile(currentUser.uid, { avatarUrl: avatarUrlInput.trim() });
      setShowAvatarEditor(false);
      setFeedback('Profil görseli güncellendi.');
    } catch (err) {
      setError(mapFirebaseErrorToTurkish(err));
    }
  };

  const handleCompressedImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = async () => {
        const canvas = document.createElement('canvas');
        canvas.width = 96;
        canvas.height = 96;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, 96, 96);
        const compressed = canvas.toDataURL('image/jpeg', 0.72);
        setAvatarUrlInput(compressed);
        try {
          await updateUserProfile(currentUser.uid, { avatarUrl: compressed });
          setShowAvatarEditor(false);
          setFeedback('Küçültülmüş avatar profilinize kaydedildi.');
        } catch (err) {
          setError(mapFirebaseErrorToTurkish(err));
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (newPw.length < 6) {
      setError('Yeni şifre en az 6 karakter olmalıdır.');
      return;
    }
    try {
      await changeUserPassword(currentPw, newPw);
      setShowPasswordModal(false);
      setCurrentPw('');
      setNewPw('');
      setFeedback('Şifreniz başarıyla değiştirildi.');
    } catch (err) {
      setError(mapFirebaseErrorToTurkish(err));
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <h1 className="font-display text-2xl sm:text-3xl font-bold text-amber-950 dark:text-white">
        Profil & Ayarlar
      </h1>

      {error && (
        <div role="alert" className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-800 dark:text-rose-200">
          {error}
        </div>
      )}
      {feedback && (
        <div role="status" className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-xs text-emerald-800 dark:text-emerald-200">
          {feedback}
        </div>
      )}

      {/* Profile Header Card */}
      <section className="onyx-glass-elevated rounded-3xl p-6 flex flex-col sm:flex-row items-center sm:items-start gap-6">
        <div className="flex flex-col items-center gap-2 shrink-0">
          <UserAvatar
            username={currentUser.username}
            avatarUrl={currentUser.avatarUrl}
            size="xl"
            status={currentUser.status}
            glowRing
          />
          <button
            type="button"
            onClick={() => setShowAvatarEditor((v) => !v)}
            className="text-xs font-semibold text-orange-700 dark:text-emerald-300 hover:underline cursor-pointer"
          >
            Avatarı Düzenle
          </button>
        </div>

        <div className="flex-1 w-full space-y-4 text-center sm:text-left">
          <div>
            <button
              type="button"
              onClick={handleCopyUserTag}
              className="inline-flex items-center gap-2 font-display text-xl sm:text-2xl font-bold text-amber-950 dark:text-white hover:opacity-85 cursor-pointer"
              title="Kullanıcı kodunu kopyala"
            >
              <span>{currentUser.username}</span>
              <span className="font-mono text-base text-orange-700 dark:text-emerald-300">
                #{currentUser.tag}
              </span>
              {copiedTag ? <Check size={16} className="text-emerald-500" /> : <Copy size={15} className="opacity-55" />}
            </button>

            {/* Clickable Bio */}
            {!editingBio ? (
              <button
                type="button"
                onClick={() => {
                  setBioInput(currentUser.bio);
                  setEditingBio(true);
                }}
                className="mt-1.5 flex items-center justify-center sm:justify-start gap-1.5 text-sm text-amber-900/75 dark:text-slate-300 hover:text-amber-950 dark:hover:text-white cursor-pointer mx-auto sm:mx-0"
              >
                <span>{currentUser.bio || 'Durum yazısı ekle...'}</span>
                <Pencil size={13} className="opacity-60" />
              </button>
            ) : (
              <div className="mt-2 flex items-center gap-2 max-w-md mx-auto sm:mx-0">
                <input
                  type="text"
                  value={bioInput}
                  onChange={(e) => setBioInput(e.target.value)}
                  maxLength={90}
                  aria-label="Durum yazısı"
                  className="onyx-input flex-1 h-9 px-3 rounded-xl text-xs"
                />
                <button
                  type="button"
                  onClick={handleSaveBio}
                  className="h-9 px-3 rounded-xl bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
                >
                  Kaydet
                </button>
              </div>
            )}
          </div>

          {/* Status Selector */}
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            {STATUS_OPTIONS.map((opt) => {
              const active = currentUser.status === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateUserProfile(currentUser.uid, { status: opt.id })}
                  className={`h-9 px-3 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
                    active
                      ? 'bg-white dark:bg-slate-800 text-amber-950 dark:text-white shadow-sm border border-amber-950/15 dark:border-white/15'
                      : 'bg-amber-950/5 dark:bg-white/5 text-amber-900/70 dark:text-slate-400'
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full ${opt.dot}`} />
                  {opt.label}
                </button>
              );
            })}
          </div>

          {showAvatarEditor && (
            <form onSubmit={handleSaveAvatarUrl} className="onyx-glass rounded-2xl p-3.5 space-y-2.5 text-left">
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="url"
                  value={avatarUrlInput}
                  onChange={(e) => setAvatarUrlInput(e.target.value)}
                  placeholder="Görsel URL yapıştırın veya dosya seçin..."
                  className="onyx-input flex-1 h-9 px-3 rounded-xl text-xs"
                />
                <button
                  type="submit"
                  className="h-9 px-3.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  URL Kaydet
                </button>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-orange-700 dark:text-cyan-300 cursor-pointer">
                <Upload size={14} />
                <span>Cihazdan Küçük Görsel Seç (Storage kullanmaz)</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleCompressedImageUpload}
                  className="sr-only"
                />
              </label>
            </form>
          )}
        </div>
      </section>

      {/* 3-Column Stats Box */}
      <section className="grid grid-cols-3 gap-3 sm:gap-4">
        <div className="onyx-glass rounded-2xl p-4 text-center">
          <p className="font-mono text-2xl font-bold text-amber-950 dark:text-white">
            {currentUser.roomsJoinedCount || 0}
          </p>
          <p className="text-xs text-amber-900/70 dark:text-slate-400 mt-1">Katılınan Oda</p>
        </div>
        <div className="onyx-glass rounded-2xl p-4 text-center">
          <p className="font-mono text-2xl font-bold text-amber-950 dark:text-white">
            {friendsCount}
          </p>
          <p className="text-xs text-amber-900/70 dark:text-slate-400 mt-1">Arkadaş</p>
        </div>
        <div className="onyx-glass rounded-2xl p-4 text-center">
          <p className="font-mono text-2xl font-bold text-amber-950 dark:text-white">
            {threadsCount}
          </p>
          <p className="text-xs text-amber-900/70 dark:text-slate-400 mt-1">Aktif Sohbet</p>
        </div>
      </section>

      {/* Detailed MagSafe Quota Bar */}
      <MagSafeQuotaBar stats={quotaStats} variant="detailed" />

      {/* Settings List */}
      <section className="onyx-glass rounded-3xl p-5 sm:p-6 space-y-5">
        <h2 className="font-display text-lg font-bold text-amber-950 dark:text-white">
          Görünüm ve Tercihler
        </h2>

        {/* Appearance: Spider-Man Switch */}
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-amber-950/10 dark:border-white/10">
          <div>
            <p className="text-sm font-semibold text-amber-950 dark:text-slate-100">
              Görünüm Teması
            </p>
            <p className="text-xs text-amber-900/65 dark:text-slate-400">
              {theme === 'dark' ? 'Gece Modu (Koyu Füme Cam)' : 'Gündüz Modu (Sıcak Şeftali Cam)'}
            </p>
          </div>
          <SpiderManThemeSwitch theme={theme} onToggle={onToggleTheme} />
        </div>

        {/* Sound Toggle */}
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-amber-950/10 dark:border-white/10">
          <div className="flex items-center gap-3">
            <Volume2 size={18} className="text-amber-900/70 dark:text-slate-300" />
            <div>
              <p className="text-sm font-semibold text-amber-950 dark:text-slate-100">
                Ses Efektleri
              </p>
              <p className="text-xs text-amber-900/65 dark:text-slate-400">
                Bildirim ve etkileşim seslerini aç/kapat
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={preferences.soundEnabled}
            onClick={() =>
              onUpdatePreferences({
                ...preferences,
                soundEnabled: !preferences.soundEnabled,
              })
            }
            className={`w-12 h-7 rounded-full p-1 transition-colors cursor-pointer ${
              preferences.soundEnabled ? 'bg-emerald-600' : 'bg-amber-950/20 dark:bg-white/15'
            }`}
          >
            <span
              className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                preferences.soundEnabled ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Notifications Toggle */}
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-amber-950/10 dark:border-white/10">
          <div className="flex items-center gap-3">
            <Bell size={18} className="text-amber-900/70 dark:text-slate-300" />
            <div>
              <p className="text-sm font-semibold text-amber-950 dark:text-slate-100">
                Uygulama İçi Bildirimler
              </p>
              <p className="text-xs text-amber-900/65 dark:text-slate-400">
                Arkadaşlık istekleri ve oda davetleri
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={preferences.notificationsEnabled}
            onClick={() =>
              onUpdatePreferences({
                ...preferences,
                notificationsEnabled: !preferences.notificationsEnabled,
              })
            }
            className={`w-12 h-7 rounded-full p-1 transition-colors cursor-pointer ${
              preferences.notificationsEnabled
                ? 'bg-emerald-600'
                : 'bg-amber-950/20 dark:bg-white/15'
            }`}
          >
            <span
              className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                preferences.notificationsEnabled ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Room Invite Privacy */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-amber-950/10 dark:border-white/10">
          <div className="flex items-center gap-3">
            <Shield size={18} className="text-amber-900/70 dark:text-slate-300" />
            <div>
              <p className="text-sm font-semibold text-amber-950 dark:text-slate-100">
                Oda Daveti Gizliliği
              </p>
              <p className="text-xs text-amber-900/65 dark:text-slate-400">
                Kimler size doğrudan oda daveti gönderebilir
              </p>
            </div>
          </div>
          <div className="inline-flex p-1 rounded-xl bg-amber-950/8 dark:bg-white/6 self-start">
            <button
              type="button"
              onClick={() =>
                updateUserProfile(currentUser.uid, { privacyAllowRoomInvites: 'everyone' })
              }
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                currentUser.privacyAllowRoomInvites === 'everyone'
                  ? 'bg-white dark:bg-slate-800 text-amber-950 dark:text-white shadow-sm'
                  : 'text-amber-900/70 dark:text-slate-400'
              }`}
            >
              Herkes
            </button>
            <button
              type="button"
              onClick={() =>
                updateUserProfile(currentUser.uid, { privacyAllowRoomInvites: 'friends' })
              }
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                currentUser.privacyAllowRoomInvites === 'friends'
                  ? 'bg-white dark:bg-slate-800 text-amber-950 dark:text-white shadow-sm'
                  : 'text-amber-900/70 dark:text-slate-400'
              }`}
            >
              Sadece Arkadaşlarım
            </button>
          </div>
        </div>

        {/* Password Change & Logout */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
          <button
            type="button"
            onClick={() => setShowPasswordModal(true)}
            className="h-11 px-4 rounded-xl text-sm font-semibold onyx-glass flex items-center justify-center gap-2 hover:brightness-105 cursor-pointer"
          >
            <KeyRound size={16} />
            Şifre Değiştir
          </button>

          <button
            type="button"
            onClick={() => logoutUser(currentUser.uid, currentUser.activeRoomId)}
            className="h-11 px-5 rounded-xl text-sm font-semibold bg-rose-600/90 hover:bg-rose-500 text-white border border-rose-400/30 flex items-center justify-center gap-2 cursor-pointer"
          >
            <LogOut size={16} />
            Çıkış Yap
          </button>
        </div>
      </section>

      {/* Password Modal */}
      {showPasswordModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm"
          onClick={() => setShowPasswordModal(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm onyx-glass-elevated rounded-3xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-amber-950 dark:text-white">
                Şifre Değiştir
              </h2>
              <button
                type="button"
                onClick={() => setShowPasswordModal(false)}
                aria-label="Kapat"
                className="min-w-[34px] min-h-[34px] rounded-xl flex items-center justify-center cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleChangePassword} className="space-y-3">
              <input
                type="password"
                value={currentPw}
                onChange={(e) => setCurrentPw(e.target.value)}
                placeholder="Mevcut şifreniz"
                className="onyx-input w-full h-11 px-3.5 rounded-xl text-sm"
                required
              />
              <input
                type="password"
                value={newPw}
                onChange={(e) => setNewPw(e.target.value)}
                placeholder="Yeni şifre (en az 6 karakter)"
                className="onyx-input w-full h-11 px-3.5 rounded-xl text-sm"
                required
              />
              <button
                type="submit"
                className="w-full h-11 rounded-xl font-semibold text-sm text-white bg-emerald-600 hover:bg-emerald-500 cursor-pointer"
              >
                Şifreyi Güncelle
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
