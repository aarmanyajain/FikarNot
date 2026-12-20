import { signInAnonymously } from 'firebase/auth';
import {
  doc,
  getDoc,
  onSnapshot,
  setDoc,
  updateDoc,
} from 'firebase/firestore';

import { AsyncStorage, auth, db, isFirebaseConfigured } from '@/config/firebase';
import { sendExpoPushNotification } from '@/services/notifications';

const SESSION_KEY = 'fikarnot:session:v1';

export type AppMode = 'elder' | 'family';

export type ActivityEntry = {
  id: string;
  day: 'Today' | 'Yesterday';
  category: 'attention' | 'checkins';
  tone: 'sage' | 'amber' | 'coral';
  icon: 'check-circle' | 'schedule' | 'home' | 'battery-1-bar' | 'sos';
  title: string;
  time: string;
  timestampMs: number;
};

export type ElderPronoun = 'he' | 'she';

export type CircleDocument = {
  code: string;
  elderUid: string;
  elderName: string;
  elderPronoun?: ElderPronoun;
  elderPhotoUri?: string | null;
  elderPhone: string;
  familyPhone: string;
  createdAtMs: number;
  elderPushToken: string | null;
  familyMembers: { uid: string; name: string; pushToken: string | null }[];
  status: 'ok' | 'attention' | 'sos';
  statusMessage: string;
  batteryPercent: number;
  locationLabel: string;
  latitude: number | null;
  longitude: number | null;
  homeLocation: { latitude: number; longitude: number } | null;
  lastSeenAtMs: number;
  lastCheckInText: string;
  activeCheckIn: {
    id: string;
    senderName: string;
    startedAtMs: number;
    state: 'waiting' | 'ok' | 'no_reply';
  } | null;
  sosResponder: string | null;
  settings: {
    inactivityHours: number;
    safeZoneRadius: number;
    lateNightAlert: boolean;
  };
  activities: ActivityEntry[];
};

export type LocalSession = {
  mode: AppMode;
  circleCode: string;
  elderName: string;
  memberName: string;
  uid: string;
};

export async function ensureDeviceUidAsync(): Promise<string> {
  if (isFirebaseConfigured && auth) {
    if (auth.currentUser) return auth.currentUser.uid;
    try {
      const cred = await signInAnonymously(auth);
      return cred.user.uid;
    } catch {
      // Fallback to local UID if anonymous auth is disabled in console
    }
  }
  const existing = await AsyncStorage.getItem('fikarnot:uid');
  if (existing) return existing;
  const generated = `local_${Math.random().toString(36).slice(2, 10)}`;
  await AsyncStorage.setItem('fikarnot:uid', generated);
  return generated;
}

