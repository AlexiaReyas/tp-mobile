// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyBLOfr1CZGXmt7SdWOuegqQVVBvmRzBz3s",
  authDomain: "orgamobile-80905.firebaseapp.com",
  projectId: "orgamobile-80905",
  storageBucket: "orgamobile-80905.firebasestorage.app",
  messagingSenderId: "721524098629",
  appId: "1:721524098629:web:cfeefaa1f7cb157a97052c",
  measurementId: "G-T9WHNBGZ6N"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);