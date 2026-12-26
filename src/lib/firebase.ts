import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  reauthenticateWithPopup,
  signOut,
  multiFactor,
  getMultiFactorResolver,
  TotpMultiFactorGenerator,
  type MultiFactorInfo,
  type MultiFactorResolver,
  type TotpSecret,
  type User,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  getDocFromServer,
} from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const storage = getStorage(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const BOOTSTRAPPED_ADMIN_EMAIL = 'toguy.baringaye@gmail.com';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export async function checkIsAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (
    user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()
  ) {
    return true;
  }
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function signInAdminWithGoogle(): Promise<User> {
  const credential = await signInWithPopup(auth, googleProvider);
  return credential.user;
}

export async function signOutAdmin(): Promise<void> {
  await signOut(auth);
}

export function getFirebaseAuthErrorCode(err: unknown): string | null {
  if (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    typeof (err as { code: unknown }).code === 'string'
  ) {
    return (err as { code: string }).code;
  }
  return null;
}

export function isMfaRequiredError(err: unknown): boolean {
  return getFirebaseAuthErrorCode(err) === 'auth/multi-factor-auth-required';
}

export function getMfaResolverFromError(err: unknown): MultiFactorResolver {
  return getMultiFactorResolver(auth, err as Parameters<typeof getMultiFactorResolver>[1]);
}

export function getTotpHintsFromResolver(
  resolver: MultiFactorResolver,
): MultiFactorInfo[] {
  return resolver.hints.filter(
    (hint) => hint.factorId === TotpMultiFactorGenerator.FACTOR_ID,
  );
}

export function isValidTotpCode(code: string): boolean {
  return /^\d{6}$/.test(code.trim());
}

export async function resolveTotpSignIn(
  resolver: MultiFactorResolver,
  hintUid: string,
  verificationCode: string,
): Promise<User> {
  const cleaned = verificationCode.replace(/\s+/g, '');
  const assertion = TotpMultiFactorGenerator.assertionForSignIn(
    hintUid,
    cleaned,
  );
  const credential = await resolver.resolveSignIn(assertion);
  return credential.user;
}

export function getEnrolledMfaFactors(user: User): MultiFactorInfo[] {
  try {
    return multiFactor(user).enrolledFactors;
  } catch {
    return [];
  }
}

export async function isCurrentSessionMfaVerified(
  user: User,
): Promise<boolean> {
  try {
    const tokenResult = await user.getIdTokenResult();
    const firebaseClaim = tokenResult.claims['firebase'] as
      | { sign_in_second_factor?: string }
      | undefined;
    return Boolean(firebaseClaim?.sign_in_second_factor);
  } catch {
    return false;
  }
}

export async function reauthenticateAdminWithGoogle(user: User): Promise<void> {
  await reauthenticateWithPopup(user, googleProvider);
}

export async function startTotpEnrollment(user: User): Promise<TotpSecret> {
  const session = await multiFactor(user).getSession();
  return TotpMultiFactorGenerator.generateSecret(session);
}

export async function finishTotpEnrollment(
  user: User,
  secret: TotpSecret,
  verificationCode: string,
  displayName = 'TOG Consult Admin',
): Promise<void> {
  const cleaned = verificationCode.replace(/\s+/g, '');
  const assertion = TotpMultiFactorGenerator.assertionForEnrollment(
    secret,
    cleaned,
  );
  await multiFactor(user).enroll(assertion, displayName);
}

export async function removeMfaFactor(
  user: User,
  factor: MultiFactorInfo,
): Promise<void> {
  await multiFactor(user).unenroll(factor);
}

export function getAuthErrorMessageFr(err: unknown): string {
  const code = getFirebaseAuthErrorCode(err);
  switch (code) {
    case 'auth/invalid-verification-code':
      return "Le code à 6 chiffres est incorrect. Vérifiez l'heure de votre téléphone et réessayez.";
    case 'auth/code-expired':
      return 'Le code a expiré. Saisissez le nouveau code affiché dans votre application.';
    case 'auth/operation-not-allowed':
      return "La double authentification TOTP n'est pas encore activée dans la console Firebase.";
    case 'auth/unsupported-first-factor':
      return "Le fournisseur de connexion actuel ne prend pas en charge la MFA tant qu'Identity Platform n'est pas activé.";
    case 'auth/requires-recent-login':
      return 'Par sécurité, veuillez reconfirmer votre connexion Google avant de modifier la MFA.';
    case 'auth/unverified-email':
      return "L'adresse e-mail du compte doit être vérifiée avant d'activer la MFA.";
    case 'auth/maximum-second-factor-count-exceeded':
      return 'Le nombre maximal de facteurs MFA autorisés est atteint sur ce compte.';
    case 'auth/too-many-requests':
      return 'Trop de tentatives. Patientez quelques instants avant de réessayer.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'La fenêtre de connexion Google a été fermée avant la validation.';
    case 'auth/popup-blocked':
      return 'La fenêtre popup a été bloquée par votre navigateur. Autorisez les popups pour ce site.';
    case 'auth/network-request-failed':
      return 'Erreur réseau. Vérifiez votre connexion Internet et réessayez.';
    default:
      return "L'opération de sécurité n'a pas pu aboutir. Veuillez réessayer.";
  }
}

export function generateSlug(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 120);
}
