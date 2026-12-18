import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

/**
 * VOX HUB — FIREBASE SPARK PLAN KONFİGÜRASYONU
 * ------------------------------------------------
 * Kendi Firebase projenizin web uygulama yapılandırmasını aşağıdaki alana yapıştırın.
 * Firebase Storage kullanılmaz; medya akışları WebRTC (P2P) üzerinden gerçekleşir.
 */
const firebaseConfig = {
  apiKey: 'AIzaSyAEZTno16abu7Q2PWzaVOsvpSfJq-sLkQM',
  authDomain: 'onyx-hub-bf695.firebaseapp.com',
  projectId: 'onyx-hub-bf695',
  storageBucket: 'onyx-hub-bf695.firebasestorage.app',
  messagingSenderId: '861589068687',
  appId: '1:861589068687:web:3a0095c8b0c00fd9efc9fa',
  measurementId: 'G-GN984214H8',
};

const hasRealConfig = Boolean(
  firebaseConfig.apiKey &&
    !firebaseConfig.apiKey.startsWith('BURAYA_') &&
    firebaseConfig.projectId &&
    !firebaseConfig.projectId.startsWith('BURAYA_') &&
    firebaseConfig.appId &&
    !firebaseConfig.appId.startsWith('BURAYA_')
);

export const isFirebaseConfigured = hasRealConfig;

export const app = hasRealConfig
  ? getApps().length > 0
    ? getApp()
    : initializeApp(firebaseConfig)
  : null;

export const auth = app ? getAuth(app) : null;
export const db = app ? getFirestore(app) : null;

export default app;
