// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { connectAuthEmulator, getAuth } from "firebase/auth";
import { connectFirestoreEmulator, getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyD8zReB4NvFBgd5WRmNS3aN0g4Z5InEsaE",
  authDomain: "editora-lt-65cd6.firebaseapp.com",
  projectId: "editora-lt-65cd6",
  storageBucket: "editora-lt-65cd6.firebasestorage.app",
  messagingSenderId: "1061643794269",
  appId: "1:1061643794269:web:e7a14060a3c9ec3b825ab4",
  measurementId: "G-KJ13TS306C"
};

// Só no `next dev` com NEXT_PUBLIC_EMULADOR=1: usa o emulador na máquina, com dados inventados.
// O projeto "demo-" não existe na nuvem, então nada daqui alcança o banco real.
const emulador = process.env.NODE_ENV === 'development' && process.env.NEXT_PUBLIC_EMULADOR === '1';

// Initialize Firebase
const app = initializeApp(emulador ? { ...firebaseConfig, projectId: 'demo-gestao' } : firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

if (emulador) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8085);
}
