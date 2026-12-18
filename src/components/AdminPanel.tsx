import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Ban,
  CheckCircle2,
  Delete,
  Eye,
  Lock,
  Megaphone,
  Search,
  Sparkles,
  Trash2,
  UserX,
  Users,
  Tv,
  X,
} from 'lucide-react';
import type {
  RoomChatMessage,
  RoomData,
  RoomParticipant,
  SystemAnnouncement,
  ThemeMode,
  UserProfile,
} from '../types';
import { isFirebaseConfigured } from '../firebase';
import {
  adminCleanupEmptyRooms,
  adminCloseRoom,
  adminKickUserFromRoom,
  adminToggleBanUser,
  adminWarnUser,
  sendSystemAnnouncement,
  subscribeAllUsers,
  subscribeAnnouncements,
  subscribeRoomMessages,
  subscribeRoomParticipants,
  subscribeRooms,
  mapFirebaseErrorToTurkish,
} from '../services/firestoreService';
import { verifyAdminPin } from '../utils/onyxLogic';
import { OnyxLogo } from './OnyxLogo';
import { SpiderManThemeSwitch } from './SpiderManThemeSwitch';

interface AdminPanelProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onNavigateHome: () => void;
}

type AdminTab = 'odalar' | 'kullanicilar' | 'duyuru';

