// Connects to the MyDavaOnline Firebase project (free Spark plan).
// These keys are public by design; Firestore rules protect the data.
import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged, type User } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore/lite';

const app = initializeApp({
  apiKey: 'AIzaSyB38GsZ5gOxNitjYzKMS1Juv9EA76cwhHU',
  authDomain: 'mydavaonline.firebaseapp.com',
  projectId: 'mydavaonline',
  storageBucket: 'mydavaonline.firebasestorage.app',
  messagingSenderId: '461183673681',
  appId: '1:461183673681:web:ce6e6e2394e7fd5cf1df70',
});

export const auth = getAuth(app);
export const db = getFirestore(app);

export const signIn = () => signInWithPopup(auth, new GoogleAuthProvider());
export const logOut = () => signOut(auth).then(() => location.reload());
export const watchUser = (cb: (u: User | null) => void) => onAuthStateChanged(auth, cb);
export const currentEmail = () => auth.currentUser?.email || '';
