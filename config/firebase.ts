// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries
import {initializeAuth, getReactNativePersistence} from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage'
import { getFirestore } from "@firebase/firestore";


// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyAwnexygqUin73vjhr98VDCvoAjX_2PIbE",
  authDomain: "expense-tracker-38708.firebaseapp.com",
  projectId: "expense-tracker-38708",
  storageBucket: "expense-tracker-38708.firebasestorage.app",
  messagingSenderId: "485904183676",
  appId: "1:485904183676:web:8a1bca16741b5c242e34f9"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

//auth
export const auth = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage),
});

//db
export const firestore = getFirestore(app);