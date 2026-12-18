import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updatePassword,
  EmailAuthProvider,
  reauthenticateWithCredential,
  onAuthStateChanged,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  addDoc,
  onSnapshot,
  query,
  where,
  orderBy,
  limitToLast,
  arrayUnion,
  arrayRemove,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from '../firebase';
import type {
  UserProfile,
  RoomData,
  RoomParticipant,
  RoomChatMessage,
  DmThread,
  DmMessage,
  DmReactionEmoji,
  FriendRequest,
  SystemAnnouncement,
  RoomContentMode,
  GameType,
  VideoSource,
} from '../types';
import {
  DM_MESSAGE_CAP,
  generateFourDigitTag,
  parseFriendTagQuery,
  shouldAutoDeleteRoom,
  trimDmMessagesToCap,
} from '../utils/onyxLogic';

const NOT_CONFIGURED_MSG =
  'Firebase bağlantısı henüz yapılandırılmadı. Lütfen src/firebase.js dosyasındaki firebaseConfig alanını kendi proje bilgilerinizle doldurun.';

function requireAuth() {
  if (!isFirebaseConfigured || !auth) {
    throw new Error(NOT_CONFIGURED_MSG);
  }
  return auth;
}

function requireDb() {
  if (!isFirebaseConfigured || !db) {
    throw new Error(NOT_CONFIGURED_MSG);
  }
  return db;
}

export function mapFirebaseErrorToTurkish(err: unknown): string {
  if (!(err instanceof Error)) return 'Beklenmeyen bir hata oluştu.';
  const code = (err as { code?: string }).code || '';
  switch (code) {
    case 'auth/invalid-email':
      return 'Geçersiz e-posta adresi.';
    case 'auth/user-disabled':
      return 'Bu hesap devre dışı bırakılmış.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'E-posta veya şifre hatalı.';
    case 'auth/email-already-in-use':
      return 'Bu e-posta adresi zaten kayıtlı.';
    case 'auth/weak-password':
      return 'Şifre en az 6 karakter olmalıdır.';
    case 'auth/too-many-requests':
      return 'Çok fazla deneme yapıldı. Lütfen biraz bekleyin.';
    case 'auth/requires-recent-login':
      return 'Güvenlik gereği lütfen mevcut şifrenizi doğrulayın veya tekrar giriş yapın.';
    case 'permission-denied':
      return 'Firestore erişim izni reddedildi. Güvenlik kurallarınızı kontrol edin.';
    default:
      return err.message || 'İşlem sırasında bir hata oluştu.';
  }
}

export function subscribeAuthState(cb: (user: User | null) => void): () => void {
  if (!isFirebaseConfigured || !auth) {
    cb(null);
    return () => {};
  }
  return onAuthStateChanged(auth, cb);
}

export async function registerWithEmail(
  email: string,
  password: string,
  username: string
): Promise<UserProfile> {
  const firebaseAuth = requireAuth();
  const firestore = requireDb();

  const cleanUsername = username.trim();
  if (cleanUsername.length < 2) {
    throw new Error('Kullanıcı adı en az 2 karakter olmalıdır.');
  }

  const cred = await createUserWithEmailAndPassword(firebaseAuth, email.trim(), password);
  const uid = cred.user.uid;
  const profile: UserProfile = {
    uid,
    username: cleanUsername,
    tag: generateFourDigitTag(uid),
    avatarUrl: '',
    bio: 'Vox Hub kullanıcısı',
    status: 'cevrimici',
    privacyAllowRoomInvites: 'everyone',
    banned: false,
    warningMessage: '',
    activeRoomId: null,
    roomsJoinedCount: 0,
    createdAt: Date.now(),
  };

  await setDoc(doc(firestore, 'users', uid), profile);
  return profile;
}