export async function saveLocalSession(session: LocalSession): Promise<void> {
  await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export async function loadLocalSession(): Promise<LocalSession | null> {
  const raw = await AsyncStorage.getItem(SESSION_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as LocalSession;
  } catch {
    return null;
  }
}

export async function clearLocalSession(): Promise<void> {
  await AsyncStorage.removeItem(SESSION_KEY);
}

export function inferPronounFromName(name: string): ElderPronoun {
  const normalized = name.trim().toLowerCase();
  const femaleKeywords = [
    'mom',
    'mum',
    'mummy',
    'mother',
    'maa',
    'ma',
    'amma',
    'aai',
    'nani',
    'dadi',
    'grandma',
    'grandmother',
    'nana ji',
    'bua',
    'masi',
    'mausi',
    'chachi',
    'tai',
    'didi',
    'aunt',
    'aunty',
  ];
  if (femaleKeywords.some((kw) => normalized === kw || normalized.startsWith(`${kw} `))) {
    return 'she';
  }
  return 'he';
}

export function getPronouns(pronoun?: ElderPronoun, elderName?: string) {
  const resolved = pronoun ?? inferPronounFromName(elderName ?? '');
  if (resolved === 'she') {
    return {
      subj: 'she',
      subjCap: 'She',
      obj: 'her',
      poss: 'her',
      possCap: 'Her',
    };
  }
  return {
    subj: 'he',
    subjCap: 'He',
    obj: 'him',
    poss: 'his',
    possCap: 'His',
  };
}

export function getPrimaryFamilyName(circle: CircleDocument, fallback = 'Family'): string {
  const first = circle.familyMembers[0]?.name?.trim();
  return first || fallback;
}

export function getLearningProgress(createdAtMs?: number): {
  day: number;
  totalDays: number;
  percent: number;
} {
  const totalDays = 7;
  if (!createdAtMs) {
    return { day: 1, totalDays, percent: 14 };
  }
  const elapsedDays = Math.floor(Math.max(0, Date.now() - createdAtMs) / 86_400_000);
  const day = Math.min(totalDays, Math.max(1, elapsedDays + 1));
  const percent = Math.round((day / totalDays) * 100);
  return { day, totalDays, percent };
}

export function generateSixDigitCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

function formatNowTime(): string {
  return new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export function buildDefaultCircle(code: string, elderUid: string, elderName = 'Nanaji'): CircleDocument {
  const now = Date.now();
  return {
    code,
    elderUid,
    elderName,
    elderPronoun: inferPronounFromName(elderName),
    elderPhotoUri: null,
    elderPhone: '',
    familyPhone: '',
    createdAtMs: now,
    elderPushToken: null,
    familyMembers: [],
    status: 'ok',
    statusMessage: 'At home',
    batteryPercent: 100,
    locationLabel: 'At home',
    latitude: null,
    longitude: null,
    homeLocation: null,
    lastSeenAtMs: now,
    lastCheckInText: 'No check-ins yet today',
    activeCheckIn: null,
    sosResponder: null,
    settings: {
      inactivityHours: 4,
      safeZoneRadius: 250,
      lateNightAlert: true,
    },
    activities: [],
  };
}

export async function createElderCircle(
  code: string,
  pushToken: string | null
): Promise<CircleDocument> {
  const uid = await ensureDeviceUidAsync();
  const circle = buildDefaultCircle(code, uid, 'Nanaji');
  circle.elderPushToken = pushToken;

  if (isFirebaseConfigured && db) {
    await setDoc(doc(db, 'circles', code), circle, { merge: true });
  }

  await saveLocalSession({
    mode: 'elder',
    circleCode: code,
    elderName: 'Nanaji',
    memberName: 'Nanaji',
    uid,
  });

  return circle;
}

export async function joinFamilyCircle(
  code: string,
  elderName: string,
  memberName: string,
  pushToken: string | null,
  elderPronoun?: ElderPronoun
): Promise<CircleDocument> {
  const uid = await ensureDeviceUidAsync();
  const cleanName = elderName.trim() || 'Nanaji';
  const cleanMember = memberName.trim() || 'Family';
  const resolvedPronoun = elderPronoun ?? inferPronounFromName(cleanName);

  if (isFirebaseConfigured && db) {
    const ref = doc(db, 'circles', code);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      throw new Error('CODE_NOT_FOUND');
    }

    const existing = snap.data() as CircleDocument;
    const filtered = existing.familyMembers.filter((m) => m.uid !== uid);
    const updatedMembers = [...filtered, { uid, name: cleanMember, pushToken }];
    await updateDoc(ref, {
      elderName: cleanName,
      elderPronoun: resolvedPronoun,
      familyMembers: updatedMembers,
    });
    await saveLocalSession({
      mode: 'family',
      circleCode: code,
      elderName: cleanName,
      memberName: cleanMember,
      uid,
    });
    return {
      ...existing,
      elderName: cleanName,
      elderPronoun: resolvedPronoun,
      familyMembers: updatedMembers,
    };
  }

  await saveLocalSession({
    mode: 'family',
    circleCode: code,
    elderName: cleanName,
    memberName: cleanMember,
    uid,
  });
  return buildDefaultCircle(code, 'local_elder', cleanName);
}

export function subscribeToCircle(
  code: string,
  onData: (circle: CircleDocument) => void,
  onError?: (err: Error) => void
): () => void {
  if (!isFirebaseConfigured || !db || !code) {
    return () => {};
  }

  const ref = doc(db, 'circles', code);
  return onSnapshot(
    ref,
    (snap) => {
      if (snap.exists()) {
        onData(snap.data() as CircleDocument);
      }
    },
    (error) => {
      onError?.(error);
    }
  );
}

export async function dispatchCheckIn(
  circle: CircleDocument,
  senderName: string
): Promise<CircleDocument['activeCheckIn']> {
  const checkIn: NonNullable<CircleDocument['activeCheckIn']> = {
    id: `chk_${Date.now()}`,
    senderName,
    startedAtMs: Date.now(),
    state: 'waiting',
  };

  let targetPushToken = circle.elderPushToken;

  if (isFirebaseConfigured && db) {
    const ref = doc(db, 'circles', circle.code);
    const snap = await getDoc(ref).catch(() => null);
    if (snap?.exists()) {
      const latest = snap.data() as CircleDocument;
      targetPushToken = latest.elderPushToken ?? targetPushToken;
    }
    await updateDoc(ref, {
      activeCheckIn: checkIn,
    });
  }

  if (targetPushToken) {
    await sendExpoPushNotification({
      toTokens: [targetPushToken],
      title: `${senderName} is checking in`,
      body: 'Are you OK?',
      channelId: 'check-ins',
      categoryId: 'FIKAR_NOT_CHECK_IN',
      data: {
        type: 'check_in',
        circleCode: circle.code,
        senderName,
        checkInId: checkIn.id,
      },
    });
  }

  return checkIn;
}

export async function respondToCheckIn(
  circle: CircleDocument,
  reply: 'ok' | 'help'
): Promise<void> {
  const nowStr = formatNowTime();
  const isOk = reply === 'ok';
  const entry: ActivityEntry = {
    id: `act_${Date.now()}`,
    day: 'Today',
    category: isOk ? 'checkins' : 'attention',
    tone: isOk ? 'sage' : 'coral',
    icon: isOk ? 'check-circle' : 'sos',
    title: isOk ? `${circle.elderName} replied: I'm OK` : `${circle.elderName} needs help`,
    time: nowStr,
    timestampMs: Date.now(),
  };

  const nextActivities = [entry, ...circle.activities].slice(0, 30);

  if (isFirebaseConfigured && db) {
    await updateDoc(doc(db, 'circles', circle.code), {
      status: isOk ? 'ok' : 'sos',
      lastSeenAtMs: Date.now(),
      lastCheckInText: isOk
        ? `Last check-in: ${nowStr}, you said OK`
        : `SOS sent at ${nowStr}`,
      activeCheckIn: circle.activeCheckIn
        ? { ...circle.activeCheckIn, state: isOk ? 'ok' : 'no_reply' }
        : null,
      activities: nextActivities,
    });
  }

  const familyTokens = circle.familyMembers
    .map((m) => m.pushToken)
    .filter((t): t is string => Boolean(t));

  if (familyTokens.length > 0) {
    await sendExpoPushNotification({
      toTokens: familyTokens,
      title: isOk ? `${circle.elderName} is OK` : `${circle.elderName} needs help`,
      body: isOk
        ? `${circle.elderName} tapped "I'm OK" at ${nowStr}.`
        : 'SOS pressed. Tap to call now.',
      channelId: isOk ? 'check-ins' : 'sos-alerts',
      priority: 'high',
      data: { type: isOk ? 'check_in_ok' : 'sos', circleCode: circle.code },
    });
  }
}

export async function triggerSosAlert(
  circle: CircleDocument,
  coords?: { latitude: number | null; longitude: number | null }
): Promise<void> {
  const nowStr = formatNowTime();
  const entry: ActivityEntry = {
    id: `sos_${Date.now()}`,
    day: 'Today',
    category: 'attention',
    tone: 'coral',
    icon: 'sos',
    title: `${circle.elderName} pressed SOS`,
    time: nowStr,
    timestampMs: Date.now(),
  };

  if (isFirebaseConfigured && db) {
    await updateDoc(doc(db, 'circles', circle.code), {
      status: 'sos',
      sosResponder: null,
      lastSeenAtMs: Date.now(),
      latitude: coords?.latitude ?? circle.latitude,
      longitude: coords?.longitude ?? circle.longitude,
      activities: [entry, ...circle.activities].slice(0, 30),
    });
  }

  const familyTokens = circle.familyMembers
    .map((m) => m.pushToken)
    .filter((t): t is string => Boolean(t));

  if (familyTokens.length > 0) {
    await sendExpoPushNotification({
      toTokens: familyTokens,
      title: `${circle.elderName} needs help`,
      body: `SOS pressed at ${nowStr}. Tap to call now.`,
      channelId: 'sos-alerts',
      priority: 'high',
      data: { type: 'sos', circleCode: circle.code },
    });
  }
}

export async function fetchCircleOnce(code: string): Promise<CircleDocument | null> {
  if (!isFirebaseConfigured || !db || !code) return null;
  try {
    const snap = await getDoc(doc(db, 'circles', code));
    return snap.exists() ? (snap.data() as CircleDocument) : null;
  } catch {
    return null;
  }
}

export async function updateCircleFields(
  code: string,
  fields: Partial<CircleDocument>
): Promise<void> {
  if (isFirebaseConfigured && db && code) {
    await updateDoc(doc(db, 'circles', code), fields);
  }
}
