// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { getFunctions } from "firebase/functions";

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyAfdu_2oKhMaj9QENCwSqto8hsMO0223Ac",
  authDomain: "sistema-pos-f4d23.firebaseapp.com",
  projectId: "sistema-pos-f4d23",
  storageBucket: "sistema-pos-f4d23.firebasestorage.app",
  messagingSenderId: "364654338800",
  appId: "1:364654338800:web:8e72a42d7c3a6120ac1835",
  measurementId: "G-CCWMMKG6R4"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase services
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export const functions = getFunctions(app);

// Initialize Analytics (only in browser environment)
export const analytics = typeof window !== 'undefined' ? getAnalytics(app) : null;

// Using production Firebase services
console.log('🌐 Using production Firebase services');

// Firebase configuration info
export const firebaseInfo = {
  projectId: firebaseConfig.projectId,
  authDomain: firebaseConfig.authDomain,
  services: {
    auth: 'Firebase Authentication',
    firestore: 'Cloud Firestore',
    storage: 'Cloud Storage',
    functions: 'Cloud Functions',
    analytics: analytics ? 'Google Analytics' : 'Not available'
  }
};

// Export the app instance
export default app;