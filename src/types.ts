export type ThemeMode = 'dark' | 'light';

export type AppTab = 'odalar' | 'sohbet' | 'arkadaslar' | 'profil';

export type UserStatus = 'cevrimici' | 'oyunda' | 'rahatsiz_etme' | 'gorunmez';

export type RoomContentMode = 'youtube' | 'oyun' | 'ekran';

export type VideoSource = 'youtube' | 'dailymotion' | 'archive';

export type GameType = 'pool' | 'colors' | 'golf';

export interface UserProfile {
  uid: string;
  username: string;
  tag: string; // 4-digit code without '#', e.g. "4821"
  avatarUrl: string;
  bio: string;
  status: UserStatus;
  privacyAllowRoomInvites: 'everyone' | 'friends';
  banned?: boolean;
  warningMessage?: string;
  activeRoomId?: string | null;
  roomsJoinedCount?: number;
  createdAt?: number;
}

export interface RoomParticipant {
  uid: string;
  username: string;
  tag: string;
  avatarUrl: string;
  micOn: boolean;
  camOn: boolean;
  joinedAt: number;
}

export interface RoomData {
  id: string;
  name: string;
  isPrivate: boolean;
  password?: string;
  hostUid: string;
  hostName: string;
  contentMode: RoomContentMode;
  youtubeId?: string;
  videoSource?: VideoSource;
  videoId?: string;
  videoTitle?: string;
  activeGame?: GameType;
  participantCount: number;
  participantUids: string[];
  createdAt: number;
  lastActiveAt: number;
}

export interface RoomChatMessage {
  id: string;
  senderUid: string;
  senderName: string;
  text: string;
  createdAt: number;
}

export type DmReactionEmoji = '❤️' | '😂' | '🔥';

export interface DmMessage {
  id: string;
  senderUid: string;
  text: string;
  createdAt: number;
  readBy: string[];
  reactions?: Record<string, DmReactionEmoji>;
  roomInvite?: {
    roomId: string;
    roomName: string;
    isPrivate: boolean;
  };
}

export interface DmThread {
  id: string;
  participants: string[];
  participantNames: Record<string, string>;
  participantTags: Record<string, string>;
  participantAvatars: Record<string, string>;
  lastMessageText: string;
  lastMessageAt: number;
  unreadBy?: string[];
}

export interface FriendRequest {
  id: string;
  fromUid: string;
  fromUsername: string;
  fromTag: string;
  fromAvatarUrl: string;
  toUid: string;
  toUsername: string;
  toTag: string;
  status: 'pending' | 'accepted' | 'rejected';
  createdAt: number;
}

export interface SystemAnnouncement {
  id: string;
  message: string;
  createdAt: number;
  active: boolean;
}

export interface UserPreferences {
  soundEnabled: boolean;
  notificationsEnabled: boolean;
}

export interface QuotaStats {
  localStorageBytes: number;
  localStorageLimitBytes: number;
  firestoreDocCount: number;
  firestoreEstimatedBytes: number;
  firestoreSparkLimitBytes: number;
}
