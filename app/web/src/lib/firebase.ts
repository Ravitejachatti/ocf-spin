import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  signOut,
  type ConfirmationResult,
} from 'firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export function isFirebaseOtpEnabled(): boolean {
  return Boolean(
    firebaseConfig.apiKey &&
      firebaseConfig.authDomain &&
      firebaseConfig.projectId &&
      firebaseConfig.appId,
  );
}

let recaptchaVerifier: RecaptchaVerifier | null = null;
let confirmationResult: ConfirmationResult | null = null;

function getFirebaseAuth() {
  if (getApps().length === 0) {
    initializeApp(firebaseConfig);
  }
  return getAuth();
}

export function clearFirebaseRecaptcha() {
  if (recaptchaVerifier) {
    try {
      recaptchaVerifier.clear();
    } catch {
      // ignore if DOM container already unmounted
    }
    recaptchaVerifier = null;
  }
}

// Sends a 6-digit SMS OTP via Firebase Phone Auth (+91 prefix for 10-digit Indian numbers).
export async function sendFirebaseOtp(mobileNumber: string, containerId = 'recaptcha-container'): Promise<void> {
  const auth = getFirebaseAuth();
  clearFirebaseRecaptcha();
  recaptchaVerifier = new RecaptchaVerifier(auth, containerId, { size: 'invisible' });
  const e164 = mobileNumber.startsWith('+') ? mobileNumber : `+91${mobileNumber.replace(/\D/g, '')}`;
  confirmationResult = await signInWithPhoneNumber(auth, e164, recaptchaVerifier);
}

// Verifies the 6-digit code, returns a short-lived Firebase ID token, and immediately
// signs out of Firebase client (app uses its own JWT session).
export async function confirmFirebaseOtp(code: string): Promise<string> {
  if (!confirmationResult) {
    throw new Error('OTP session expired — please request a new code.');
  }
  const auth = getFirebaseAuth();
  const credential = await confirmationResult.confirm(code);
  const idToken = await credential.user.getIdToken(true);
  confirmationResult = null;
  clearFirebaseRecaptcha();
  await signOut(auth).catch(() => undefined);
  return idToken;
}