export async function loginWithEmail(email: string, password: string): Promise<UserProfile> {
  const firebaseAuth = requireAuth();
  const firestore = requireDb();

  const cred = await signInWithEmailAndPassword(firebaseAuth, email.trim(), password);
  const uid = cred.user.uid;
  const userRef = doc(firestore, 'users', uid);
  const snap = await getDoc(userRef);

  if (snap.exists()) {
    const profile = snap.data() as UserProfile;
    if (profile.banned) {
      await signOut(firebaseAuth);
      throw new Error('Hesabınız yönetici tarafından askıya alınmıştır.');
    }
    return profile;
  }

  const fallbackName = email.split('@')[0] || 'Üye';
  const profile: UserProfile = {
    uid,
    username: fallbackName,
    tag: generateFourDigitTag(uid),
    avatarUrl: '',
    bio: 'Vox Hub kullanıcısı',
    status: 'cevrimici',
    privacyAllowRoomInvites: 'everyone',
    banned: false,
    warningMessage: '',
    activeRoomId: null,
    roomsJoinedCount: 0,
    createdAt: Date.now(),
  };
  await setDoc(userRef, profile);
  return profile;
}

export async function logoutUser(uid?: string, activeRoomId?: string | null): Promise<void> {
  if (uid && activeRoomId) {
    try {
      await leaveRoom(activeRoomId, uid);
    } catch {
      // Proceed with sign out even if room cleanup fails
    }
  }
  if (auth) {
    await signOut(auth);
  }
}

export async function changeUserPassword(
  currentPassword: string,
  newPassword: string
): Promise<void> {
  const firebaseAuth = requireAuth();
  const user = firebaseAuth.currentUser;
  if (!user || !user.email) {
    throw new Error('Aktif kullanıcı oturumu bulunamadı.');
  }
  const credential = EmailAuthProvider.credential(user.email, currentPassword);
  await reauthenticateWithCredential(user, credential);
  await updatePassword(user, newPassword);
}

export function subscribeUserProfile(
  uid: string,
  cb: (profile: UserProfile | null) => void
): () => void {
  if (!isFirebaseConfigured || !db) {
    cb(null);
    return () => {};
  }
  return onSnapshot(doc(db, 'users', uid), (snap) => {
    cb(snap.exists() ? (snap.data() as UserProfile) : null);
  });
}

export async function updateUserProfile(
  uid: string,
  partial: Partial<UserProfile>
): Promise<void> {
  const firestore = requireDb();
  await updateDoc(doc(firestore, 'users', uid), partial);
}

// ==========================================
// EPHEMERAL ROOMS (AUTO-DELETE ON EMPTY)
// ==========================================

export function subscribeRooms(cb: (rooms: RoomData[]) => void): () => void {
  if (!isFirebaseConfigured || !db) {
    cb([]);
    return () => {};
  }
  const q = query(collection(db, 'rooms'), orderBy('createdAt', 'desc'));
  return onSnapshot(q, (snapshot) => {
    const rooms: RoomData[] = [];
    snapshot.forEach((docSnap) => {
      rooms.push({ id: docSnap.id, ...(docSnap.data() as Omit<RoomData, 'id'>) });
    });
    cb(rooms);
  });
}

export async function createRoom(params: {
  name: string;
  isPrivate: boolean;
  password?: string;
  host: UserProfile;
}): Promise<RoomData> {
  const firestore = requireDb();
  const now = Date.now();
  const roomRef = doc(collection(firestore, 'rooms'));
  const roomData: Omit<RoomData, 'id'> = {
    name: params.name.trim(),
    isPrivate: params.isPrivate,
    password: params.isPrivate ? (params.password || '').trim() : '',
    hostUid: params.host.uid,
    hostName: params.host.username,
    contentMode: 'youtube',
    youtubeId: '',
    videoSource: 'youtube',
    videoId: '',
    videoTitle: '',
    activeGame: 'pool',
    participantCount: 1,
    participantUids: [params.host.uid],
    createdAt: now,
    lastActiveAt: now,
  };

  await setDoc(roomRef, roomData);

  const participant: RoomParticipant = {
    uid: params.host.uid,
    username: params.host.username,
    tag: params.host.tag,
    avatarUrl: params.host.avatarUrl,
    micOn: false,
    camOn: false,
    joinedAt: now,
  };
  await setDoc(doc(firestore, 'rooms', roomRef.id, 'participants', params.host.uid), participant);
  await updateDoc(doc(firestore, 'users', params.host.uid), {
    activeRoomId: roomRef.id,
    roomsJoinedCount: (params.host.roomsJoinedCount || 0) + 1,
  });

  return { id: roomRef.id, ...roomData };
}

