import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyBLOfr1CZGXmt7SdWOuegqQVVBvmRzBz3s",
  authDomain: "orgamobile-80905.firebaseapp.com",
  projectId: "orgamobile-80905",
  storageBucket: "orgamobile-80905.firebasestorage.app",
  messagingSenderId: "721524098629",
  appId: "1:721524098629:web:cfeefaa1f7cb157a97052c",
  measurementId: "G-T9WHNBGZ6N"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
