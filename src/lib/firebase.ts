import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { getAuth, connectAuthEmulator, type Auth } from "firebase/auth";
import { initializeAppCheck, ReCaptchaV3Provider } from "firebase/app-check";
import { connectFirestoreEmulator, getFirestore, type Firestore } from "firebase/firestore";
import { connectFunctionsEmulator, getFunctions, type Functions } from "firebase/functions";
import { connectStorageEmulator, getStorage, type FirebaseStorage } from "firebase/storage";

/**
 * Single Firebase entry point for the browser.
 *
 * Only public web-app configuration is read here (apiKey, appId, projectId…).
 * Firebase web config is not a secret: access is enforced by Security Rules,
 * App Check and authenticated Cloud Functions. A service-account key must
 * never reach this bundle.
 */
const env = import.meta.env;
const clean = (value?: string) => (value ?? "").trim();

export const firebaseConfig = {
  apiKey: clean(env.VITE_FIREBASE_API_KEY),
  authDomain: clean(env.VITE_FIREBASE_AUTH_DOMAIN),
  projectId: clean(env.VITE_FIREBASE_PROJECT_ID),
  storageBucket: clean(env.VITE_FIREBASE_STORAGE_BUCKET),
  messagingSenderId: clean(env.VITE_FIREBASE_MESSAGING_SENDER_ID),
  appId: clean(env.VITE_FIREBASE_APP_ID),
} as const;

export const appCheckSiteKey = clean(env.VITE_FIREBASE_APP_CHECK_SITE_KEY);
export const appCheckDebugToken = clean(env.VITE_FIREBASE_APP_CHECK_DEBUG_TOKEN);
export const usingEmulators = clean(env.VITE_USE_FIREBASE_EMULATORS) === "true";
export const emulatorHost = clean(env.VITE_FIREBASE_EMULATOR_HOST) || "127.0.0.1";

const issues: string[] = [];
if (!firebaseConfig.apiKey) issues.push("VITE_FIREBASE_API_KEY is missing.");
if (!firebaseConfig.authDomain) issues.push("VITE_FIREBASE_AUTH_DOMAIN is missing.");
if (!firebaseConfig.projectId) issues.push("VITE_FIREBASE_PROJECT_ID is missing.");
if (firebaseConfig.projectId && !/^[a-z0-9][a-z0-9-]{4,28}[a-z0-9]$/.test(firebaseConfig.projectId)) {
  issues.push("VITE_FIREBASE_PROJECT_ID does not look like a Firebase project id.");
}
if (!firebaseConfig.storageBucket) issues.push("VITE_FIREBASE_STORAGE_BUCKET is missing.");
if (!firebaseConfig.appId) issues.push("VITE_FIREBASE_APP_ID is missing.");
if (firebaseConfig.appId && !firebaseConfig.appId.includes(":")) {
  issues.push("VITE_FIREBASE_APP_ID does not look like a Firebase web app id.");
}

export const firebaseConfigIssue = issues[0] ?? null;
export const isFirebaseConfigured = issues.length === 0;

/** Demo mode is only allowed when explicitly enabled or when nothing is configured. */
export const demoAllowed = clean(env.VITE_ENABLE_DEMO_MODE) !== "false";

export const firebaseConfigStatus = {
  apiKeyPresent: Boolean(firebaseConfig.apiKey),
  projectId: firebaseConfig.projectId,
  authDomain: firebaseConfig.authDomain,
  storageBucket: firebaseConfig.storageBucket,
  appIdPresent: Boolean(firebaseConfig.appId),
  appCheck: Boolean(appCheckSiteKey),
  emulators: usingEmulators,
  configured: isFirebaseConfigured,
  issue: firebaseConfigIssue,
} as const;

let app: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let firestoreInstance: Firestore | null = null;
let storageInstance: FirebaseStorage | null = null;
let functionsInstance: Functions | null = null;
let emulatorsConnected = false;
let appCheckInitialized = false;

function browserApp(): FirebaseApp {
  if (!isFirebaseConfigured) {
    throw new Error(
      "Firebase is not configured. Add the VITE_FIREBASE_* values to .env and restart the dev server.",
    );
  }
  if (app) return app;
  app = getApps().length ? getApp() : initializeApp(firebaseConfig);

  if (typeof window !== "undefined" && !appCheckInitialized && appCheckSiteKey) {
    appCheckInitialized = true;
    try {
      if (appCheckDebugToken) {
        (window as unknown as { FIREBASE_APPCHECK_DEBUG_TOKEN?: string | boolean }).FIREBASE_APPCHECK_DEBUG_TOKEN =
          appCheckDebugToken === "true" ? true : appCheckDebugToken;
      }
      initializeAppCheck(app, {
        provider: new ReCaptchaV3Provider(appCheckSiteKey),
        isTokenAutoRefreshEnabled: true,
      });
    } catch (cause) {
      // App Check is defence in depth: a failed init must not lock the app out.
      console.warn("Firebase App Check could not be initialised.", cause);
    }
  }

  return app;
}

function connectEmulators(auth: Auth, db: Firestore, bucket: FirebaseStorage, fns: Functions) {
  if (!usingEmulators || emulatorsConnected) return;
  emulatorsConnected = true;
  try {
    connectAuthEmulator(auth, `http://${emulatorHost}:9099`, { disableWarnings: true });
    connectFirestoreEmulator(db, emulatorHost, 8080);
    connectStorageEmulator(bucket, emulatorHost, 9199);
    connectFunctionsEmulator(fns, emulatorHost, 5001);
  } catch (cause) {
    console.warn("Firebase emulators could not be connected.", cause);
  }
}

export function firebaseApp(): FirebaseApp {
  return browserApp();
}

export function firebaseAuth(): Auth {
  browserApp();
  if (!authInstance) {
    authInstance = getAuth(app as FirebaseApp);
    connectEmulators(authInstance, firestore(), firebaseStorage(), firebaseFunctions());
  }
  return authInstance;
}

export function firestore(): Firestore {
  browserApp();
  if (!firestoreInstance) firestoreInstance = getFirestore(app as FirebaseApp);
  return firestoreInstance;
}

export function firebaseStorage(): FirebaseStorage {
  browserApp();
  if (!storageInstance) storageInstance = getStorage(app as FirebaseApp);
  return storageInstance;
}

export function firebaseFunctions(): Functions {
  browserApp();
  if (!functionsInstance) functionsInstance = getFunctions(app as FirebaseApp);
  return functionsInstance;
}
