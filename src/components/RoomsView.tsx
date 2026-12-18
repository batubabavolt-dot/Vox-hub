import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Plus,
  Search,
  Lock,
  Globe,
  Users,
  Youtube,
  Gamepad2,
  MonitorUp,
  Mic,
  MicOff,
  Video,
  VideoOff,
  SwitchCamera,
  MessageSquare,
  LogOut,
  Link2,
  Check,
  Send,
  X,
  Sparkles,
  Film,
} from 'lucide-react';
import type {
  GameType,
  RoomChatMessage,
  RoomContentMode,
  RoomData,
  RoomParticipant,
  ThemeMode,
  UserProfile,
  VideoSource,
} from '../types';
import {
  createRoom,
  joinRoom,
  leaveRoom,
  subscribeRoom,
  subscribeRoomMessages,
  subscribeRoomParticipants,
  sendRoomMessage,
  updateParticipantMedia,
  updateRoomContent,
  mapFirebaseErrorToTurkish,
} from '../services/firestoreService';
import { WebRTCRoomSession, type PeerStreamEntry } from '../services/webrtcService';
import { buildShareUrl } from '../utils/onyxLogic';
import { buildVideoEmbedUrl, type VideoSearchResult } from '../utils/videoSearchLogic';
import { MiniGamesStage } from './MiniGamesStage';
import { PlatformsDrawer } from './PlatformsDrawer';
import { OnyxLogo } from './OnyxLogo';
import { SpiderManThemeSwitch } from './SpiderManThemeSwitch';
import { UserAvatar } from './UserAvatar';

interface RoomsViewProps {
  currentUser: UserProfile;
  rooms: RoomData[];
  activeRoomId: string | null;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onEnterRoom: (roomId: string) => void;
  onExitRoom: () => void;
}

