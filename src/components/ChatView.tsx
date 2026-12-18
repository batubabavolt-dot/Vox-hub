import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCheck,
  DoorOpen,
  MessageCircle,
  Plus,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import type {
  DmMessage,
  DmReactionEmoji,
  DmThread,
  RoomData,
  UserProfile,
} from '../types';
import {
  deleteDmThread,
  getOrCreateDmThread,
  reactToDmMessage,
  sendDmMessage,
  subscribeDmMessages,
  mapFirebaseErrorToTurkish,
} from '../services/firestoreService';
import { DM_MESSAGE_CAP } from '../utils/onyxLogic';
import { UserAvatar } from './UserAvatar';

interface ChatViewProps {
  currentUser: UserProfile;
  threads: DmThread[];
  friends: UserProfile[];
  rooms: RoomData[];
  selectedThreadId: string | null;
  onSelectThread: (threadId: string | null) => void;
  onJoinRoomFromInvite: (roomId: string) => void;
}

const REACTION_EMOJIS: DmReactionEmoji[] = ['❤️', '😂', '🔥'];

export const ChatView: React.FC<ChatViewProps> = ({
  currentUser,
  threads,
  friends,
  rooms,
  selectedThreadId,
  onSelectThread,
  onJoinRoomFromInvite,
}) => {
  const [messages, setMessages] = useState<DmMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [activeReactionMsgId, setActiveReactionMsgId] = useState<string | null>(null);
  const [showInvitePicker, setShowInvitePicker] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const listEndRef = useRef<HTMLDivElement | null>(null);
  const selectedThread = threads.find((t) => t.id === selectedThreadId) || null;

  useEffect(() => {
    if (!selectedThreadId) {
      setMessages([]);
      return;
    }
    const unsub = subscribeDmMessages(selectedThreadId, currentUser.uid, setMessages);
    return () => unsub();
  }, [selectedThreadId, currentUser.uid]);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const getPeerInfo = (thread: DmThread) => {
    const peerUid = thread.participants.find((id) => id !== currentUser.uid) || currentUser.uid;
    return {
      uid: peerUid,
      name: thread.participantNames?.[peerUid] || 'Kullanıcı',
      tag: thread.participantTags?.[peerUid] || '0000',
      avatar: thread.participantAvatars?.[peerUid] || '',
    };
  };

  const handleStartWithFriend = async (friend: UserProfile) => {
    setError(null);
    try {
      const thread = await getOrCreateDmThread(currentUser, friend);
      onSelectThread(thread.id);
    } catch (err) {
      setError(mapFirebaseErrorToTurkish(err));
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedThread || !inputText.trim()) return;
    setError(null);
    const peer = getPeerInfo(selectedThread);
    const text = inputText;
    setInputText('');
    try {
      await sendDmMessage(selectedThread.id, currentUser.uid, peer.uid, text);
    } catch (err) {
      setError(mapFirebaseErrorToTurkish(err));
    }
  };

  const handleSendRoomInvite = async (room: RoomData) => {
    if (!selectedThread) return;
    const peer = getPeerInfo(selectedThread);
    setShowInvitePicker(false);
    try {
      await sendDmMessage(
        selectedThread.id,
        currentUser.uid,
        peer.uid,
        `${room.name} odasına davet gönderdi`,
        {
          roomId: room.id,
          roomName: room.name,
          isPrivate: room.isPrivate,
        }
      );
    } catch (err) {
      setError(mapFirebaseErrorToTurkish(err));
    }
  };

  const handleDeleteChat = async () => {
    if (!selectedThread) return;
    try {
      await deleteDmThread(selectedThread.id);
      setConfirmDelete(false);
      onSelectThread(null);
    } catch (err) {
      setError(mapFirebaseErrorToTurkish(err));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-amber-950 dark:text-white">
            Sohbet
          </h1>
          <p className="text-xs sm:text-sm text-amber-900/70 dark:text-slate-400">
            Kota dostu mimari: her sohbette en fazla son {DM_MESSAGE_CAP} mesaj saklanır.
          </p>
        </div>
      </div>

      {error && (
        <div role="alert" className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-800 dark:text-rose-200">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-[520px]">
        {/* Left: Threads List */}
        <section
          aria-label="Sohbet listesi"
          className={`lg:col-span-4 onyx-glass rounded-3xl p-4 flex flex-col gap-3 ${
            selectedThread ? 'hidden lg:flex' : 'flex'
          }`}
        >
          <h2 className="text-xs font-semibold text-amber-900/70 dark:text-slate-400 px-1">
            Aktif Konuşmalar ({threads.length})
          </h2>

          {threads.length === 0 ? (
            <div className="my-auto text-center py-10 px-3 space-y-3">
              <MessageCircle size={28} className="mx-auto text-amber-900/50 dark:text-slate-500" />
              <p className="text-sm font-semibold text-amber-950 dark:text-slate-200">
                Henüz aktif bir sohbetiniz yok
              </p>
              <p className="text-xs text-amber-900/65 dark:text-slate-400">
                Arkadaşlarınızdan birini seçerek doğrudan mesajlaşmaya başlayabilirsiniz.
              </p>
            </div>
          ) : (
            <div className="space-y-1.5 overflow-y-auto">
              {threads.map((thread) => {
                const peer = getPeerInfo(thread);
                const isSelected = thread.id === selectedThreadId;
                const isUnread = (thread.unreadBy || []).includes(currentUser.uid);
                return (
                  <button
                    key={thread.id}
                    type="button"
                    onClick={() => onSelectThread(thread.id)}
                    className={`w-full p-3 rounded-2xl flex items-center gap-3 text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-orange-500/15 dark:bg-emerald-500/15 border border-orange-500/30 dark:border-emerald-400/30'
                        : 'hover:bg-amber-950/5 dark:hover:bg-white/5'
                    }`}
                  >
                    <UserAvatar username={peer.name} avatarUrl={peer.avatar} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-amber-950 dark:text-white truncate">
                          {peer.name}
                        </span>
                        {isUnread && (
                          <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                        )}
                      </div>
                      <p className="text-xs text-amber-900/65 dark:text-slate-400 truncate">
                        {thread.lastMessageText || 'Konuşmaya başla'}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {friends.length > 0 && (
            <div className="pt-3 mt-auto border-t border-amber-950/10 dark:border-white/10 space-y-2">
              <p className="text-[11px] font-semibold text-amber-900/65 dark:text-slate-400 px-1">
                Arkadaşla Sohbet Başlat
              </p>
              <div className="flex flex-wrap gap-1.5">
                {friends.slice(0, 6).map((f) => (
                  <button
                    key={f.uid}
                    type="button"
                    onClick={() => handleStartWithFriend(f)}
                    className="px-2.5 py-1.5 rounded-xl text-xs font-medium onyx-glass hover:brightness-105 cursor-pointer"
                  >
                    {f.username}
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Right: Active Conversation */}
        <section
          aria-label="Aktif mesajlaşma ekranı"
          className={`lg:col-span-8 onyx-glass-elevated rounded-3xl p-4 sm:p-5 flex flex-col justify-between ${
            selectedThread ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {!selectedThread ? (
            <div className="my-auto text-center py-16 px-4 space-y-2">
              <MessageCircle size={32} className="mx-auto text-amber-900/45 dark:text-slate-500" />
              <p className="text-sm font-semibold text-amber-950 dark:text-slate-200">
                Bir konuşma seçin
              </p>
              <p className="text-xs text-amber-900/65 dark:text-slate-400">
                Soldaki listeden bir arkadaşınızı seçerek mesajlaşabilir ve oda daveti gönderebilirsiniz.
              </p>
            </div>
          ) : (
            <>
              {/* Active Thread Header */}
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-amber-950/10 dark:border-white/10">
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => onSelectThread(null)}
                    aria-label="Sohbet listesine dön"
                    className="lg:hidden min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                  >
                    <ArrowLeft size={18} />
                  </button>
                  <UserAvatar
                    username={getPeerInfo(selectedThread).name}
                    avatarUrl={getPeerInfo(selectedThread).avatar}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <h2 className="text-sm font-bold text-amber-950 dark:text-white truncate">
                      {getPeerInfo(selectedThread).name}
                    </h2>
                    <p className="font-mono text-[11px] text-amber-900/60 dark:text-slate-400">
                      #{getPeerInfo(selectedThread).tag}
                    </p>
                  </div>
                </div>

                {!confirmDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="h-9 px-3 rounded-xl text-xs font-semibold text-rose-700 dark:text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Trash2 size={14} />
                    <span className="hidden sm:inline">Sohbeti Temizle / Sil</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleDeleteChat}
                      className="h-8 px-3 rounded-lg text-xs font-semibold bg-rose-600 text-white cursor-pointer"
                    >
                      Kalıcı Sil
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="h-8 px-2.5 rounded-lg text-xs bg-amber-950/10 dark:bg-white/10 cursor-pointer"
                    >
                      Vazgeç
                    </button>
                  </div>
                )}
              </div>

              {/* Messages Feed */}
              <div className="flex-1 overflow-y-auto py-4 space-y-3 max-h-[420px] pr-1">
                {messages.length === 0 ? (
                  <p className="text-xs text-center text-amber-900/60 dark:text-slate-400 py-12">
                    Henüz mesaj yok. İlk mesajı gönderin.
                  </p>
                ) : (
                  messages.map((msg) => {
                    const isMine = msg.senderUid === currentUser.uid;
                    const peerUid = getPeerInfo(selectedThread).uid;
                    const isReadByPeer = (msg.readBy || []).includes(peerUid);
                    const reactionEntries = Object.values(msg.reactions || {});

                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                      >
                        <div className="relative group max-w-[82%] sm:max-w-[70%]">
                          <button
                            type="button"
                            onClick={() =>
                              setActiveReactionMsgId((prev) =>
                                prev === msg.id ? null : msg.id
                              )
                            }
                            className={`w-full text-left rounded-2xl px-4 py-2.5 transition-all cursor-pointer ${
                              isMine
                                ? 'bg-gradient-to-br from-orange-500 to-amber-600 dark:from-emerald-600 dark:to-cyan-600 text-white shadow-[0_6px_20px_rgba(16,185,129,0.22)]'
                                : 'onyx-glass text-amber-950 dark:text-slate-100'
                            }`}
                          >
                            {msg.roomInvite ? (
                              <div className="space-y-2">
                                <p className="text-xs opacity-90">{msg.text}</p>
                                <div className="p-2.5 rounded-xl bg-black/15 dark:bg-black/30 border border-white/15 flex items-center justify-between gap-3">
                                  <div className="min-w-0">
                                    <p className="text-xs font-bold truncate">
                                      {msg.roomInvite.roomName}
                                    </p>
                                    <p className="text-[10px] opacity-80">
                                      {msg.roomInvite.isPrivate ? 'Şifreli Oda' : 'Herkese Açık'}
                                    </p>
                                  </div>
                                  <span
                                    role="button"
                                    tabIndex={0}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onJoinRoomFromInvite(msg.roomInvite!.roomId);
                                    }}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') {
                                        e.stopPropagation();
                                        onJoinRoomFromInvite(msg.roomInvite!.roomId);
                                      }
                                    }}
                                    className="px-2.5 py-1.5 rounded-lg bg-white text-slate-900 text-xs font-bold flex items-center gap-1 shrink-0 hover:bg-emerald-50"
                                  >
                                    <DoorOpen size={13} />
                                    Odaya Katıl
                                  </span>
                                </div>
                              </div>
                            ) : (
                              <p className="text-sm break-words leading-relaxed">{msg.text}</p>
                            )}

                            <div
                              className={`mt-1 flex items-center justify-end gap-1 text-[10px] font-mono ${
                                isMine ? 'text-white/80' : 'text-amber-900/55 dark:text-slate-400'
                              }`}
                            >
                              <span>
                                {new Date(msg.createdAt).toLocaleTimeString('tr-TR', {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </span>
                              {isMine && (
                                <CheckCheck
                                  size={13}
                                  aria-label={isReadByPeer ? 'Görüldü' : 'Gönderildi'}
                                  className={isReadByPeer ? 'text-cyan-200' : 'text-white/60'}
                                />
                              )}
                            </div>
                          </button>

                          {/* Emoji Reaction Picker Popover */}
                          {activeReactionMsgId === msg.id && (
                            <div
                              className={`mt-1.5 inline-flex items-center gap-1 px-2 py-1 rounded-full onyx-glass-elevated shadow-lg ${
                                isMine ? 'float-right' : 'float-left'
                              }`}
                            >
                              {REACTION_EMOJIS.map((emoji) => (
                                <button
                                  key={emoji}
                                  type="button"
                                  onClick={() => {
                                    reactToDmMessage(
                                      selectedThread.id,
                                      msg.id,
                                      currentUser.uid,
                                      emoji
                                    );
                                    setActiveReactionMsgId(null);
                                  }}
                                  className="w-7 h-7 rounded-full hover:bg-black/10 dark:hover:bg-white/10 flex items-center justify-center text-sm cursor-pointer"
                                >
                                  {emoji}
                                </button>
                              ))}
                            </div>
                          )}

                          {/* Rendered Reactions */}
                          {reactionEntries.length > 0 && (
                            <div className="mt-1 flex gap-1 text-xs">
                              {reactionEntries.map((em, idx) => (
                                <span
                                  key={`${msg.id}_r_${idx}`}
                                  className="px-1.5 py-0.5 rounded-full onyx-glass text-[11px]"
                                >
                                  {em}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={listEndRef} />
              </div>

              {/* Room Invite Picker */}
              {showInvitePicker && (
                <div className="mb-2 p-3 rounded-2xl onyx-glass space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span>Odaya Katıl Daveti Gönder</span>
                    <button
                      type="button"
                      onClick={() => setShowInvitePicker(false)}
                      aria-label="Kapat"
                      className="cursor-pointer"
                    >
                      <X size={14} />
                    </button>
                  </div>
                  {rooms.length === 0 ? (
                    <p className="text-xs text-amber-900/65 dark:text-slate-400">
                      Davet edilecek aktif oda bulunmuyor. Önce Odalar sekmesinden bir oda kurun.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {rooms.map((r) => (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => handleSendRoomInvite(r)}
                          className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-500 cursor-pointer"
                        >
                          {r.name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Message Composer */}
              <form onSubmit={handleSend} className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowInvitePicker((s) => !s)}
                  aria-label="Odaya davet kartı gönder"
                  title="Odaya davet gönder"
                  className="min-w-[42px] h-[42px] rounded-xl onyx-glass flex items-center justify-center text-amber-950 dark:text-emerald-300 hover:brightness-105 cursor-pointer shrink-0"
                >
                  <Plus size={18} />
                </button>
                <input
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="Mesajınızı yazın..."
                  className="onyx-input flex-1 h-[42px] px-3.5 rounded-xl text-sm"
                />
                <button
                  type="submit"
                  aria-label="Mesaj gönder"
                  className="min-w-[44px] h-[42px] px-4 rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 dark:from-emerald-600 dark:to-cyan-600 text-white flex items-center justify-center cursor-pointer shrink-0"
                >
                  <Send size={17} />
                </button>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
};