export const AdminPanel: React.FC<AdminPanelProps> = ({
  theme,
  onToggleTheme,
  onNavigateHome,
}) => {
  const [pin, setPin] = useState('');
  const [unlocked, setUnlocked] = useState(false);
  const [pinError, setPinError] = useState(false);

  const [tab, setTab] = useState<AdminTab>('odalar');
  const [rooms, setRooms] = useState<RoomData[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [announcements, setAnnouncements] = useState<SystemAnnouncement[]>([]);

  const [userSearch, setUserSearch] = useState('');
  const [announcementText, setAnnouncementText] = useState('');
  const [warnTarget, setWarnTarget] = useState<UserProfile | null>(null);
  const [warnMessage, setWarnMessage] = useState('');
  const [spectateRoom, setSpectateRoom] = useState<RoomData | null>(null);
  const [spectateParticipants, setSpectateParticipants] = useState<RoomParticipant[]>([]);
  const [spectateMessages, setSpectateMessages] = useState<RoomChatMessage[]>([]);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!unlocked) return;
    const unsubRooms = subscribeRooms(setRooms);
    const unsubUsers = subscribeAllUsers(setUsers);
    const unsubAnn = subscribeAnnouncements(setAnnouncements);
    return () => {
      unsubRooms();
      unsubUsers();
      unsubAnn();
    };
  }, [unlocked]);

  useEffect(() => {
    if (!spectateRoom) {
      setSpectateParticipants([]);
      setSpectateMessages([]);
      return;
    }
    const unsubP = subscribeRoomParticipants(spectateRoom.id, setSpectateParticipants);
    const unsubM = subscribeRoomMessages(spectateRoom.id, setSpectateMessages);
    return () => {
      unsubP();
      unsubM();
    };
  }, [spectateRoom]);

  const handlePinInput = (nextPin: string) => {
    const digitsOnly = nextPin.replace(/\D/g, '').slice(0, 4);
    setPin(digitsOnly);
    if (pinError) setPinError(false);

    if (digitsOnly.length === 4) {
      if (verifyAdminPin(digitsOnly)) {
        setUnlocked(true);
        setPinError(false);
      } else {
        setPinError(true);
        window.setTimeout(() => {
          setPin('');
        }, 520);
      }
    }
  };

  useEffect(() => {
    if (unlocked) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) {
        setPin((prev) => {
          const next = (prev + e.key).slice(0, 4);
          if (next.length === 4) {
            if (verifyAdminPin(next)) {
              setUnlocked(true);
              setPinError(false);
            } else {
              setPinError(true);
              window.setTimeout(() => setPin(''), 520);
            }
          }
          return next;
        });
      } else if (e.key === 'Backspace') {
        setPin((prev) => prev.slice(0, -1));
        setPinError(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [unlocked]);

  const handleCloseRoom = async (room: RoomData) => {
    setErrorNotice(null);
    try {
      await adminCloseRoom(room.id);
      if (spectateRoom?.id === room.id) setSpectateRoom(null);
      setStatusNotice(`"${room.name}" odası kalıcı olarak kapatıldı.`);
    } catch (err) {
      setErrorNotice(mapFirebaseErrorToTurkish(err));
    }
  };

  const handleCleanupRooms = async () => {
    setErrorNotice(null);
    try {
      const count = await adminCleanupEmptyRooms();
      setStatusNotice(
        count > 0
          ? `${count} adet boş veya pasif oda temizlendi.`
          : 'Temizlenecek boş veya pasif oda bulunamadı.'
      );
    } catch (err) {
      setErrorNotice(mapFirebaseErrorToTurkish(err));
    }
  };

  const handleSendAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorNotice(null);
    if (!announcementText.trim()) return;
    try {
      await sendSystemAnnouncement(announcementText);
      setAnnouncementText('');
      setStatusNotice('Canlı duyuru tüm aktif kullanıcılara gönderildi.');
    } catch (err) {
      setErrorNotice(mapFirebaseErrorToTurkish(err));
    }
  };

  const handleSendWarning = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!warnTarget || !warnMessage.trim()) return;
    setErrorNotice(null);
    try {
      await adminWarnUser(warnTarget.uid, warnMessage);
      setStatusNotice(`${warnTarget.username} kullanıcısına uyarı gönderildi.`);
      setWarnTarget(null);
      setWarnMessage('');
    } catch (err) {
      setErrorNotice(mapFirebaseErrorToTurkish(err));
    }
  };

  const filteredUsers = users.filter((u) => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      u.username.toLowerCase().includes(q) ||
      u.tag.includes(q) ||
      `${u.username}#${u.tag}`.toLowerCase().includes(q)
    );
  });

  return (
    <div className="onyx-canvas min-h-screen flex flex-col px-4 py-4 sm:px-8 sm:py-6">
      {/* Header */}
      <header className="max-w-6xl w-full mx-auto flex flex-wrap items-center justify-between gap-3 pb-6">
        <div className="flex items-center gap-2.5 min-w-0">
          <OnyxLogo size={32} className="shrink-0" />
          <span className="font-display text-base sm:text-lg font-bold text-amber-950 dark:text-white truncate">
            Vox Hub Yönetim
          </span>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <SpiderManThemeSwitch theme={theme} onToggle={onToggleTheme} size="compact" />
          <button
            type="button"
            onClick={onNavigateHome}
            className="h-9 px-3 rounded-xl text-xs font-semibold onyx-glass flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft size={14} />
            <span className="hidden sm:inline">Ana Uygulama</span>
            <span className="sm:hidden">Çıkış</span>
          </button>
        </div>
      </header>

      {/* PIN LOCK SCREEN */}
      {!unlocked ? (
        <main className="my-auto max-w-sm w-full mx-auto">
          <div
            data-testid="admin-pin-card"
            className={`onyx-glass-elevated rounded-3xl p-6 sm:p-8 text-center space-y-6 transition-all ${
              pinError
                ? 'animate-onyx-shake border-rose-500/70 shadow-[0_0_32px_rgba(244,63,94,0.45)]'
                : ''
            }`}
          >
            <div className="w-12 h-12 rounded-2xl mx-auto bg-amber-950/10 dark:bg-white/10 flex items-center justify-center text-orange-600 dark:text-emerald-400">
              <Lock size={22} />
            </div>

            <div className="space-y-1">
              <h1 className="font-display text-xl font-bold text-amber-950 dark:text-white">
                Yönetici PIN Kilidi
              </h1>
              <p className="text-xs text-amber-900/70 dark:text-slate-400">
                Devam etmek için 4 haneli yönetici PIN kodunu girin.
              </p>
            </div>

            {/* 4 PIN Boxes */}
            <div className="flex items-center justify-center gap-3" aria-label="4 haneli PIN göstergesi">
              {[0, 1, 2, 3].map((idx) => {
                const filled = idx < pin.length;
                return (
                  <div
                    key={idx}
                    className={`w-12 h-14 rounded-2xl flex items-center justify-center font-mono text-xl font-bold border transition-all ${
                      pinError
                        ? 'border-rose-500 bg-rose-500/15 text-rose-500 shadow-[0_0_16px_rgba(244,63,94,0.45)]'
                        : filled
                          ? 'border-emerald-500/70 bg-emerald-500/10 text-amber-950 dark:text-emerald-300'
                          : 'border-amber-950/15 dark:border-white/12 bg-amber-950/5 dark:bg-white/5 text-transparent'
                    }`}
                  >
                    {filled ? '●' : ''}
                  </div>
                );
              })}
            </div>

            {pinError && (
              <p role="alert" className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                Hatalı PIN. Lütfen tekrar deneyin.
              </p>
            )}

            {/* Touch/Click Numeric Keypad */}
            <div className="grid grid-cols-3 gap-2.5">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                <button
                  key={digit}
                  type="button"
                  onClick={() => handlePinInput(pin + digit)}
                  className="h-12 rounded-2xl font-mono text-base font-bold onyx-glass hover:brightness-110 active:scale-95 transition-transform cursor-pointer"
                >
                  {digit}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setPin('');
                  setPinError(false);
                }}
                className="h-12 rounded-2xl text-xs font-semibold onyx-glass hover:brightness-110 cursor-pointer"
              >
                Temizle
              </button>
              <button
                type="button"
                onClick={() => handlePinInput(pin + '0')}
                className="h-12 rounded-2xl font-mono text-base font-bold onyx-glass hover:brightness-110 active:scale-95 transition-transform cursor-pointer"
              >
                0
              </button>
              <button
                type="button"
                aria-label="Son rakamı sil"
                onClick={() => handlePinInput(pin.slice(0, -1))}
                className="h-12 rounded-2xl onyx-glass hover:brightness-110 flex items-center justify-center cursor-pointer"
              >
                <Delete size={17} />
              </button>
            </div>
          </div>
        </main>
      ) : (
        /* UNLOCKED ADMIN CONSOLE */
        <main className="max-w-6xl w-full mx-auto flex-1 space-y-6 pb-10">
          {!isFirebaseConfigured && (
            <div className="rounded-2xl p-4 text-xs bg-amber-500/12 dark:bg-cyan-500/10 border border-amber-600/25 dark:border-cyan-400/25 text-amber-950 dark:text-cyan-100">
              <strong>Firebase Bağlantısı Bekleniyor:</strong> Canlı oda, kullanıcı ve duyuru
              kontrolleri için <code className="font-mono">src/firebase.js</code> dosyasına proje
              bilgilerinizi yapıştırın.
            </div>
          )}

          {/* Tab Navigation */}
          <div
            role="tablist"
            aria-label="Yönetim sekmeleri"
            className="inline-flex p-1 rounded-2xl onyx-glass gap-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'odalar'}
              onClick={() => setTab('odalar')}
              className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                tab === 'odalar'
                  ? 'bg-gradient-to-r from-orange-500 to-amber-500 dark:from-emerald-500 dark:to-cyan-500 text-white shadow-sm'
                  : 'text-amber-950/75 dark:text-slate-300'
              }`}
            >
              <Tv size={14} />
              Odalar ({rooms.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'kullanicilar'}
              onClick={() => setTab('kullanicilar')}
              className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                tab === 'kullanicilar'
                  ? 'bg-gradient-to-r from-orange-500 to-amber-500 dark:from-emerald-500 dark:to-cyan-500 text-white shadow-sm'
                  : 'text-amber-950/75 dark:text-slate-300'
              }`}
            >
              <Users size={14} />
              Kullanıcılar ({users.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'duyuru'}
              onClick={() => setTab('duyuru')}
              className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                tab === 'duyuru'
                  ? 'bg-gradient-to-r from-orange-500 to-amber-500 dark:from-emerald-500 dark:to-cyan-500 text-white shadow-sm'
                  : 'text-amber-950/75 dark:text-slate-300'
              }`}
            >
              <Megaphone size={14} />
              Duyuru & Temizlik
            </button>
          </div>

          {statusNotice && (
            <div role="status" className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-xs text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
              <CheckCircle2 size={15} />
              <span>{statusNotice}</span>
            </div>
          )}

          {errorNotice && (
            <div role="alert" className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-800 dark:text-rose-200">
              {errorNotice}
            </div>
          )}

          {/* TAB 1: ROOMS MODERATION */}
          {tab === 'odalar' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 space-y-3">
                {rooms.length === 0 ? (
                  <div className="onyx-glass rounded-3xl p-8 text-center text-sm text-amber-900/70 dark:text-slate-400">
                    Şu anda aktif hiçbir oda bulunmuyor.
                  </div>
                ) : (
                  rooms.map((room) => (
                    <div
                      key={room.id}
                      className="onyx-glass rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <h2 className="font-display text-base font-bold text-amber-950 dark:text-white truncate">
                          {room.name}
                        </h2>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-amber-900/70 dark:text-slate-400">
                          <span>Kurucu: {room.hostName}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono">{room.participantCount} kişi</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {room.isPrivate
                              ? `Şifreli (${room.password || '—'})`
                              : 'Herkese Açık'}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setSpectateRoom(room)}
                          className="h-9 px-3 rounded-xl text-xs font-semibold onyx-glass flex items-center gap-1.5 cursor-pointer"
                        >
                          <Eye size={14} />
                          Gizli İzle
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCloseRoom(room)}
                          className="h-9 px-3 rounded-xl text-xs font-semibold bg-rose-600 text-white hover:bg-rose-500 flex items-center gap-1.5 cursor-pointer"
                        >
                          <Trash2 size={14} />
                          Odayı Kapat
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Silent Spectator Window */}
              <div className="lg:col-span-5 onyx-glass-elevated rounded-3xl p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-amber-950/10 dark:border-white/10 pb-3">
                  <h2 className="font-display text-base font-bold text-amber-950 dark:text-white">
                    Gizli İzleme Penceresi
                  </h2>
                  {spectateRoom && (
                    <button
                      type="button"
                      onClick={() => setSpectateRoom(null)}
                      aria-label="İzlemeyi kapat"
                      className="cursor-pointer"
                    >
                      <X size={16} />
                    </button>
                  )}
                </div>

                {!spectateRoom ? (
                  <p className="text-xs text-amber-900/65 dark:text-slate-400 py-8 text-center">
                    Katılımcıları ve oda içi canlı sohbeti sessizce görmek için bir odada
                    &ldquo;Gizli İzle&rdquo; butonuna basın.
                  </p>
                ) : (
                  <div className="space-y-4">
                    <div className="text-xs space-y-1">
                      <p className="font-bold text-sm">{spectateRoom.name}</p>
                      <p className="text-amber-900/70 dark:text-slate-400">
                        Mod: {spectateRoom.contentMode} · Katılımcı: {spectateParticipants.length}
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <p className="text-[11px] font-semibold opacity-70">Katılımcılar</p>
                      {spectateParticipants.map((p) => (
                        <div key={p.uid} className="text-xs flex items-center justify-between">
                          <span>
                            {p.username}#{p.tag}
                          </span>
                          <span className="font-mono text-[11px] opacity-65">
                            {p.micOn ? 'Mik Açık' : 'Sessiz'}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="space-y-1.5 max-h-56 overflow-y-auto pt-2 border-t border-amber-950/10 dark:border-white/10">
                      <p className="text-[11px] font-semibold opacity-70">Son Oda Mesajları</p>
                      {spectateMessages.length === 0 ? (
                        <p className="text-xs opacity-60">Oda sohbeti boş.</p>
                      ) : (
                        spectateMessages.map((m) => (
                          <p key={m.id} className="text-xs">
                            <strong className="text-emerald-600 dark:text-emerald-400">
                              {m.senderName}:
                            </strong>{' '}
                            {m.text}
                          </p>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: USERS MODERATION */}
          {tab === 'kullanicilar' && (
            <div className="space-y-4">
              <div className="relative max-w-md">
                <Search
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-amber-900/50 dark:text-slate-400"
                />
                <input
                  type="search"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Kullanıcı adı veya #kod ara..."
                  className="onyx-input w-full h-11 pl-10 pr-4 rounded-xl text-sm"
                />
              </div>

              {filteredUsers.length === 0 ? (
                <div className="onyx-glass rounded-3xl p-8 text-center text-sm text-amber-900/70 dark:text-slate-400">
                  Kayıtlı kullanıcı bulunamadı.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredUsers.map((u) => (
                    <div
                      key={u.uid}
                      className="onyx-glass rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <p className="font-semibold text-sm text-amber-950 dark:text-white">
                          {u.username}
                          <span className="font-mono text-xs opacity-60 ml-1">#{u.tag}</span>
                          {u.banned && (
                            <span className="ml-2 text-xs font-bold text-rose-500">
                              (Banlı)
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-amber-900/65 dark:text-slate-400">
                          Durum: {u.status} · Oda: {u.activeRoomId ? u.activeRoomId : 'Lobide'}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setWarnTarget(u);
                            setWarnMessage('');
                          }}
                          className="h-9 px-3 rounded-xl text-xs font-semibold bg-amber-500/15 text-amber-800 dark:text-amber-300 flex items-center gap-1.5 cursor-pointer"
                        >
                          <AlertTriangle size={13} />
                          Uyar
                        </button>

                        <button
                          type="button"
                          disabled={!u.activeRoomId}
                          onClick={() =>
                            adminKickUserFromRoom(u.uid, u.activeRoomId).then(() =>
                              setStatusNotice(`${u.username} odadan çıkarıldı.`)
                            )
                          }
                          className="h-9 px-3 rounded-xl text-xs font-semibold onyx-glass flex items-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          <UserX size={13} />
                          Odadan At
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            adminToggleBanUser(u.uid, !u.banned).then(() =>
                              setStatusNotice(
                                u.banned
                                  ? `${u.username} banı kaldırıldı.`
                                  : `${u.username} banlandı.`
                              )
                            )
                          }
                          className={`h-9 px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                            u.banned
                              ? 'bg-emerald-600 text-white'
                              : 'bg-rose-600 text-white hover:bg-rose-500'
                          }`}
                        >
                          <Ban size={13} />
                          {u.banned ? 'Banı Kaldır' : 'Banla'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {warnTarget && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm">
                  <div className="w-full max-w-sm onyx-glass-elevated rounded-3xl p-6 space-y-4">
                    <h3 className="font-display text-lg font-bold">
                      {warnTarget.username} Kullanıcısını Uyar
                    </h3>
                    <form onSubmit={handleSendWarning} className="space-y-3">
                      <input
                        type="text"
                        value={warnMessage}
                        onChange={(e) => setWarnMessage(e.target.value)}
                        placeholder="Uyarı mesajını yazın..."
                        className="onyx-input w-full h-11 px-3.5 rounded-xl text-sm"
                        required
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setWarnTarget(null)}
                          className="flex-1 h-10 rounded-xl text-xs font-semibold onyx-glass cursor-pointer"
                        >
                          İptal
                        </button>
                        <button
                          type="submit"
                          className="flex-1 h-10 rounded-xl text-xs font-semibold bg-amber-600 text-white cursor-pointer"
                        >
                          Uyarı Gönder
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: ANNOUNCEMENTS & CLEANUP */}
          {tab === 'duyuru' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <section className="onyx-glass rounded-3xl p-6 space-y-4">
                <h2 className="font-display text-lg font-bold text-amber-950 dark:text-white flex items-center gap-2">
                  <Megaphone size={18} />
                  Canlı Sistem Duyurusu Gönder
                </h2>
                <p className="text-xs text-amber-900/70 dark:text-slate-400">
                  Gönderilen duyuru tüm aktif kullanıcıların ekranının üst kısmında anlık olarak
                  kayan bildirim şeklinde görünür.
                </p>

                <form onSubmit={handleSendAnnouncement} className="space-y-3">
                  <textarea
                    rows={3}
                    value={announcementText}
                    onChange={(e) => setAnnouncementText(e.target.value)}
                    placeholder="Tüm kullanıcılara iletilecek duyuru mesajı..."
                    className="onyx-input w-full p-3.5 rounded-2xl text-sm resize-none"
                    required
                  />
                  <button
                    type="submit"
                    className="h-11 px-5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-orange-600 to-amber-600 dark:from-emerald-600 dark:to-cyan-600 cursor-pointer"
                  >
                    Duyuruyu Yayınla
                  </button>
                </form>

                {announcements.length > 0 && (
                  <div className="pt-3 border-t border-amber-950/10 dark:border-white/10 space-y-2">
                    <p className="text-xs font-semibold opacity-70">Son Duyurular</p>
                    {announcements.slice(0, 4).map((a) => (
                      <div key={a.id} className="text-xs p-2.5 rounded-xl onyx-glass">
                        {a.message}
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="onyx-glass rounded-3xl p-6 space-y-4">
                <h2 className="font-display text-lg font-bold text-amber-950 dark:text-white flex items-center gap-2">
                  <Sparkles size={18} />
                  Boş & Pasif Oda Temizliği
                </h2>
                <p className="text-xs text-amber-900/70 dark:text-slate-400 leading-relaxed">
                  Bağlantısı kopan oturumlardan arta kalan 0 katılımcılı veya 12 saatten uzun
                  süredir pasif olan odaları ve geçici sohbetlerini tek tıkla Firestore&apos;dan
                  kalıcı olarak temizler.
                </p>
                <button
                  type="button"
                  onClick={handleCleanupRooms}
                  className="h-11 px-5 rounded-xl text-sm font-semibold bg-rose-600 hover:bg-rose-500 text-white cursor-pointer"
                >
                  Boş / Pasif Odaları Temizle
                </button>
              </section>
            </div>
          )}
        </main>
      )}
    </div>
  );
};