export const RoomsView: React.FC<RoomsViewProps> = ({
  currentUser,
  rooms,
  activeRoomId,
  theme,
  onToggleTheme,
  onEnterRoom,
  onExitRoom,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newRoomName, setNewRoomName] = useState('');
  const [newRoomPrivate, setNewRoomPrivate] = useState(false);
  const [newRoomPassword, setNewRoomPassword] = useState('');
  const [joinTargetRoom, setJoinTargetRoom] = useState<RoomData | null>(null);
  const [joinPassword, setJoinPassword] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const filteredRooms = rooms.filter(
    (r) =>
      r.name.toLowerCase().includes(searchQuery.trim().toLowerCase()) ||
      r.hostName.toLowerCase().includes(searchQuery.trim().toLowerCase())
  );

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError(null);
    if (newRoomName.trim().length < 2) {
      setActionError('Oda adı en az 2 karakter olmalıdır.');
      return;
    }
    if (newRoomPrivate && newRoomPassword.trim().length < 3) {
      setActionError('Şifreli oda için en az 3 karakterli şifre belirleyin.');
      return;
    }
    setBusy(true);
    try {
      const created = await createRoom({
        name: newRoomName,
        isPrivate: newRoomPrivate,
        password: newRoomPassword,
        host: currentUser,
      });
      setShowCreateModal(false);
      setNewRoomName('');
      setNewRoomPassword('');
      setNewRoomPrivate(false);
      onEnterRoom(created.id);
    } catch (err) {
      setActionError(mapFirebaseErrorToTurkish(err));
    } finally {
      setBusy(false);
    }
  };

  const handleJoinRoom = async (room: RoomData, password?: string) => {
    setActionError(null);
    if (room.isPrivate && !password) {
      setJoinTargetRoom(room);
      setJoinPassword('');
      return;
    }
    setBusy(true);
    try {
      await joinRoom(room.id, currentUser, password);
      setJoinTargetRoom(null);
      setJoinPassword('');
      onEnterRoom(room.id);
    } catch (err) {
      setActionError(mapFirebaseErrorToTurkish(err));
    } finally {
      setBusy(false);
    }
  };

  if (activeRoomId) {
    return (
      <ActiveRoomStage
        roomId={activeRoomId}
        currentUser={currentUser}
        theme={theme}
        onToggleTheme={onToggleTheme}
        onLeft={onExitRoom}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-amber-950 dark:text-white">
            Odalar
          </h1>
          <p className="text-sm text-amber-900/70 dark:text-slate-400 mt-0.5">
            Son kişi ayrıldığında oda ve sohbeti otomatik olarak silinir.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setActionError(null);
            setShowCreateModal(true);
          }}
          className="h-11 px-5 rounded-xl font-semibold text-sm text-white bg-gradient-to-r from-orange-600 to-amber-600 dark:from-emerald-600 dark:to-cyan-600 shadow-lg flex items-center justify-center gap-2 hover:brightness-105 cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus size={18} />
          Oda Kur
        </button>
      </div>

      <div className="relative max-w-md">
        <Search
          size={17}
          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-amber-900/50 dark:text-slate-400 pointer-events-none"
        />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Oda adı veya kurucu ara..."
          aria-label="Oda ara"
          className="onyx-input w-full h-11 pl-10 pr-4 rounded-xl text-sm"
        />
      </div>

      {actionError && !showCreateModal && !joinTargetRoom && (
        <div role="alert" className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-800 dark:text-rose-200">
          {actionError}
        </div>
      )}

      {/* Room Cards or Empty State */}
      {filteredRooms.length === 0 ? (
        <div className="onyx-glass rounded-3xl p-10 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl mx-auto bg-amber-950/8 dark:bg-white/6 flex items-center justify-center text-amber-900/65 dark:text-emerald-300">
            <Users size={22} />
          </div>
          <div className="space-y-1">
            <h2 className="font-display text-lg font-bold text-amber-950 dark:text-white">
              {searchQuery.trim() ? 'Aramanızla eşleşen oda bulunamadı' : 'Şu anda aktif bir oda yok'}
            </h2>
            <p className="text-sm text-amber-900/70 dark:text-slate-400 max-w-md mx-auto">
              Yeni bir izleme veya oyun odası kurup davet bağlantısını arkadaşlarınla paylaşabilirsin.
            </p>
          </div>
          {!searchQuery.trim() && (
            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="h-11 px-5 rounded-xl font-semibold text-sm text-white bg-gradient-to-r from-orange-600 to-amber-600 dark:from-emerald-600 dark:to-cyan-600 inline-flex items-center gap-2 cursor-pointer"
            >
              <Plus size={16} />
              İlk Odayı Kur
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredRooms.map((room) => (
            <article
              key={room.id}
              className="onyx-glass rounded-2xl p-5 flex flex-col justify-between gap-4 transition-transform hover:-translate-y-0.5"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-display text-lg font-bold text-amber-950 dark:text-white truncate">
                    {room.name}
                  </h3>
                  {room.isPrivate ? (
                    <Lock size={16} aria-label="Şifreli oda" className="shrink-0 text-amber-600 dark:text-amber-400 mt-1" />
                  ) : (
                    <Globe size={16} aria-label="Herkese açık oda" className="shrink-0 text-emerald-600 dark:text-emerald-400 mt-1" />
                  )}
                </div>

                <div className="flex items-center gap-2 text-xs text-amber-900/70 dark:text-slate-400">
                  <span>Kurucu: {room.hostName}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">{room.participantCount} kişi</span>
                </div>
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={() => handleJoinRoom(room)}
                className="w-full h-10 rounded-xl font-semibold text-sm bg-amber-950/10 dark:bg-white/10 hover:bg-orange-600 hover:text-white dark:hover:bg-emerald-600 text-amber-950 dark:text-slate-100 transition-colors cursor-pointer"
              >
                Odaya Katıl
              </button>
            </article>
          ))}
        </div>
      )}

      {/* Create Room Modal */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm"
          onClick={() => setShowCreateModal(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-room-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md onyx-glass-elevated rounded-3xl p-6 space-y-5"
          >
            <div className="flex items-center justify-between">
              <h2 id="create-room-title" className="font-display text-xl font-bold text-amber-950 dark:text-white">
                Yeni Oda Kur
              </h2>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                aria-label="Kapat"
                className="min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateRoom} className="space-y-4">
              <div>
                <label htmlFor="new-room-name" className="block text-xs font-semibold mb-1.5 text-amber-950/80 dark:text-slate-300">
                  Oda Adı
                </label>
                <input
                  id="new-room-name"
                  type="text"
                  value={newRoomName}
                  onChange={(e) => setNewRoomName(e.target.value)}
                  placeholder="Örn: Gece Sineması"
                  className="onyx-input w-full h-11 px-3.5 rounded-xl text-sm"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-amber-950/8 dark:bg-white/6">
                <button
                  type="button"
                  onClick={() => setNewRoomPrivate(false)}
                  className={`h-10 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                    !newRoomPrivate
                      ? 'bg-white dark:bg-slate-800 text-amber-950 dark:text-white shadow-sm'
                      : 'text-amber-900/70 dark:text-slate-400'
                  }`}
                >
                  <Globe size={14} />
                  Herkese Açık
                </button>
                <button
                  type="button"
                  onClick={() => setNewRoomPrivate(true)}
                  className={`h-10 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                    newRoomPrivate
                      ? 'bg-white dark:bg-slate-800 text-amber-950 dark:text-white shadow-sm'
                      : 'text-amber-900/70 dark:text-slate-400'
                  }`}
                >
                  <Lock size={14} />
                  Şifreli
                </button>
              </div>

              {newRoomPrivate && (
                <div>
                  <label htmlFor="new-room-pass" className="block text-xs font-semibold mb-1.5 text-amber-950/80 dark:text-slate-300">
                    Oda Şifresi
                  </label>
                  <input
                    id="new-room-pass"
                    type="password"
                    value={newRoomPassword}
                    onChange={(e) => setNewRoomPassword(e.target.value)}
                    placeholder="En az 3 karakter"
                    className="onyx-input w-full h-11 px-3.5 rounded-xl text-sm"
                    required
                  />
                </div>
              )}

              {actionError && (
                <p role="alert" className="text-xs text-rose-600 dark:text-rose-300">
                  {actionError}
                </p>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full h-11 rounded-xl font-semibold text-sm text-white bg-gradient-to-r from-orange-600 to-amber-600 dark:from-emerald-600 dark:to-cyan-600 cursor-pointer disabled:opacity-60"
              >
                {busy ? 'Kuruluyor...' : 'Başlat'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Password Prompt Modal */}
      {joinTargetRoom && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm"
          onClick={() => setJoinTargetRoom(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm onyx-glass-elevated rounded-3xl p-6 space-y-4"
          >
            <h2 className="font-display text-lg font-bold text-amber-950 dark:text-white">
              {joinTargetRoom.name} — Şifre Gerekli
            </h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleJoinRoom(joinTargetRoom, joinPassword);
              }}
              className="space-y-3"
            >
              <input
                type="password"
                value={joinPassword}
                onChange={(e) => setJoinPassword(e.target.value)}
                placeholder="Oda şifresini girin"
                aria-label="Oda şifresi"
                className="onyx-input w-full h-11 px-3.5 rounded-xl text-sm"
                required
              />
              {actionError && (
                <p role="alert" className="text-xs text-rose-600 dark:text-rose-300">
                  {actionError}
                </p>
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setJoinTargetRoom(null)}
                  className="flex-1 h-10 rounded-xl text-sm font-semibold bg-amber-950/10 dark:bg-white/10 cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="flex-1 h-10 rounded-xl text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-500 cursor-pointer"
                >
                  Katıl
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

// ==========================================
// ACTIVE ROOM STAGE (CINEMATIC CLEAN LAYOUT)
// ==========================================

interface ActiveRoomStageProps {
  roomId: string;
  currentUser: UserProfile;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onLeft: () => void;
}

const ActiveRoomStage: React.FC<ActiveRoomStageProps> = ({
  roomId,
  currentUser,
  theme,
  onToggleTheme,
  onLeft,
}) => {
  const [room, setRoom] = useState<RoomData | null>(null);
  const [participants, setParticipants] = useState<RoomParticipant[]>([]);
  const [messages, setMessages] = useState<RoomChatMessage[]>([]);
  const [chatOpen, setChatOpen] = useState(false);
  const [platformsOpen, setPlatformsOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [micOn, setMicOn] = useState(false);
  const [camOn, setCamOn] = useState(false);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [screenActive, setScreenActive] = useState(false);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [remoteStreams, setRemoteStreams] = useState<PeerStreamEntry[]>([]);

  const webrtcRef = useRef<WebRTCRoomSession | null>(null);
  const screenVideoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const unsubRoom = subscribeRoom(roomId, (r) => {
      if (!r) {
        onLeft();
        return;
      }
      setRoom(r);
    });
    const unsubParts = subscribeRoomParticipants(roomId, setParticipants);
    const unsubMsgs = subscribeRoomMessages(roomId, setMessages);

    const session = new WebRTCRoomSession(roomId, currentUser.uid, setRemoteStreams);
    session.startSignaling();
    webrtcRef.current = session;

    const handleBeforeUnload = () => {
      leaveRoom(roomId, currentUser.uid).catch(() => {});
    };
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      unsubRoom();
      unsubParts();
      unsubMsgs();
      session.destroy();
      setLocalStream(null);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [roomId, currentUser.uid, onLeft]);

  useEffect(() => {
    if (webrtcRef.current && participants.length > 0) {
      webrtcRef.current.connectToPeers(participants.map((p) => p.uid)).catch(() => {});
    }
  }, [participants]);

  const displayParticipants = useMemo<RoomParticipant[]>(() => {
    const hasSelf = participants.some((p) => p.uid === currentUser.uid);
    if (hasSelf) return participants;
    return [
      {
        uid: currentUser.uid,
        username: currentUser.username,
        tag: currentUser.tag,
        avatarUrl: currentUser.avatarUrl,
        micOn,
        camOn,
        joinedAt: Date.now(),
      },
      ...participants,
    ];
  }, [participants, currentUser.uid, currentUser.username, currentUser.tag, currentUser.avatarUrl, micOn, camOn]);

  const handleLeave = async () => {
    webrtcRef.current?.destroy();
    setLocalStream(null);
    await leaveRoom(roomId, currentUser.uid).catch(() => {});
    onLeft();
  };

  const handleCopyInvite = async () => {
    const url = buildShareUrl(`/?room=${roomId}`);
    await navigator.clipboard.writeText(url).catch(() => {});
    setCopiedInvite(true);
    window.setTimeout(() => setCopiedInvite(false), 2500);
  };

  const handleToggleMedia = async (nextMic: boolean, nextCam: boolean) => {
    setMediaError(null);
    try {
      const stream = await webrtcRef.current?.setMediaState(nextMic, nextCam);
      setMicOn(nextMic);
      setCamOn(nextCam);
      setLocalStream(nextCam && stream ? stream : null);
      await updateParticipantMedia(roomId, currentUser.uid, {
        micOn: nextMic,
        camOn: nextCam,
      });
    } catch (err) {
      setMediaError(
        err instanceof Error ? err.message : 'Mikrofon veya kamera açılamadı.'
      );
    }
  };

  const handleFlipCamera = async () => {
    setMediaError(null);
    if (!camOn) {
      await handleToggleMedia(micOn, true);
      return;
    }
    try {
      const flippedStream = await webrtcRef.current?.flipCamera(micOn, camOn);
      if (flippedStream) {
        setLocalStream(flippedStream);
      }
    } catch (err) {
      setMediaError(
        err instanceof Error ? err.message : 'Kamera yönü değiştirilemedi.'
      );
    }
  };

  const handleContentMode = async (mode: RoomContentMode) => {
    await updateRoomContent(roomId, { contentMode: mode });
  };

  const handleSelectVideo = async (video: VideoSearchResult) => {
    await updateRoomContent(roomId, {
      contentMode: 'youtube',
      videoSource: video.source,
      videoId: video.id,
      videoTitle: video.title,
      youtubeId: video.source === 'youtube' ? video.id : '',
    });
  };

  const handleStartScreenShare = async () => {
    setMediaError(null);
    try {
      const stream = await webrtcRef.current?.startScreenShare();
      if (stream && screenVideoRef.current) {
        screenVideoRef.current.srcObject = stream;
      }
      setScreenActive(true);
      await updateRoomContent(roomId, { contentMode: 'ekran' });
    } catch (err) {
      setMediaError(
        err instanceof Error ? err.message : 'Ekran paylaşımı başlatılamadı.'
      );
    }
  };

  const handleStopScreenShare = () => {
    webrtcRef.current?.stopScreenShare();
    if (screenVideoRef.current) screenVideoRef.current.srcObject = null;
    setScreenActive(false);
  };

  const handleSendRoomChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    const text = chatInput;
    setChatInput('');
    await sendRoomMessage(roomId, currentUser.uid, currentUser.username, text);
  };

  if (!room) {
    return (
      <div className="onyx-glass rounded-3xl p-8 text-center text-sm text-amber-950/75 dark:text-slate-300">
        Oda sahnesi yükleniyor...
      </div>
    );
  }

  const syncedSource: VideoSource = room.videoSource || 'youtube';
  const syncedVideoId = room.videoId || room.youtubeId || '';
  const embedUrl = syncedVideoId ? buildVideoEmbedUrl(syncedSource, syncedVideoId) : '';

  return (
    <div className="flex flex-col gap-2.5 sm:gap-3 pb-2">
      {/* 1. Slim Unified Top Bar */}
      <header className="onyx-glass rounded-2xl px-2.5 sm:px-3.5 py-1.5 flex items-center justify-between gap-2 min-h-[44px]">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex items-center gap-1.5 shrink-0">
            <OnyxLogo size={24} />
            <span className="font-display text-xs sm:text-sm font-bold tracking-tight text-amber-950 dark:text-white hidden sm:inline">
              Vox Hub
            </span>
          </div>

          <span className="text-amber-950/20 dark:text-white/15 hidden sm:inline" aria-hidden="true">
            /
          </span>

          <div className="flex items-center gap-1.5 min-w-0">
            <h1 className="font-display text-xs sm:text-sm font-bold text-amber-950 dark:text-slate-100 truncate">
              {room.name}
            </h1>
            <span className="font-mono text-[11px] text-amber-900/75 dark:text-purple-300 whitespace-nowrap shrink-0">
              · {displayParticipants.length} kişi
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          {/* Compact Mode Selector */}
          <div
            role="tablist"
            aria-label="Oda modu"
            className="inline-flex p-0.5 rounded-xl bg-amber-950/8 dark:bg-white/6"
          >
            <button
              type="button"
              role="tab"
              aria-selected={room.contentMode === 'youtube'}
              aria-label="Sinema Modu"
              onClick={() => handleContentMode('youtube')}
              className={`h-7 px-2 sm:px-2.5 rounded-lg text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors ${
                room.contentMode === 'youtube'
                  ? 'bg-white dark:bg-purple-600/80 text-amber-950 dark:text-white shadow-sm'
                  : 'text-amber-900/70 dark:text-slate-400'
              }`}
            >
              <Youtube size={13} />
              <span className="hidden md:inline">Sinema</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={room.contentMode === 'oyun'}
              aria-label="Oyunlar Modu"
              onClick={() => handleContentMode('oyun')}
              className={`h-7 px-2 sm:px-2.5 rounded-lg text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors ${
                room.contentMode === 'oyun'
                  ? 'bg-white dark:bg-purple-600/80 text-amber-950 dark:text-white shadow-sm'
                  : 'text-amber-900/70 dark:text-slate-400'
              }`}
            >
              <Gamepad2 size={13} />
              <span className="hidden md:inline">Oyun</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={room.contentMode === 'ekran'}
              aria-label="Ekran Paylaşımı Modu"
              onClick={() => handleContentMode('ekran')}
              className={`h-7 px-2 sm:px-2.5 rounded-lg text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors ${
                room.contentMode === 'ekran'
                  ? 'bg-white dark:bg-purple-600/80 text-amber-950 dark:text-white shadow-sm'
                  : 'text-amber-900/70 dark:text-slate-400'
              }`}
            >
              <MonitorUp size={13} />
              <span className="hidden md:inline">Ekran</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleCopyInvite}
            aria-label="Davet bağlantısını kopyala"
            title="Davet Et"
            className="h-8 px-2 sm:px-2.5 rounded-xl text-[11px] font-semibold bg-amber-950/6 dark:bg-white/6 hover:bg-amber-950/12 dark:hover:bg-white/12 flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            {copiedInvite ? <Check size={13} className="text-emerald-500" /> : <Link2 size={13} />}
            <span className="hidden sm:inline">{copiedInvite ? 'Kopyalandı' : 'Davet'}</span>
          </button>

          <div className="hidden sm:flex">
            <SpiderManThemeSwitch theme={theme} onToggle={onToggleTheme} size="compact" />
          </div>

          <button
            type="button"
            onClick={handleLeave}
            aria-label="Odadan çık"
            title="Odadan Çık"
            className="h-8 px-2 sm:px-2.5 rounded-xl text-[11px] font-semibold bg-rose-600/90 hover:bg-rose-500 text-white flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <LogOut size={13} />
            <span className="hidden sm:inline">Çık</span>
          </button>
        </div>
      </header>

      {mediaError && (
        <div role="alert" className="px-3 py-2 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-800 dark:text-rose-200">
          {mediaError}
        </div>
      )}

      {/* 2. Elevated Compact 16:9 Stage (Zero Overlay / Zero Inline Search Clutter) */}
      <section aria-label="Oynatıcı ve sahne alanı" className="w-full max-w-4xl mx-auto">
        {room.contentMode === 'youtube' && (
          <div className="space-y-1.5">
            {syncedVideoId ? (
              <>
                <div className="w-full aspect-video max-h-[34vh] sm:max-h-[48vh] lg:max-h-[54vh] rounded-2xl overflow-hidden bg-black border border-amber-950/15 dark:border-purple-400/20 shadow-[0_14px_40px_rgba(0,0,0,0.55)]">
                  <iframe
                    key={`${syncedSource}_${syncedVideoId}`}
                    title={room.videoTitle || 'Vox Hub Ortak Oynatıcı'}
                    src={embedUrl}
                    className="w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                    allowFullScreen
                  />
                </div>
                <div className="px-1 flex items-center justify-between gap-2 text-xs">
                  <p className="truncate font-semibold text-amber-950 dark:text-slate-200">
                    <span className="text-orange-700 dark:text-purple-300 mr-1.5">
                      {syncedSource === 'youtube'
                        ? 'YouTube'
                        : syncedSource === 'dailymotion'
                          ? 'Dailymotion'
                          : 'Arşiv Filmleri'}
                      ·
                    </span>
                    {room.videoTitle || 'Ortak İzleme Yayını'}
                  </p>
                </div>
              </>
            ) : (
              <div className="onyx-glass-elevated w-full aspect-video max-h-[30vh] sm:max-h-[44vh] rounded-2xl border border-dashed border-amber-950/15 dark:border-purple-400/25 flex flex-col items-center justify-center p-4 text-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-amber-950/8 dark:bg-purple-500/15 flex items-center justify-center text-orange-600 dark:text-purple-300">
                  <Film size={20} />
                </div>
                <div className="space-y-0.5">
                  <p className="text-xs sm:text-sm font-bold text-amber-950 dark:text-white">
                    Sinema Odası Hazır
                  </p>
                  <p className="text-[11px] sm:text-xs text-amber-900/65 dark:text-slate-400 max-w-sm">
                    Alt bardaki Platformlar butonuna dokunarak video veya klasik film seçebilirsiniz.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPlatformsOpen(true)}
                  className="h-9 px-4 rounded-full text-xs font-semibold text-white bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 shadow-[0_0_20px_rgba(168,85,247,0.45)] flex items-center gap-1.5 cursor-pointer hover:brightness-110"
                >
                  <Sparkles size={14} />
                  <span>Platformlar&apos;dan Seç</span>
                </button>
              </div>
            )}
          </div>
        )}

        {room.contentMode === 'oyun' && (
          <div className="onyx-glass-elevated rounded-2xl p-3 sm:p-4">
            <MiniGamesStage
              activeGame={room.activeGame || 'pool'}
              onSelectGame={(game: GameType) => updateRoomContent(roomId, { activeGame: game })}
            />
          </div>
        )}

        {room.contentMode === 'ekran' && (
          <div className="onyx-glass-elevated rounded-2xl p-4 flex flex-col items-center justify-center gap-3 min-h-[200px]">
            <video
              ref={screenVideoRef}
              autoPlay
              playsInline
              muted
              className={`w-full max-h-[42vh] rounded-xl bg-black object-contain ${
                screenActive ? 'block' : 'hidden'
              }`}
            />
            {!screenActive ? (
              <div className="text-center space-y-2.5 py-4">
                <MonitorUp size={28} className="mx-auto text-amber-900/60 dark:text-purple-300" />
                <p className="text-xs sm:text-sm font-semibold text-amber-950 dark:text-slate-200">
                  WebRTC P2P Ekran Paylaşımı
                </p>
                <p className="text-[11px] text-amber-900/65 dark:text-slate-400 max-w-sm">
                  Görüntü doğrudan arkadaşlarınızın tarayıcısına iletilir.
                </p>
                <button
                  type="button"
                  onClick={handleStartScreenShare}
                  className="h-9 px-4 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-orange-600 to-amber-600 dark:from-violet-600 dark:to-purple-600 cursor-pointer"
                >
                  Ekran Paylaşımını Başlat
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleStopScreenShare}
                className="h-9 px-4 rounded-xl text-xs font-semibold bg-rose-600 text-white cursor-pointer"
              >
                Paylaşımı Durdur
              </button>
            )}
          </div>
        )}
      </section>

      {/* 3. "Odadakiler" (Smart Pill <-> Camera Card Strip Below Player) */}
      <section aria-label="Odadakiler" className="w-full max-w-4xl mx-auto space-y-2">
        <div className="flex items-center justify-between px-1">
          <h2 className="font-display text-xs sm:text-sm font-bold text-amber-950 dark:text-slate-200 flex items-center gap-1.5">
            <Users size={14} className="text-orange-600 dark:text-purple-300" />
            <span>Odadakiler</span>
            <span className="font-mono text-[11px] text-amber-900/60 dark:text-slate-400">
              ({displayParticipants.length})
            </span>
          </h2>
        </div>

        <div className="flex flex-wrap items-start gap-2.5">
          {displayParticipants.map((p) => {
            const isSelf = p.uid === currentUser.uid;
            const effectiveMicOn = isSelf ? micOn : p.micOn;
            const effectiveCamOn = isSelf ? camOn : p.camOn;
            const stream = isSelf
              ? localStream
              : remoteStreams.find((r) => r.peerUid === p.uid)?.stream || null;

            if (effectiveCamOn) {
              return (
                <div
                  key={p.uid}
                  className="w-[calc(50%-0.3125rem)] sm:w-[215px] onyx-glass-elevated rounded-2xl overflow-hidden border border-purple-400/35 shadow-[0_10px_28px_rgba(0,0,0,0.4)] transition-all duration-300 ease-out"
                >
                  <div className="relative w-full aspect-video bg-black">
                    {stream ? (
                      <ParticipantVideo stream={stream} muted={isSelf} />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 text-slate-300">
                        <UserAvatar username={p.username} avatarUrl={p.avatarUrl} size="sm" />
                        <span className="text-[10px]">Kamera bağlanıyor...</span>
                      </div>
                    )}
                    <div className="absolute inset-x-0 bottom-0 px-2.5 py-1.5 bg-gradient-to-t from-black/85 via-black/45 to-transparent flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-white truncate">
                        {p.username}
                        {isSelf ? ' (Sen)' : ''}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 text-[10px] font-medium shrink-0 ${
                          effectiveMicOn ? 'text-emerald-300' : 'text-slate-300'
                        }`}
                      >
                        {effectiveMicOn ? <Mic size={11} /> : <MicOff size={11} />}
                        <span>{effectiveMicOn ? 'Mikrofon açık' : 'Mikrofon kapalı'}</span>
                      </span>
                    </div>
                  </div>
                </div>
              );
            }

            return (
              <div
                key={p.uid}
                className="onyx-glass rounded-2xl px-3 py-2 inline-flex items-center gap-2.5 transition-all duration-300 ease-out max-w-full"
              >
                <UserAvatar username={p.username} avatarUrl={p.avatarUrl} size="xs" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-amber-950 dark:text-white truncate leading-tight">
                    {p.username}
                    {isSelf ? ' (Sen)' : ''}
                  </p>
                  <p
                    className={`text-[10px] font-medium inline-flex items-center gap-1 mt-0.5 ${
                      effectiveMicOn
                        ? 'text-emerald-700 dark:text-emerald-300'
                        : 'text-amber-900/60 dark:text-slate-400'
                    }`}
                  >
                    {effectiveMicOn ? <Mic size={11} /> : <MicOff size={11} />}
                    <span>{effectiveMicOn ? 'Mikrofon açık' : 'Mikrofon kapalı'}</span>
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. Low-Profile Fixed Bottom Control Dock */}
      <div className="fixed bottom-2.5 left-1/2 -translate-x-1/2 z-40 max-w-[calc(100vw-1rem)]">
        <div className="onyx-glass-elevated rounded-full px-2 py-1.5 flex items-center gap-1 sm:gap-1.5 border border-amber-950/15 dark:border-purple-400/25 shadow-[0_14px_38px_rgba(0,0,0,0.45)]">
          <button
            type="button"
            onClick={() => handleToggleMedia(!micOn, camOn)}
            aria-label={micOn ? 'Mikrofonu kapat' : 'Mikrofonu aç'}
            className={`h-9 px-2.5 sm:px-3 rounded-full text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
              micOn
                ? 'bg-emerald-600 text-white'
                : 'bg-amber-950/8 dark:bg-white/8 text-amber-950 dark:text-slate-200 hover:bg-amber-950/14 dark:hover:bg-white/14'
            }`}
          >
            {micOn ? <Mic size={15} /> : <MicOff size={15} />}
            <span className="hidden sm:inline">{micOn ? 'Mikrofon Açık' : 'Mikrofon'}</span>
          </button>

          <button
            type="button"
            onClick={() => handleToggleMedia(micOn, !camOn)}
            aria-label={camOn ? 'Kamerayı kapat' : 'Kamerayı aç'}
            className={`h-9 px-2.5 sm:px-3 rounded-full text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
              camOn
                ? 'bg-cyan-600 text-white'
                : 'bg-amber-950/8 dark:bg-white/8 text-amber-950 dark:text-slate-200 hover:bg-amber-950/14 dark:hover:bg-white/14'
            }`}
          >
            {camOn ? <Video size={15} /> : <VideoOff size={15} />}
            <span className="hidden sm:inline">{camOn ? 'Kamera Açık' : 'Kamera'}</span>
          </button>

          <button
            type="button"
            onClick={handleFlipCamera}
            aria-label="Kamerayı çevir"
            title="Kamera Çevir"
            className="h-9 px-2.5 rounded-full text-xs font-semibold bg-amber-950/8 dark:bg-white/8 text-amber-950 dark:text-slate-200 hover:bg-amber-950/14 dark:hover:bg-white/14 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <SwitchCamera size={15} />
            <span className="hidden md:inline">Çevir</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setPlatformsOpen(false);
              setChatOpen((o) => !o);
            }}
            aria-label="Oda sohbetini aç veya kapat"
            className={`h-9 px-2.5 sm:px-3 rounded-full text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
              chatOpen
                ? 'bg-amber-950/15 dark:bg-white/18 text-amber-950 dark:text-white'
                : 'bg-amber-950/8 dark:bg-white/8 text-amber-950 dark:text-slate-200 hover:bg-amber-950/14 dark:hover:bg-white/14'
            }`}
          >
            <MessageSquare size={15} />
            <span className="hidden sm:inline">Sohbet</span>
            {messages.length > 0 && (
              <span className="font-mono text-[10px] px-1.5 py-0.2 rounded-full bg-black/15 dark:bg-white/15">
                {messages.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setChatOpen(false);
              setPlatformsOpen(true);
            }}
            className="h-9 px-3.5 sm:px-4 rounded-full text-xs font-semibold text-white bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 border border-purple-300/40 shadow-[0_0_20px_rgba(168,85,247,0.52)] hover:brightness-110 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Sparkles size={14} />
            <span>Platformlar</span>
          </button>
        </div>
      </div>

      {/* 5. Right-Side Glassmorphism Platforms Drawer */}
      <PlatformsDrawer
        isOpen={platformsOpen}
        onClose={() => setPlatformsOpen(false)}
        activeSource={syncedSource}
        activeVideoId={syncedVideoId}
        onSelectVideo={handleSelectVideo}
      />

      {/* Ephemeral Side Room Chat Drawer */}
      {chatOpen && (
        <div className="fixed inset-y-0 right-0 z-50 w-[86vw] max-w-sm onyx-glass-elevated border-y-0 border-r-0 p-4 flex flex-col gap-3 shadow-2xl">
          <div className="flex items-center justify-between pb-2 border-b border-amber-950/10 dark:border-white/10">
            <div>
              <h2 className="font-display text-base font-bold text-amber-950 dark:text-white">
                Oda İçi Canlı Sohbet
              </h2>
              <p className="text-[11px] text-amber-900/65 dark:text-slate-400">
                Oturum bitince tamamen silinir
              </p>
            </div>
            <button
              type="button"
              onClick={() => setChatOpen(false)}
              aria-label="Oda sohbetini kapat"
              className="min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
            {messages.length === 0 ? (
              <p className="text-xs text-center text-amber-900/60 dark:text-slate-400 py-8">
                Henüz mesaj yok. Sohbeti başlatın.
              </p>
            ) : (
              messages.map((m) => (
                <div key={m.id} className="onyx-glass rounded-2xl p-3 space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-orange-700 dark:text-purple-300">
                      {m.senderName}
                    </span>
                    <span className="font-mono text-amber-900/50 dark:text-slate-500">
                      {new Date(m.createdAt).toLocaleTimeString('tr-TR', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <p className="text-sm text-amber-950 dark:text-slate-100 break-words">
                    {m.text}
                  </p>
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleSendRoomChat} className="flex gap-2 pt-2">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Odaya mesaj yaz..."
              className="onyx-input flex-1 h-10 px-3.5 rounded-xl text-sm"
            />
            <button
              type="submit"
              aria-label="Gönder"
              className="min-w-[40px] h-10 rounded-xl bg-purple-600 text-white flex items-center justify-center hover:bg-purple-500 cursor-pointer"
            >
              <Send size={16} />
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

const ParticipantVideo: React.FC<{ stream: MediaStream; muted: boolean }> = ({
  stream,
  muted,
}) => {
  const ref = useRef<HTMLVideoElement | null>(null);
  useEffect(() => {
    if (ref.current) {
      ref.current.srcObject = stream;
    }
  }, [stream]);

  return (
    <video
      ref={ref}
      autoPlay
      playsInline
      muted={muted}
      className="w-full h-full object-cover bg-black"
    />
  );
};