export async function joinRoom(
  roomId: string,
  user: UserProfile,
  enteredPassword?: string
): Promise<RoomData> {
  const firestore = requireDb();
  const roomRef = doc(firestore, 'rooms', roomId);
  const snap = await getDoc(roomRef);

  if (!snap.exists()) {
    throw new Error('Oda bulunamadı veya sonlandırıldı.');
  }

  const data = snap.data() as Omit<RoomData, 'id'>;
  if (data.isPrivate && data.password && data.password !== (enteredPassword || '').trim()) {
    throw new Error('Oda şifresi hatalı.');
  }

  const nextUids = Array.from(new Set([...(data.participantUids || []), user.uid]));
  const now = Date.now();

  await updateDoc(roomRef, {
    participantUids: nextUids,
    participantCount: nextUids.length,
    lastActiveAt: now,
  });

  const participant: RoomParticipant = {
    uid: user.uid,
    username: user.username,
    tag: user.tag,
    avatarUrl: user.avatarUrl,
    micOn: false,
    camOn: false,
    joinedAt: now,
  };
  await setDoc(doc(firestore, 'rooms', roomId, 'participants', user.uid), participant);
  await updateDoc(doc(firestore, 'users', user.uid), {
    activeRoomId: roomId,
    roomsJoinedCount: (user.roomsJoinedCount || 0) + 1,
  });

  return {
    id: roomId,
    ...data,
    participantUids: nextUids,
    participantCount: nextUids.length,
    lastActiveAt: now,
  };
}

async function deleteSubcollectionDocs(firestore: NonNullable<typeof db>, pathSegments: string[]) {
  const colRef = collection(firestore, pathSegments[0], ...pathSegments.slice(1));
  const snap = await getDocs(colRef);
  if (snap.empty) return;
  const batch = writeBatch(firestore);
  snap.forEach((d) => batch.delete(d.ref));
  await batch.commit();
}

export async function purgeRoomCompletely(roomId: string): Promise<void> {
  const firestore = requireDb();
  await deleteSubcollectionDocs(firestore, ['rooms', roomId, 'messages']);
  await deleteSubcollectionDocs(firestore, ['rooms', roomId, 'participants']);
  await deleteSubcollectionDocs(firestore, ['rooms', roomId, 'signals']);
  await deleteDoc(doc(firestore, 'rooms', roomId));
}

export async function leaveRoom(roomId: string, uid: string): Promise<boolean> {
  const firestore = requireDb();
  const roomRef = doc(firestore, 'rooms', roomId);
  const snap = await getDoc(roomRef);

  await updateDoc(doc(firestore, 'users', uid), { activeRoomId: null }).catch(() => {});

  if (!snap.exists()) return true;

  const data = snap.data() as Omit<RoomData, 'id'>;
  const remainingUids = (data.participantUids || []).filter((id) => id !== uid);

  await deleteDoc(doc(firestore, 'rooms', roomId, 'participants', uid)).catch(() => {});

  if (shouldAutoDeleteRoom(remainingUids)) {
    await purgeRoomCompletely(roomId);
    return true;
  }

  await updateDoc(roomRef, {
    participantUids: remainingUids,
    participantCount: remainingUids.length,
    lastActiveAt: Date.now(),
  });
  return false;
}

