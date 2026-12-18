import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Megaphone, X } from 'lucide-react';
import type {
  AppTab,
  DmThread,
  FriendRequest,
  RoomData,
  SystemAnnouncement,
  UserPreferences,
  UserProfile,
} from './types';
import { useTheme } from './hooks/useTheme';
import {
  getOrCreateDmThread,
  joinRoom,
  respondFriendRequest,
  subscribeAnnouncements,
  subscribeAuthState,
  subscribeDmThreads,
  subscribeFriends,
  subscribeIncomingFriendRequests,
  subscribeOutgoingFriendRequests,
  subscribeRooms,
  subscribeUserProfile,
  updateUserProfile,
} from './services/firestoreService';
import { calculateLocalStorageBytes, estimateQuotaStats } from './utils/onyxLogic';
import { AuthScreen } from './components/AuthScreen';
import { TopBar } from './components/TopBar';
import { BottomNav } from './components/BottomNav';
import { NotificationsPanel, type RoomInviteNotification } from './components/NotificationsPanel';
import { RoomsView } from './components/RoomsView';
import { ChatView } from './components/ChatView';
import { FriendsView } from './components/FriendsView';
import { ProfileView } from './components/ProfileView';
import { AdminPanel } from './components/AdminPanel';

const PREFS_STORAGE_KEY = 'onyx-prefs';

