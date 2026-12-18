import {
  collection,
  addDoc,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../firebase';
import { getIceServersConfig } from '../utils/onyxLogic';

/**
 * METERED.CA ÜCRETSİZ STUN / TURN SUNUCU ALANI
 * ---------------------------------------------
 * Varsayılan olarak Google ve Metered STUN sunucuları aktiftir.
 * Katı NAT arkasındaki ağlar için metered.ca üzerinden aldığınız ücretsiz
 * kullanıcı adı ve kimlik bilgisini buraya girebilirsiniz.
 */
export const METERED_TURN_CONFIG = {
  username: '', // Örn: "metered_kullanici_adi"
  credential: '', // Örn: "metered_api_anahtari"
};

export interface PeerStreamEntry {
  peerUid: string;
  stream: MediaStream;
}

interface SignalPayload {
  fromUid: string;
  toUid: string;
  type: 'offer' | 'answer' | 'ice';
  sdp?: RTCSessionDescriptionInit;
  candidate?: RTCIceCandidateInit;
  createdAt: number;
}

export class WebRTCRoomSession {
  private roomId: string;
  private selfUid: string;
  private localStream: MediaStream | null = null;
  private screenStream: MediaStream | null = null;
  private facingMode: 'user' | 'environment' = 'user';
  private peers: Map<string, RTCPeerConnection> = new Map();
  private unsubSignals: (() => void) | null = null;
  private onRemoteStreamsChange: (streams: PeerStreamEntry[]) => void;

  constructor(
    roomId: string,
    selfUid: string,
    onRemoteStreamsChange: (streams: PeerStreamEntry[]) => void
  ) {
    this.roomId = roomId;
    this.selfUid = selfUid;
    this.onRemoteStreamsChange = onRemoteStreamsChange;
  }

  public startSignaling(): void {
    if (!isFirebaseConfigured || !db) return;

    const q = query(
      collection(db, 'rooms', this.roomId, 'signals'),
      where('toUid', '==', this.selfUid)
    );

    this.unsubSignals = onSnapshot(q, async (snap) => {
      for (const change of snap.docChanges()) {
        if (change.type !== 'added') continue;
        const payload = change.doc.data() as SignalPayload;
        if (payload.fromUid === this.selfUid) continue;

        if (payload.type === 'offer' && payload.sdp) {
          const pc = this.ensurePeerConnection(payload.fromUid);
          await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          await this.sendSignal({
            fromUid: this.selfUid,
            toUid: payload.fromUid,
            type: 'answer',
            sdp: answer,
            createdAt: Date.now(),
          });
        } else if (payload.type === 'answer' && payload.sdp) {
          const pc = this.peers.get(payload.fromUid);
          if (pc && pc.signalingState !== 'stable') {
            await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
          }
        } else if (payload.type === 'ice' && payload.candidate) {
          const pc = this.ensurePeerConnection(payload.fromUid);
          await pc.addIceCandidate(new RTCIceCandidate(payload.candidate)).catch(() => {});
        }
      }
    });
  }

  public async connectToPeers(peerUids: string[]): Promise<void> {
    for (const peerUid of peerUids) {
      if (peerUid === this.selfUid || this.peers.has(peerUid)) continue;
      // Deterministic initiator rule avoids offer glare
      if (this.selfUid < peerUid) {
        const pc = this.ensurePeerConnection(peerUid);
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        await this.sendSignal({
          fromUid: this.selfUid,
          toUid: peerUid,
          type: 'offer',
          sdp: offer,
          createdAt: Date.now(),
        });
      }
    }
  }

  private ensurePeerConnection(peerUid: string): RTCPeerConnection {
    const existing = this.peers.get(peerUid);
    if (existing) return existing;

    const pc = new RTCPeerConnection({
      iceServers: getIceServersConfig(
        METERED_TURN_CONFIG.username || undefined,
        METERED_TURN_CONFIG.credential || undefined
      ),
    });

    if (this.localStream) {
      this.localStream.getTracks().forEach((track) => {
        pc.addTrack(track, this.localStream!);
      });
    }

    if (this.screenStream) {
      this.screenStream.getTracks().forEach((track) => {
        pc.addTrack(track, this.screenStream!);
      });
    }

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        this.sendSignal({
          fromUid: this.selfUid,
          toUid: peerUid,
          type: 'ice',
          candidate: event.candidate.toJSON(),
          createdAt: Date.now(),
        }).catch(() => {});
      }
    };

    pc.ontrack = (event) => {
      const [remoteStream] = event.streams;
      if (remoteStream) {
        this.emitRemoteStreams();
      }
    };

    this.peers.set(peerUid, pc);
    return pc;
  }

  private emitRemoteStreams(): void {
    const list: PeerStreamEntry[] = [];
    this.peers.forEach((pc, peerUid) => {
      const tracks: MediaStreamTrack[] = [];
      pc.getReceivers().forEach((receiver) => {
        if (receiver.track && receiver.track.readyState === 'live') {
          tracks.push(receiver.track);
        }
      });
      if (tracks.length > 0) {
        list.push({ peerUid, stream: new MediaStream(tracks) });
      }
    });
    this.onRemoteStreamsChange(list);
  }

  private async sendSignal(payload: SignalPayload): Promise<void> {
    if (!isFirebaseConfigured || !db) return;
    await addDoc(collection(db, 'rooms', this.roomId, 'signals'), payload);
  }

  public async setMediaState(micOn: boolean, camOn: boolean): Promise<MediaStream | null> {
    if (!micOn && !camOn) {
      if (this.localStream) {
        this.localStream.getTracks().forEach((t) => t.stop());
        this.localStream = null;
      }
      return null;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error('Tarayıcınız kamera veya mikrofon erişimini desteklemiyor.');
    }

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: micOn,
      video: camOn
        ? {
            width: { ideal: 640 },
            height: { ideal: 360 },
            facingMode: { ideal: this.facingMode },
          }
        : false,
    });

    if (this.localStream) {
      this.localStream.getTracks().forEach((t) => t.stop());
    }
    this.localStream = stream;

    this.peers.forEach((pc) => {
      const senders = pc.getSenders();
      stream.getTracks().forEach((track) => {
        const existingSender = senders.find((s) => s.track?.kind === track.kind);
        if (existingSender) {
          existingSender.replaceTrack(track).catch(() => {});
        } else {
          pc.addTrack(track, stream);
        }
      });
    });

    return stream;
  }

  public async flipCamera(micOn: boolean, camOn: boolean): Promise<MediaStream | null> {
    this.facingMode = this.facingMode === 'user' ? 'environment' : 'user';
    if (!camOn) return null;
    return this.setMediaState(micOn, true);
  }

  public getFacingMode(): 'user' | 'environment' {
    return this.facingMode;
  }

  public async startScreenShare(): Promise<MediaStream> {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
      throw new Error('Tarayıcınız ekran paylaşımını desteklemiyor.');
    }
    const stream = await navigator.mediaDevices.getDisplayMedia({
      video: true,
      audio: true,
    });
    this.screenStream = stream;
    this.peers.forEach((pc) => {
      stream.getTracks().forEach((track) => {
        pc.addTrack(track, stream);
      });
    });
    return stream;
  }

  public stopScreenShare(): void {
    if (this.screenStream) {
      this.screenStream.getTracks().forEach((t) => t.stop());
      this.screenStream = null;
    }
  }

  public destroy(): void {
    if (this.unsubSignals) {
      this.unsubSignals();
      this.unsubSignals = null;
    }
    if (this.localStream) {
      this.localStream.getTracks().forEach((t) => t.stop());
      this.localStream = null;
    }
    this.stopScreenShare();
    this.peers.forEach((pc) => pc.close());
    this.peers.clear();
  }
}
