import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Check,
  Copy,
  MessageCircle,
  Search,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type { FriendRequest, UserProfile } from '../types';
import {
  removeFriend,
  respondFriendRequest,
  searchUserByTagOrName,
  sendFriendRequest,
  mapFirebaseErrorToTurkish,
} from '../services/firestoreService';
import { buildShareUrl } from '../utils/onyxLogic';
import { UserAvatar } from './UserAvatar';

interface FriendsViewProps {
  currentUser: UserProfile;
  friends: UserProfile[];
  incomingRequests: FriendRequest[];
  outgoingRequests: FriendRequest[];
  onStartDmWithFriend: (friend: UserProfile) => void;
}

type FriendsTab = 'list' | 'requests' | 'add';

export const FriendsView: React.FC<FriendsViewProps> = ({
  currentUser,
  friends,
  incomingRequests,
  outgoingRequests,
  onStartDmWithFriend,
}) => {
  const [tab, setTab] = useState<FriendsTab>('list');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<UserProfile[]>([]);
  const [searching, setSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copiedInvite, setCopiedInvite] = useState(false);

  const inviteUrl = buildShareUrl(
    `/?add=${encodeURIComponent(`${currentUser.username}#${currentUser.tag}`)}`
  );

  const handleCopyInvite = async () => {
    await navigator.clipboard.writeText(inviteUrl).catch(() => {});
    setCopiedInvite(true);
    window.setTimeout(() => setCopiedInvite(false), 2500);
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    if (!query.trim()) return;
    setSearching(true);
    setHasSearched(true);
    try {
      const found = await searchUserByTagOrName(query);
      setResults(found.filter((u) => u.uid !== currentUser.uid));
    } catch (err) {
      setError(mapFirebaseErrorToTurkish(err));
    } finally {
      setSearching(false);
    }
  };

  const handleSendRequest = async (target: UserProfile) => {
    setError(null);
    setFeedback(null);
    try {
      await sendFriendRequest(currentUser, target);
      setFeedback(`${target.username}#${target.tag} kullanıcısına arkadaşlık isteği gönderildi.`);
    } catch (err) {
      setError(mapFirebaseErrorToTurkish(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-amber-950 dark:text-white">
            Arkadaşlar
          </h1>
          <p className="text-sm text-amber-900/70 dark:text-slate-400 mt-0.5">
            Kullanıcı kodun: <span className="font-mono font-semibold">{currentUser.username}#{currentUser.tag}</span>
          </p>
        </div>

        {/* 3-Tab Glass Selector */}
        <div
          role="tablist"
          aria-label="Arkadaş sekmeleri"
          className="inline-flex p-1 rounded-2xl onyx-glass gap-1 self-start"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'list'}
            onClick={() => setTab('list')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap ${
              tab === 'list'
                ? 'bg-gradient-to-r from-orange-500 to-amber-500 dark:from-emerald-500 dark:to-cyan-500 text-white shadow-sm'
                : 'text-amber-950/75 dark:text-slate-300'
            }`}
          >
            Arkadaşlarım ({friends.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'requests'}
            onClick={() => setTab('requests')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap ${
              tab === 'requests'
                ? 'bg-gradient-to-r from-orange-500 to-amber-500 dark:from-emerald-500 dark:to-cyan-500 text-white shadow-sm'
                : 'text-amber-950/75 dark:text-slate-300'
            }`}
          >
            İstekler ({incomingRequests.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'add'}
            onClick={() => setTab('add')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap ${
              tab === 'add'
                ? 'bg-gradient-to-r from-orange-500 to-amber-500 dark:from-emerald-500 dark:to-cyan-500 text-white shadow-sm'
                : 'text-amber-950/75 dark:text-slate-300'
            }`}
          >
            Arkadaş Ekle
          </button>
        </div>
      </div>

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

      {/* TAB 1: FRIENDS LIST */}
      {tab === 'list' && (
        <>
          {friends.length === 0 ? (
            <div className="onyx-glass rounded-3xl p-10 text-center space-y-3">
              <Users size={30} className="mx-auto text-amber-900/50 dark:text-emerald-400/70" />
              <h2 className="font-display text-lg font-bold text-amber-950 dark:text-white">
                Henüz ekli arkadaşınız yok
              </h2>
              <p className="text-sm text-amber-900/70 dark:text-slate-400 max-w-md mx-auto">
                Arkadaş Ekle sekmesinden #kod ile arama yapabilir veya QR kodunuzu paylaşabilirsiniz.
              </p>
              <button
                type="button"
                onClick={() => setTab('add')}
                className="h-10 px-5 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-orange-600 to-amber-600 dark:from-emerald-600 dark:to-cyan-600 cursor-pointer"
              >
                Arkadaş Ekle
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {friends.map((friend) => (
                <div
                  key={friend.uid}
                  className="onyx-glass rounded-2xl p-4 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <UserAvatar
                      username={friend.username}
                      avatarUrl={friend.avatarUrl}
                      status={friend.status}
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-amber-950 dark:text-white truncate">
                        {friend.username}
                        <span className="font-mono text-xs opacity-60 ml-1">#{friend.tag}</span>
                      </p>
                      <p className="text-xs text-amber-900/65 dark:text-slate-400 truncate">
                        {friend.bio || 'Vox Hub üyesi'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onStartDmWithFriend(friend)}
                      aria-label={`${friend.username} ile mesajlaş`}
                      className="min-w-[36px] min-h-[36px] rounded-xl bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-600 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <MessageCircle size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeFriend(currentUser.uid, friend.uid)}
                      aria-label={`${friend.username} arkadaşlıktan çıkar`}
                      className="min-w-[36px] min-h-[36px] rounded-xl bg-rose-500/10 text-rose-700 dark:text-rose-300 hover:bg-rose-600 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <UserMinus size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* TAB 2: REQUESTS */}
      {tab === 'requests' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="onyx-glass rounded-3xl p-5 space-y-3">
            <h2 className="font-display text-base font-bold text-amber-950 dark:text-white">
              Gelen İstekler ({incomingRequests.length})
            </h2>
            {incomingRequests.length === 0 ? (
              <p className="text-xs text-amber-900/65 dark:text-slate-400 py-6 text-center">
                Bekleyen gelen arkadaşlık isteği yok.
              </p>
            ) : (
              incomingRequests.map((req) => (
                <div
                  key={req.id}
                  className="p-3 rounded-2xl bg-amber-950/5 dark:bg-white/5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">
                      {req.fromUsername}
                      <span className="font-mono text-xs opacity-60 ml-1">#{req.fromTag}</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => respondFriendRequest(req, true)}
                      aria-label="Kabul et"
                      className="min-w-[36px] min-h-[36px] rounded-xl bg-emerald-600 text-white flex items-center justify-center cursor-pointer"
                    >
                      <Check size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() => respondFriendRequest(req, false)}
                      aria-label="Reddet"
                      className="min-w-[36px] min-h-[36px] rounded-xl bg-rose-500/15 text-rose-700 dark:text-rose-300 flex items-center justify-center cursor-pointer"
                    >
                      <X size={16} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="onyx-glass rounded-3xl p-5 space-y-3">
            <h2 className="font-display text-base font-bold text-amber-950 dark:text-white">
              Gönderilen İstekler ({outgoingRequests.length})
            </h2>
            {outgoingRequests.length === 0 ? (
              <p className="text-xs text-amber-900/65 dark:text-slate-400 py-6 text-center">
                Gönderilmiş bekleyen istek bulunmuyor.
              </p>
            ) : (
              outgoingRequests.map((req) => (
                <div
                  key={req.id}
                  className="p-3 rounded-2xl bg-amber-950/5 dark:bg-white/5 flex items-center justify-between gap-3"
                >
                  <p className="text-sm font-semibold">
                    {req.toUsername}
                    <span className="font-mono text-xs opacity-60 ml-1">#{req.toTag}</span>
                  </p>
                  <span className="text-xs text-amber-900/65 dark:text-slate-400">
                    Yanıt bekleniyor
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 3: ADD FRIEND + QR CODE */}
      {tab === 'add' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 onyx-glass rounded-3xl p-5 sm:p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-amber-950 dark:text-white">
              #Kod veya Kullanıcı Adı ile Ara
            </h2>
            <form onSubmit={handleSearch} className="flex gap-2">
              <div className="relative flex-1">
                <Search
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-amber-900/50 dark:text-slate-400 pointer-events-none"
                />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Örn: Kaan#4821 veya #4821"
                  aria-label="Arkadaş kodu veya kullanıcı adı ara"
                  className="onyx-input w-full h-11 pl-10 pr-4 rounded-xl text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={searching}
                className="h-11 px-5 rounded-xl font-semibold text-sm text-white bg-gradient-to-r from-orange-600 to-amber-600 dark:from-emerald-600 dark:to-cyan-600 cursor-pointer whitespace-nowrap"
              >
                {searching ? 'Aranıyor...' : 'Ara'}
              </button>
            </form>

            {hasSearched && results.length === 0 && !searching && (
              <p className="text-xs text-amber-900/65 dark:text-slate-400 py-4">
                Bu kod veya isimle eşleşen kullanıcı bulunamadı.
              </p>
            )}

            {results.length > 0 && (
              <div className="space-y-2 pt-2">
                {results.map((u) => (
                  <div
                    key={u.uid}
                    className="p-3 rounded-2xl bg-amber-950/5 dark:bg-white/5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <UserAvatar username={u.username} avatarUrl={u.avatarUrl} size="sm" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold truncate">
                          {u.username}
                          <span className="font-mono text-xs opacity-60 ml-1">#{u.tag}</span>
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSendRequest(u)}
                      className="h-9 px-3.5 rounded-xl text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-500 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <UserPlus size={14} />
                      İstek Gönder
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Share Link & QR Code */}
          <div className="lg:col-span-5 onyx-glass rounded-3xl p-5 sm:p-6 flex flex-col items-center text-center gap-4">
            <h2 className="font-display text-lg font-bold text-amber-950 dark:text-white">
              QR Kod & Davet Bağlantısı
            </h2>

            <div className="p-4 rounded-2xl bg-white shadow-md">
              <QRCodeSVG value={inviteUrl} size={148} level="M" />
            </div>

            <p className="text-xs text-amber-900/70 dark:text-slate-400">
              Arkadaşların bu QR kodu okutarak veya davet bağlantınla seni hemen bulabilir.
            </p>

            <button
              type="button"
              onClick={handleCopyInvite}
              className="w-full h-11 px-4 rounded-xl text-xs font-semibold onyx-glass hover:brightness-105 flex items-center justify-center gap-2 cursor-pointer"
            >
              {copiedInvite ? <Check size={15} className="text-emerald-500" /> : <Copy size={15} />}
              {copiedInvite ? 'Davet Bağlantısı Kopyalandı' : 'Davet Linkini Kopyala'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
