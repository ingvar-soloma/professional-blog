import { ref, watch, onUnmounted, type Ref } from 'vue';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  auth,
  db,
  isFirebaseConfigured,
  googleProvider,
} from '@resort/lib/firebase';
import type { AccessRequestStatus, PassSecret } from '@resort/types/pass';

export type AccessStatus =
  | 'unconfigured'
  | 'loading'
  | 'unauthenticated'
  | 'granted'
  | 'denied'
  | 'missing'
  | 'error';

export function usePassAuth(slugRef: Ref<string | null>) {
  const user = ref<User | null>(null);
  const authReady = ref(!isFirebaseConfigured);
  const status = ref<AccessStatus>(isFirebaseConfigured ? 'loading' : 'unconfigured');
  const requestState = ref<AccessRequestStatus | null>(null);
  const secret = ref<PassSecret | null>(null);
  const errorMessage = ref<string | null>(null);
  const busy = ref(false);

  async function logAccessAttempt(slug: string, currentUser: User) {
    if (!db || !currentUser.email) return;
    const reqRef = doc(db, 'access_requests', `${slug}_${currentUser.uid}`);
    try {
      const existing = await getDoc(reqRef);
      if (existing.exists()) {
        const existingStatus = existing.data()?.status as AccessRequestStatus | undefined;
        if (existingStatus === 'blocked') {
          requestState.value = 'blocked';
          return;
        }
      }

      await setDoc(
        reqRef,
        {
          slug,
          uid: currentUser.uid,
          email: currentUser.email,
          displayName: currentUser.displayName || currentUser.email.split('@')[0] || 'GUEST',
          status: 'pending',
          requestedAt: serverTimestamp(),
        },
        { merge: true },
      );
      requestState.value = 'pending';
    } catch {
      // If rules aren't deployed yet or user is blocked, keep denied state gracefully
    }
  }

  async function loadSecret(slug: string | null) {
    if (!isFirebaseConfigured || !db) {
      status.value = 'unconfigured';
      secret.value = null;
      return;
    }

    if (!authReady.value) {
      status.value = 'loading';
      return;
    }

    if (!user.value) {
      status.value = 'unauthenticated';
      requestState.value = null;
      secret.value = null;
      errorMessage.value = null;
      return;
    }

    if (!slug) {
      secret.value = null;
      return;
    }

    status.value = 'loading';
    errorMessage.value = null;

    try {
      const snap = await getDoc(doc(db, 'secrets', slug));
      if (!snap.exists()) {
        secret.value = null;
        requestState.value = null;
        status.value = 'missing';
        return;
      }

      const data = snap.data() as Partial<PassSecret>;
      secret.value = {
        allowedEmail: data.allowedEmail ?? '',
        blocked: Boolean(data.blocked),
        location: data.location ?? 'UNSPECIFIED SECTOR',
        wifiSsid: data.wifiSsid ?? '',
        wifiPass: data.wifiPass ?? '',
        wifiNetworks: Array.isArray(data.wifiNetworks) ? data.wifiNetworks : undefined,
        doorKeypad: data.doorKeypad ?? '',
        houseRules: Array.isArray(data.houseRules) ? data.houseRules : [],
        activeGames: Array.isArray(data.activeGames) ? data.activeGames : [],
        privateNote: typeof data.privateNote === 'string' && data.privateNote.trim() ? data.privateNote : undefined,
      };
      requestState.value = 'approved';
      status.value = 'granted';
    } catch (err: unknown) {
      secret.value = null;
      const code = (err as { code?: string })?.code || '';
      if (code === 'permission-denied') {
        status.value = 'denied';
        await logAccessAttempt(slug, user.value);
      } else {
        status.value = 'error';
        errorMessage.value = (err as Error)?.message || 'Unable to verify pass clearance.';
      }
    }
  }

  let unsubscribe: (() => void) | null = null;
  if (isFirebaseConfigured && auth) {
    unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      user.value = nextUser;
      authReady.value = true;
      await loadSecret(slugRef.value);
    });
  }

  watch(slugRef, (newSlug) => {
    if (authReady.value) {
      void loadSecret(newSlug);
    }
  });

  onUnmounted(() => {
    unsubscribe?.();
  });

  async function signInWithGoogle() {
    if (!auth || !googleProvider) {
      status.value = 'unconfigured';
      return;
    }

    busy.value = true;
    errorMessage.value = null;
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        errorMessage.value =
          code === 'auth/operation-not-allowed'
            ? 'Google Sign-In is not enabled in Firebase Console yet.'
            : (err as Error)?.message || 'Google authentication failed.';
      }
    } finally {
      busy.value = false;
    }
  }

  async function refreshClearance() {
    await loadSecret(slugRef.value);
  }

  async function signOutUser() {
    if (!auth) return;
    busy.value = true;
    errorMessage.value = null;
    try {
      await signOut(auth);
      secret.value = null;
      requestState.value = null;
      status.value = 'unauthenticated';
    } finally {
      busy.value = false;
    }
  }

  return {
    user,
    authReady,
    status,
    requestState,
    secret,
    errorMessage,
    busy,
    isFirebaseConfigured,
    signInWithGoogle,
    refreshClearance,
    signOutUser,
  };
}