function loadPreferences(): UserPreferences {
  try {
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<UserPreferences>;
      return {
        soundEnabled: parsed.soundEnabled ?? true,
        notificationsEnabled: parsed.notificationsEnabled ?? true,
      };
    }
  } catch {
    // Ignore storage read failure
  }
  return { soundEnabled: true, notificationsEnabled: true };
}

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const [pathname, setPathname] = useState<string>(() => window.location.pathname);

  const [authUid, setAuthUid] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);

  const [activeTab, setActiveTab] = useState<AppTab>('odalar');
  const [activeRoomId, setActiveRoomId] = useState<string | null>(null);
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);

  const [rooms, setRooms] = useState<RoomData[]>([]);
  const [friends, setFriends] = useState<UserProfile[]>([]);
  const [incomingRequests, setIncomingRequests] = useState<FriendRequest[]>([]);
  const [outgoingRequests, setOutgoingRequests] = useState<FriendRequest[]>([]);
  const [threads, setThreads] = useState<DmThread[]>([]);
  const [announcements, setAnnouncements] = useState<SystemAnnouncement[]>([]);
  const [dismissedAnnouncementIds, setDismissedAnnouncementIds] = useState<string[]>([]);
  const [roomInvites, setRoomInvites] = useState<RoomInviteNotification[]>([]);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const [preferences, setPreferences] = useState<UserPreferences>(loadPreferences);

  useEffect(() => {
    const onPopState = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const unsub = subscribeAuthState((firebaseUser) => {
      setAuthUid(firebaseUser ? firebaseUser.uid : null);
      setAuthLoading(false);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!authUid) {
      setUserProfile(null);
      setActiveRoomId(null);
      return;
    }

    const unsubProfile = subscribeUserProfile(authUid, setUserProfile);
    const unsubRooms = subscribeRooms(setRooms);
    const unsubFriends = subscribeFriends(authUid, setFriends);
    const unsubInc = subscribeIncomingFriendRequests(authUid, setIncomingRequests);
    const unsubOut = subscribeOutgoingFriendRequests(authUid, setOutgoingRequests);
    const unsubThreads = subscribeDmThreads(authUid, setThreads);
    const unsubAnn = subscribeAnnouncements(setAnnouncements);

    return () => {
      unsubProfile();
      unsubRooms();
      unsubFriends();
      unsubInc();
      unsubOut();
      unsubThreads();
      unsubAnn();
    };
  }, [authUid]);

  // Handle ?room=<roomId> invite deep link when signed in
  useEffect(() => {
    if (!userProfile) return;
    const params = new URLSearchParams(window.location.search);
    const invitedRoomId = params.get('room');
    if (invitedRoomId) {
      joinRoom(invitedRoomId, userProfile)
        .then(() => {
          setActiveRoomId(invitedRoomId);
          setActiveTab('odalar');
        })
        .catch(() => {});
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, [userProfile]);

  const handleUpdatePreferences = (next: UserPreferences) => {
    setPreferences(next);
    try {
      window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage error
    }
  };

  const quotaStats = useMemo(() => {
    const localBytes = calculateLocalStorageBytes();
    const docCount =
      (userProfile ? 1 : 0) +
      rooms.length +
      friends.length +
      incomingRequests.length +
      threads.length;
    const estimatedBytes = docCount * 512 + threads.length * 10240;
    return estimateQuotaStats(localBytes, docCount, estimatedBytes);
  }, [userProfile, rooms.length, friends.length, incomingRequests.length, threads.length]);

  const unreadChatCount = useMemo(() => {
    if (!userProfile) return 0;
    return threads.filter((t) => (t.unreadBy || []).includes(userProfile.uid)).length;
  }, [threads, userProfile]);

  const latestBannerAnnouncement = announcements.find(
    (a) => a.active && !dismissedAnnouncementIds.includes(a.id)
  );

  const navigateTo = (nextPath: string) => {
    window.history.pushState({}, '', nextPath);
    setPathname(nextPath);
  };

  if (pathname === '/admin-x9k2') {
    return (
      <AdminPanel
        theme={theme}
        onToggleTheme={toggleTheme}
        onNavigateHome={() => navigateTo('/')}
      />
    );
  }

  if (authLoading) {
    return (
      <div className="onyx-canvas min-h-screen flex items-center justify-center">
        <div className="onyx-glass rounded-2xl px-6 py-4 text-sm font-medium text-amber-950 dark:text-slate-200">
          Vox Hub yükleniyor...
        </div>
      </div>
    );
  }

  if (!authUid || !userProfile) {
    return <AuthScreen theme={theme} onToggleTheme={toggleTheme} />;
  }

  const handleJoinRoomById = async (roomId: string) => {
    try {
      await joinRoom(roomId, userProfile);
      setActiveRoomId(roomId);
      setActiveTab('odalar');
    } catch {
      setActiveTab('odalar');
    }
  };

  const handleStartDmWithFriend = async (friend: UserProfile) => {
    const thread = await getOrCreateDmThread(userProfile, friend);
    setSelectedThreadId(thread.id);
    setActiveTab('sohbet');
  };

  const totalNotifications =
    incomingRequests.length + roomInvites.length + (latestBannerAnnouncement ? 1 : 0);
  const inActiveRoom = activeTab === 'odalar' && Boolean(activeRoomId);

  return (
    <div className={`onyx-canvas min-h-screen flex flex-col ${inActiveRoom ? 'pb-18' : 'pb-24'}`}>
      {!inActiveRoom && (
        <TopBar
          theme={theme}
          onToggleTheme={toggleTheme}
          quotaStats={quotaStats}
          unreadNotificationsCount={preferences.notificationsEnabled ? totalNotifications : 0}
          notificationsOpen={notificationsOpen}
          onToggleNotifications={() => setNotificationsOpen((o) => !o)}
        />
      )}

      {/* Live Sliding Admin Announcement Banner */}
      {latestBannerAnnouncement && (
        <div
          role="status"
          className="bg-gradient-to-r from-orange-600/95 to-amber-600/95 dark:from-emerald-600/95 dark:to-cyan-600/95 text-white px-4 py-2 text-xs font-medium"
        >
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <Megaphone size={14} className="shrink-0" />
              <span className="truncate">{latestBannerAnnouncement.message}</span>
            </div>
            <button
              type="button"
              onClick={() =>
                setDismissedAnnouncementIds((prev) => [...prev, latestBannerAnnouncement.id])
              }
              aria-label="Duyuruyu gizle"
              className="shrink-0 opacity-80 hover:opacity-100 cursor-pointer"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      )}

      {/* Personal Admin Warning Banner */}
      {userProfile.warningMessage && (
        <div
          role="alert"
          className="bg-rose-600 text-white px-4 py-2 text-xs font-semibold"
        >
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertTriangle size={14} />
              <span>Yönetici Uyarısı: {userProfile.warningMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => updateUserProfile(userProfile.uid, { warningMessage: '' })}
              className="underline cursor-pointer"
            >
              Okudum
            </button>
          </div>
        </div>
      )}

      <main
        className={`max-w-7xl w-full mx-auto flex-1 ${
          inActiveRoom ? 'px-2.5 sm:px-5 pt-2' : 'px-4 sm:px-6 pt-6'
        }`}
      >
        {activeTab === 'odalar' && (
          <RoomsView
            currentUser={userProfile}
            rooms={rooms}
            activeRoomId={activeRoomId}
            theme={theme}
            onToggleTheme={toggleTheme}
            onEnterRoom={setActiveRoomId}
            onExitRoom={() => setActiveRoomId(null)}
          />
        )}

        {activeTab === 'sohbet' && (
          <ChatView
            currentUser={userProfile}
            threads={threads}
            friends={friends}
            rooms={rooms}
            selectedThreadId={selectedThreadId}
            onSelectThread={setSelectedThreadId}
            onJoinRoomFromInvite={handleJoinRoomById}
          />
        )}

        {activeTab === 'arkadaslar' && (
          <FriendsView
            currentUser={userProfile}
            friends={friends}
            incomingRequests={incomingRequests}
            outgoingRequests={outgoingRequests}
            onStartDmWithFriend={handleStartDmWithFriend}
          />
        )}

        {activeTab === 'profil' && (
          <ProfileView
            currentUser={userProfile}
            theme={theme}
            onToggleTheme={toggleTheme}
            quotaStats={quotaStats}
            friendsCount={friends.length}
            threadsCount={threads.length}
            preferences={preferences}
            onUpdatePreferences={handleUpdatePreferences}
          />
        )}
      </main>

      {!inActiveRoom && (
        <BottomNav
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          unreadChatCount={unreadChatCount}
          pendingRequestsCount={incomingRequests.length}
        />
      )}

      <NotificationsPanel
        isOpen={notificationsOpen}
        onClose={() => setNotificationsOpen(false)}
        friendRequests={incomingRequests}
        roomInvites={roomInvites}
        announcements={announcements}
        onAcceptRequest={(req) => respondFriendRequest(req, true)}
        onDeclineRequest={(req) => respondFriendRequest(req, false)}
        onJoinInvitedRoom={handleJoinRoomById}
        onDismissInvite={(id) =>
          setRoomInvites((prev) => prev.filter((item) => item.id !== id))
        }
      />
    </div>
  );
}
