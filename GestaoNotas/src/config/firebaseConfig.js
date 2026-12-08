// src/config/firebaseConfig.js
// Inicializa o Firebase uma única vez e exporta auth e db.

import { initializeApp, getApps, getApp } from "firebase/app";
import { initializeAuth, getAuth, getReactNativePersistence } from "firebase/auth";
import { initializeFirestore, getFirestore } from "firebase/firestore";
import AsyncStorage from "@react-native-async-storage/async-storage";

const firebaseConfig = {
    apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

// Evita inicializar duas vezes (o Expo recarrega o código ao salvar)
const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

// Login com persistência: o professor continua logado ao fechar o app
let auth;
try {
    auth = initializeAuth(app, {
        persistence: getReactNativePersistence(AsyncStorage),
    });
} catch (e) {
    auth = getAuth(app); // já estava inicializado
}

// Firestore com "long polling": evita falhas de conexão em algumas redes
let db;
try {
    db = initializeFirestore(app, { experimentalForceLongPolling: true });
} catch (e) {
    db = getFirestore(app);
}

export { app, auth, db };