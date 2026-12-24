import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyArhv20eGS2L7tXDUCU2NErDdS03iI_ENs',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'dealergamee.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'dealergamee',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'dealergamee.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '336188249096',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:336188249096:web:a53127898fb653475f2dbd',
};

export const firebaseConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);
const app = firebaseConfigured ? initializeApp(firebaseConfig) : null;

export const auth = app ? getAuth(app) : null;
export const db = app ? getFirestore(app) : null;