export function subscribeRoom(roomId: string, cb: (room: RoomData | null) => void): () => void {
  if (!isFirebaseConfigured || !db) {
    cb(null);
    return () => {};
  }
  return onSnapshot(doc(db, 'rooms', roomId), (snap) => {
    if (!snap.exists()) {
      cb(null);
      return;
    }
    cb({ id: snap.id, ...(snap.data() as Omit<RoomData, 'id'>) });
  });
}

export function subscribeRoomParticipants(
  roomId: string,
  cb: (participants: RoomParticipant[]) => void
): () => void {
  if (!isFirebaseConfigured || !db) {
    cb([]);
    return () => {};
  }
  const q = query(collection(db, 'rooms', roomId, 'participants'), orderBy('joinedAt', 'asc'));
  return onSnapshot(q, (snap) => {
    const list: RoomParticipant[] = [];
    snap.forEach((d) => list.push(d.data() as RoomParticipant));
    cb(list);
  });
}

export async function updateParticipantMedia(
  roomId: string,
  uid: string,
  media: { micOn?: boolean; camOn?: boolean }
): Promise<void> {
  const firestore = requireDb();
  await updateDoc(doc(firestore, 'rooms', roomId, 'participants', uid), media);
}

export async function updateRoomContent(
  roomId: string,
  update: {
    contentMode?: RoomContentMode;
    youtubeId?: string;
    videoSource?: VideoSource;
    videoId?: string;
    videoTitle?: string;
    activeGame?: GameType;
  }
): Promise<void> {
  const firestore = requireDb();
  await updateDoc(doc(firestore, 'rooms', roomId), {
    ...update,
    lastActiveAt: Date.now(),
  });
}

export function subscribeRoomMessages(
  roomId: string,
  cb: (messages: RoomChatMessage[]) => void
): () => void {
  if (!isFirebaseConfigured || !db) {
    cb([]);
    return () => {};
  }
  const q = query(
    collection(db, 'rooms', roomId, 'messages'),
    orderBy('createdAt', 'asc'),
    limitToLast(100)
  );
  return onSnapshot(q, (snap) => {
    const list: RoomChatMessage[] = [];
    snap.forEach((d) => list.push({ id: d.id, ...(d.data() as Omit<RoomChatMessage, 'id'>) }));
    cb(list);
  });
}

export async function sendRoomMessage(
  roomId: string,
  senderUid: string,
  senderName: string,
  text: string
): Promise<void> {
  const firestore = requireDb();
  const clean = text.trim();
  if (!clean) return;
  await addDoc(collection(firestore, 'rooms', roomId, 'messages'), {
    senderUid,
    senderName,
    text: clean,
    createdAt: Date.now(),
  });
}

// ==========================================
// DIRECT MESSAGES (STRICT 75-MSG ROLLING CAP)
// ==========================================

export function buildDmThreadId(uidA: string, uidB: string): string {
  return [uidA, uidB].sort().join('__');
}

export async function getOrCreateDmThread(
  me: UserProfile,
  peer: UserProfile
): Promise<DmThread> {
  const firestore = requireDb();
  const chatId = buildDmThreadId(me.uid, peer.uid);
  const threadRef = doc(firestore, 'chats', chatId);
  const snap = await getDoc(threadRef);

  if (snap.exists()) {
    return { id: snap.id, ...(snap.data() as Omit<DmThread, 'id'>) };
  }

  const threadData: Omit<DmThread, 'id'> = {
    participants: [me.uid, peer.uid].sort(),
    participantNames: { [me.uid]: me.username, [peer.uid]: peer.username },
    participantTags: { [me.uid]: me.tag, [peer.uid]: peer.tag },
    participantAvatars: { [me.uid]: me.avatarUrl, [peer.uid]: peer.avatarUrl },
    lastMessageText: '',
    lastMessageAt: Date.now(),
    unreadBy: [],
  };

  await setDoc(threadRef, threadData);
  return { id: chatId, ...threadData };
}

