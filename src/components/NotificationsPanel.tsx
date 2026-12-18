import React from 'react';
import { X, UserPlus, Megaphone, DoorOpen, Check, Trash2 } from 'lucide-react';
import type { FriendRequest, SystemAnnouncement } from '../types';

export interface RoomInviteNotification {
  id: string;
  fromName: string;
  roomId: string;
  roomName: string;
  createdAt: number;
}

interface NotificationsPanelProps {
  isOpen: boolean;
  onClose: () => void;
  friendRequests: FriendRequest[];
  roomInvites: RoomInviteNotification[];
  announcements: SystemAnnouncement[];
  onAcceptRequest: (req: FriendRequest) => void;
  onDeclineRequest: (req: FriendRequest) => void;
  onJoinInvitedRoom: (roomId: string) => void;
  onDismissInvite: (inviteId: string) => void;
}

export const NotificationsPanel: React.FC<NotificationsPanelProps> = ({
  isOpen,
  onClose,
  friendRequests,
  roomInvites,
  announcements,
  onAcceptRequest,
  onDeclineRequest,
  onJoinInvitedRoom,
  onDismissInvite,
}) => {
  if (!isOpen) return null;

  const hasAny =
    friendRequests.length > 0 || roomInvites.length > 0 || announcements.length > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <aside
        aria-label="Bildirimler paneli"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm h-full onyx-glass-elevated border-y-0 border-r-0 p-5 flex flex-col gap-4 overflow-y-auto"
      >
        <div className="flex items-center justify-between pb-3 border-b border-amber-950/10 dark:border-white/10">
          <h2 className="font-display text-lg font-bold text-amber-950 dark:text-white">
            Bildirimler
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Bildirimleri kapat"
            className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-amber-950/70 dark:text-slate-400 hover:bg-amber-950/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {!hasAny ? (
          <div className="my-auto text-center py-12 px-4 space-y-2">
            <p className="text-sm font-semibold text-amber-950 dark:text-slate-200">
              Yeni bildiriminiz bulunmuyor
            </p>
            <p className="text-xs text-amber-900/65 dark:text-slate-400">
              Arkadaşlık istekleri, oda davetleri ve sistem duyuruları burada görünür.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {announcements.length > 0 && (
              <section className="space-y-2.5">
                <h3 className="text-xs font-semibold text-amber-900/70 dark:text-slate-400 flex items-center gap-1.5">
                  <Megaphone size={14} />
                  Sistem Duyuruları
                </h3>
                {announcements.map((a) => (
                  <div
                    key={a.id}
                    className="p-3.5 rounded-2xl bg-orange-500/10 dark:bg-emerald-500/10 border border-orange-500/25 dark:border-emerald-400/25 text-xs space-y-1"
                  >
                    <p className="font-medium text-amber-950 dark:text-emerald-100 leading-relaxed">
                      {a.message}
                    </p>
                    <p className="font-mono text-[11px] text-amber-900/60 dark:text-slate-400">
                      {new Date(a.createdAt).toLocaleString('tr-TR', {
                        hour: '2-digit',
                        minute: '2-digit',
                        day: '2-digit',
                        month: '2-digit',
                      })}
                    </p>
                  </div>
                ))}
              </section>
            )}

            {friendRequests.length > 0 && (
              <section className="space-y-2.5">
                <h3 className="text-xs font-semibold text-amber-900/70 dark:text-slate-400 flex items-center gap-1.5">
                  <UserPlus size={14} />
                  Arkadaşlık İstekleri
                </h3>
                {friendRequests.map((req) => (
                  <div
                    key={req.id}
                    className="p-3.5 rounded-2xl onyx-glass flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-amber-950 dark:text-white truncate">
                        {req.fromUsername}
                        <span className="font-mono text-xs opacity-65 ml-1">#{req.fromTag}</span>
                      </p>
                      <p className="text-xs text-amber-900/65 dark:text-slate-400">
                        Arkadaş olmak istiyor
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onAcceptRequest(req)}
                        aria-label={`${req.fromUsername} isteğini kabul et`}
                        className="min-w-[36px] min-h-[36px] rounded-xl bg-emerald-600 text-white flex items-center justify-center hover:bg-emerald-500 cursor-pointer"
                      >
                        <Check size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeclineRequest(req)}
                        aria-label={`${req.fromUsername} isteğini reddet`}
                        className="min-w-[36px] min-h-[36px] rounded-xl bg-rose-500/15 text-rose-700 dark:text-rose-300 flex items-center justify-center hover:bg-rose-500/25 cursor-pointer"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                ))}
              </section>
            )}

            {roomInvites.length > 0 && (
              <section className="space-y-2.5">
                <h3 className="text-xs font-semibold text-amber-900/70 dark:text-slate-400 flex items-center gap-1.5">
                  <DoorOpen size={14} />
                  Oda Davetleri
                </h3>
                {roomInvites.map((inv) => (
                  <div
                    key={inv.id}
                    className="p-3.5 rounded-2xl onyx-glass flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-amber-950 dark:text-white truncate">
                        {inv.roomName}
                      </p>
                      <p className="text-xs text-amber-900/65 dark:text-slate-400 truncate">
                        Davet eden: {inv.fromName}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          onJoinInvitedRoom(inv.roomId);
                          onClose();
                        }}
                        className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-500 cursor-pointer whitespace-nowrap"
                      >
                        Katıl
                      </button>
                      <button
                        type="button"
                        onClick={() => onDismissInvite(inv.id)}
                        aria-label="Daveti kapat"
                        className="min-w-[32px] min-h-[32px] rounded-xl text-amber-900/60 dark:text-slate-400 hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center cursor-pointer"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </section>
            )}
          </div>
        )}
      </aside>
    </div>
  );
};
