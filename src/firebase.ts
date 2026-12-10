import { initializeApp } from 'firebase/app'
import { getFirestore } from 'firebase/firestore'

const cfg = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

// Без настроек Firebase сайт работает на демо-данных
export const app = cfg.apiKey ? initializeApp(cfg) : null
export const db = app ? getFirestore(app) : null