export function subscribeDmThreads(uid: string, cb: (threads: DmThread[]) => void): () => void {
  if (!isFirebaseConfigured || !db) {
    cb([]);
    return () => {};
  }
  const q = query(collection(db, 'chats'), where('participants', 'array-contains', uid));
  return onSnapshot(q, (snap) => {
    const list: DmThread[] = [];
    snap.forEach((d) => list.push({ id: d.id, ...(d.data() as Omit<DmThread, 'id'>) }));
    list.sort((a, b) => b.lastMessageAt - a.lastMessageAt);
    cb(list);
  });
}

export function subscribeDmMessages(
  chatId: string,
  currentUid: string,
  cb: (messages: DmMessage[]) => void
): () => void {
  if (!isFirebaseConfigured || !db) {
    cb([]);
    return () => {};
  }
  const firestore = db;
  const q = query(
    collection(firestore, 'chats', chatId, 'messages'),
    orderBy('createdAt', 'asc'),
    limitToLast(DM_MESSAGE_CAP)
  );
  return onSnapshot(q, async (snap) => {
    const list: DmMessage[] = [];
    const toMarkRead: string[] = [];

    snap.forEach((d) => {
      const msg = { id: d.id, ...(d.data() as Omit<DmMessage, 'id'>) };
      list.push(msg);
      if (msg.senderUid !== currentUid && !(msg.readBy || []).includes(currentUid)) {
        toMarkRead.push(d.id);
      }
    });

    cb(list);

    if (toMarkRead.length > 0) {
      const batch = writeBatch(firestore);
      toMarkRead.forEach((msgId) => {
        batch.update(doc(firestore, 'chats', chatId, 'messages', msgId), {
          readBy: arrayUnion(currentUid),
        });
      });
      batch.update(doc(firestore, 'chats', chatId), {
        unreadBy: arrayRemove(currentUid),
      });
      await batch.commit().catch(() => {});
    }
  });
}

export async function sendDmMessage(
  chatId: string,
  senderUid: string,
  recipientUid: string,
  text: string,
  roomInvite?: DmMessage['roomInvite']
): Promise<void> {
  const firestore = requireDb();
  const clean = text.trim();
  if (!clean && !roomInvite) return;

  const now = Date.now();
  await addDoc(collection(firestore, 'chats', chatId, 'messages'), {
    senderUid,
    text: clean || `Oda daveti: ${roomInvite?.roomName}`,
    createdAt: now,
    readBy: [senderUid],
    reactions: {},
    ...(roomInvite ? { roomInvite } : {}),
  });

  await updateDoc(doc(firestore, 'chats', chatId), {
    lastMessageText: roomInvite ? `Oda daveti: ${roomInvite.roomName}` : clean,
    lastMessageAt: now,
    unreadBy: arrayUnion(recipientUid),
  });

  // Enforce 75-message rolling quota cap by pruning oldest excess messages
  const allSnap = await getDocs(
    query(collection(firestore, 'chats', chatId, 'messages'), orderBy('createdAt', 'asc'))
  );
  const allMsgs = allSnap.docs.map((d) => ({
    id: d.id,
    createdAt: (d.data().createdAt as number) || 0,
  }));
  const { prunedIds } = trimDmMessagesToCap(allMsgs, DM_MESSAGE_CAP);
  if (prunedIds.length > 0) {
    const batch = writeBatch(firestore);
    prunedIds.forEach((id) => {
      batch.delete(doc(firestore, 'chats', chatId, 'messages', id));
    });
    await batch.commit();
  }
}

export async function reactToDmMessage(
  chatId: string,
  messageId: string,
  uid: string,
  emoji: DmReactionEmoji
): Promise<void> {
  const firestore = requireDb();
  const msgRef = doc(firestore, 'chats', chatId, 'messages', messageId);
  const snap = await getDoc(msgRef);
  if (!snap.exists()) return;
  const reactions = (snap.data().reactions || {}) as Record<string, DmReactionEmoji>;
  if (reactions[uid] === emoji) {
    const next = { ...reactions };
    delete next[uid];
    await updateDoc(msgRef, { reactions: next });
  } else {
    await updateDoc(msgRef, { [`reactions.${uid}`]: emoji });
  }
}

export async function deleteDmThread(chatId: string): Promise<void> {
  const firestore = requireDb();
  await deleteSubcollectionDocs(firestore, ['chats', chatId, 'messages']);
  await deleteDoc(doc(firestore, 'chats', chatId));
}

// ==========================================
// FRIENDS & REQUESTS (MINIMAL UID RECORDS)
// ==========================================

export async function searchUserByTagOrName(rawQuery: string): Promise<UserProfile[]> {
  const firestore = requireDb();
  const { username, tag } = parseFriendTagQuery(rawQuery);
  if (!username && !tag) return [];

  const usersSnap = await getDocs(collection(firestore, 'users'));
  const results: UserProfile[] = [];
  usersSnap.forEach((d) => {
    const u = d.data() as UserProfile;
    if (u.banned) return;
    if (tag && username) {
      if (u.tag === tag && u.username.toLowerCase().includes(username.toLowerCase())) {
        results.push(u);
      }
    } else if (tag) {
      if (u.tag === tag) results.push(u);
    } else if (username) {
      if (u.username.toLowerCase().includes(username.toLowerCase())) {
        results.push(u);
      }
    }
  });
  return results.slice(0, 12);
}

export async function sendFriendRequest(me: UserProfile, target: UserProfile): Promise<void> {
  const firestore = requireDb();
  if (me.uid === target.uid) {
    throw new Error('Kendinize arkadaşlık isteği gönderemezsiniz.');
  }
  const reqId = `${me.uid}__${target.uid}`;
  const reqData: Omit<FriendRequest, 'id'> = {
    fromUid: me.uid,
    fromUsername: me.username,
    fromTag: me.tag,
    fromAvatarUrl: me.avatarUrl,
    toUid: target.uid,
    toUsername: target.username,
    toTag: target.tag,
    status: 'pending',
    createdAt: Date.now(),
  };
  await setDoc(doc(firestore, 'friendRequests', reqId), reqData);
}

export function subscribeIncomingFriendRequests(
  uid: string,
  cb: (requests: FriendRequest[]) => void
): () => void {
  if (!isFirebaseConfigured || !db) {
    cb([]);
    return () => {};
  }
  const q = query(
    collection(db, 'friendRequests'),
    where('toUid', '==', uid),
    where('status', '==', 'pending')
  );
  return onSnapshot(q, (snap) => {
    const list: FriendRequest[] = [];
    snap.forEach((d) => list.push({ id: d.id, ...(d.data() as Omit<FriendRequest, 'id'>) }));
    cb(list);
  });
}

export function subscribeOutgoingFriendRequests(
  uid: string,
  cb: (requests: FriendRequest[]) => void
): () => void {
  if (!isFirebaseConfigured || !db) {
    cb([]);
    return () => {};
  }
  const q = query(
    collection(db, 'friendRequests'),
    where('fromUid', '==', uid),
    where('status', '==', 'pending')
  );
  return onSnapshot(q, (snap) => {
    const list: FriendRequest[] = [];
    snap.forEach((d) => list.push({ id: d.id, ...(d.data() as Omit<FriendRequest, 'id'>) }));
    cb(list);
  });
}

export async function respondFriendRequest(req: FriendRequest, accept: boolean): Promise<void> {
  const firestore = requireDb();
  const reqRef = doc(firestore, 'friendRequests', req.id);
  if (!accept) {
    await deleteDoc(reqRef);
    return;
  }

  const batch = writeBatch(firestore);
  batch.set(doc(firestore, 'users', req.fromUid, 'friends', req.toUid), {
    uid: req.toUid,
    addedAt: Date.now(),
  });
  batch.set(doc(firestore, 'users', req.toUid, 'friends', req.fromUid), {
    uid: req.fromUid,
    addedAt: Date.now(),
  });
  batch.delete(reqRef);
  await batch.commit();
}

export function subscribeFriends(uid: string, cb: (friends: UserProfile[]) => void): () => void {
  if (!isFirebaseConfigured || !db) {
    cb([]);
    return () => {};
  }
  const firestore = db;
  return onSnapshot(collection(firestore, 'users', uid, 'friends'), async (snap) => {
    const friendUids: string[] = [];
    snap.forEach((d) => friendUids.push(d.id));
    if (friendUids.length === 0) {
      cb([]);
      return;
    }
    const profiles = await Promise.all(
      friendUids.map(async (fid) => {
        const uSnap = await getDoc(doc(firestore, 'users', fid));
        return uSnap.exists() ? (uSnap.data() as UserProfile) : null;
      })
    );
    cb(profiles.filter((p): p is UserProfile => Boolean(p)));
  });
}

export async function removeFriend(uid: string, friendUid: string): Promise<void> {
  const firestore = requireDb();
  const batch = writeBatch(firestore);
  batch.delete(doc(firestore, 'users', uid, 'friends', friendUid));
  batch.delete(doc(firestore, 'users', friendUid, 'friends', uid));
  await batch.commit();
}

// ==========================================
// ADMIN PANEL CONTROLS & ANNOUNCEMENTS
// ==========================================

export function subscribeAllUsers(cb: (users: UserProfile[]) => void): () => void {
  if (!isFirebaseConfigured || !db) {
    cb([]);
    return () => {};
  }
  return onSnapshot(collection(db, 'users'), (snap) => {
    const list: UserProfile[] = [];
    snap.forEach((d) => list.push(d.data() as UserProfile));
    cb(list);
  });
}

export async function adminCloseRoom(roomId: string): Promise<void> {
  await purgeRoomCompletely(roomId);
}

export async function adminCleanupEmptyRooms(): Promise<number> {
  const firestore = requireDb();
  const snap = await getDocs(collection(firestore, 'rooms'));
  const twelveHoursAgo = Date.now() - 12 * 60 * 60 * 1000;
  let cleaned = 0;

  for (const d of snap.docs) {
    const data = d.data() as Omit<RoomData, 'id'>;
    const isEmpty = !data.participantUids || data.participantUids.length === 0 || data.participantCount <= 0;
    const isStale = (data.lastActiveAt || data.createdAt || 0) < twelveHoursAgo;
    if (isEmpty || isStale) {
      await purgeRoomCompletely(d.id);
      cleaned += 1;
    }
  }
  return cleaned;
}

export async function adminWarnUser(uid: string, message: string): Promise<void> {
  const firestore = requireDb();
  await updateDoc(doc(firestore, 'users', uid), {
    warningMessage: message.trim(),
  });
}

export async function adminKickUserFromRoom(uid: string, roomId: string | null | undefined): Promise<void> {
  if (!roomId) return;
  await leaveRoom(roomId, uid);
}

export async function adminToggleBanUser(uid: string, banned: boolean): Promise<void> {
  const firestore = requireDb();
  await updateDoc(doc(firestore, 'users', uid), { banned });
}

export async function sendSystemAnnouncement(message: string): Promise<void> {
  const firestore = requireDb();
  const clean = message.trim();
  if (!clean) return;
  await addDoc(collection(firestore, 'announcements'), {
    message: clean,
    createdAt: Date.now(),
    active: true,
  });
}

export function subscribeAnnouncements(cb: (items: SystemAnnouncement[]) => void): () => void {
  if (!isFirebaseConfigured || !db) {
    cb([]);
    return () => {};
  }
  const q = query(
    collection(db, 'announcements'),
    orderBy('createdAt', 'desc'),
    limitToLast(10)
  );
  return onSnapshot(q, (snap) => {
    const list: SystemAnnouncement[] = [];
    snap.forEach((d) => list.push({ id: d.id, ...(d.data() as Omit<SystemAnnouncement, 'id'>) }));
    list.sort((a, b) => b.createdAt - a.createdAt);
    cb(list);
  });
}
