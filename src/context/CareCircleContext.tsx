import * as Notifications from 'expo-notifications';
import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import {
  distanceMeters,
  startElderBackgroundTracking,
  stopElderBackgroundTracking,
} from '@/services/backgroundTracking';
import {
  buildDefaultCircle,
  CircleDocument,
  clearLocalSession,
  createElderCircle,
  dispatchCheckIn,
  ElderPronoun,
  ensureDeviceUidAsync,
  generateSixDigitCode,
  joinFamilyCircle,
  loadLocalSession,
  LocalSession,
  respondToCheckIn,
  subscribeToCircle,
  triggerSosAlert,
  updateCircleFields,
} from '@/services/careCircle';
import {
  captureDeviceSnapshotAsync,
  requestLocationPermissionsAsync,
} from '@/services/location';
import {
  ACTION_IM_OK,
  ACTION_NEED_HELP,
  configureNotificationSystem,
  registerForPushTokenAsync,
  triggerLocalCheckInNotification,
  triggerLocalConfirmationNotification,
} from '@/services/notifications';

type CareCircleContextValue = {
  isHydrated: boolean;
  session: LocalSession | null;
  circle: CircleDocument;
  pendingCode: string;
  startElderPairing: () => Promise<string>;
  joinAsFamily: (
    code: string,
    elderName: string,
    memberName?: string,
    elderPronoun?: ElderPronoun
  ) => Promise<void>;
  sendCheckIn: (senderName?: string) => Promise<void>;
  replyToCheckIn: (reply: 'ok' | 'help') => Promise<void>;
  sendSos: () => Promise<void>;
  markNormal: () => Promise<void>;
  setSosResponder: (responderName: string) => Promise<void>;
  updateSettings: (
    partial: Partial<CircleDocument['settings']>
  ) => Promise<void>;
  updatePhones: (phones: { elderPhone?: string; familyPhone?: string }) => Promise<void>;
  updateElderPhoto: (photoUri: string | null) => Promise<void>;
  setCurrentSpotAsHome: () => Promise<void>;
  setElderNickname: (name: string) => void;
  refreshDeviceSnapshot: () => Promise<void>;
  requestAllElderPermissions: () => Promise<{
    location: boolean;
    notifications: boolean;
  }>;
  resetPairing: () => Promise<void>;
};

const DEFAULT_CODE = '482915';

const CareCircleContext = createContext<CareCircleContextValue | null>(null);

export function CareCircleProvider({ children }: { children: React.ReactNode }) {
  const [isHydrated, setIsHydrated] = useState(false);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [session, setSession] = useState<LocalSession | null>(null);
  const [pendingCode, setPendingCode] = useState(DEFAULT_CODE);
  const [circle, setCircle] = useState<CircleDocument>(() =>
    buildDefaultCircle(DEFAULT_CODE, 'local_elder', 'Nanaji')
  );
  const circleRef = useRef(circle);
  const lastNotifiedCheckInIdRef = useRef<string | null>(null);
  useEffect(() => {
    circleRef.current = circle;
  }, [circle]);

  // Hydrate saved session, sign in anonymously, & configure notifications
  useEffect(() => {
    let mounted = true;

    (async () => {
      await configureNotificationSystem().catch(() => {});
      await ensureDeviceUidAsync().catch(() => {});
      const saved = await loadLocalSession();
      if (!mounted) return;
      if (saved) {
        setSession(saved);
        setPendingCode(saved.circleCode);
        setCircle((prev) => ({
          ...prev,
          code: saved.circleCode,
          elderName: saved.elderName,
        }));
      }
      setIsAuthReady(true);
      setIsHydrated(true);
    })();

    const handleNotificationResponse = async (
      response: Notifications.NotificationResponse | null
    ) => {
      if (!response) return;
      const actionId = response.actionIdentifier;
      const data = response.notification.request.content.data as
        | { senderName?: string }
        | undefined;
      if (actionId === ACTION_IM_OK) {
        await respondToCheckIn(circleRef.current, 'ok').catch(() => {});
        await Notifications.dismissNotificationAsync(
          response.notification.request.identifier
        ).catch(() => {});
        await triggerLocalConfirmationNotification(data?.senderName ?? 'Family').catch(
          () => {}
        );
      } else if (actionId === ACTION_NEED_HELP) {
        await respondToCheckIn(circleRef.current, 'help').catch(() => {});
        await Notifications.dismissNotificationAsync(
          response.notification.request.identifier
        ).catch(() => {});
      }
    };

    Notifications.getLastNotificationResponseAsync()
      .then((last) => handleNotificationResponse(last))
      .catch(() => {});

    const receivedSub = Notifications.addNotificationReceivedListener((notification) => {
      const data = notification.request.content.data as
        | { checkInId?: string }
        | undefined;
      if (data?.checkInId) {
        lastNotifiedCheckInIdRef.current = data.checkInId;
      }
    });

    const sub = Notifications.addNotificationResponseReceivedListener((response) => {
      handleNotificationResponse(response);
    });

    const appStateSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        configureNotificationSystem().catch(() => {});
      }
    });

    return () => {
      mounted = false;
      receivedSub.remove();
      sub.remove();
      appStateSub.remove();
    };
  }, []);

  // Subscribe to real-time Firestore updates only after auth & pairing are ready
  useEffect(() => {
    const code = session?.circleCode;
    if (!isAuthReady || !code) return;
    const unsubscribe = subscribeToCircle(
      code,
      (remoteCircle) => {
        setCircle(remoteCircle);
        if (
          session?.mode === 'elder' &&
          remoteCircle.activeCheckIn &&
          remoteCircle.activeCheckIn.state === 'waiting' &&
          remoteCircle.activeCheckIn.id !== lastNotifiedCheckInIdRef.current
        ) {
          lastNotifiedCheckInIdRef.current = remoteCircle.activeCheckIn.id;
          triggerLocalCheckInNotification(
            remoteCircle.activeCheckIn.senderName || 'Family',
            remoteCircle.activeCheckIn.id
          ).catch(() => {});
        }
      },
      () => {
        // Ignore transient permission/network errors while offline or switching accounts
      }
    );
    return unsubscribe;
  }, [isAuthReady, session?.circleCode, session?.mode]);

  const startElderPairing = async (): Promise<string> => {
    const newCode = generateSixDigitCode();
    setPendingCode(newCode);
    const pushToken = await registerForPushTokenAsync().catch(() => null);
    const created = await createElderCircle(newCode, pushToken);
    setCircle(created);
    const saved = await loadLocalSession();
    setSession(saved);
    return newCode;
  };

  const joinAsFamily = async (
    code: string,
    elderName: string,
    memberName = 'Family',
    elderPronoun?: ElderPronoun
  ): Promise<void> => {
    const pushToken = await registerForPushTokenAsync().catch(() => null);
    const joined = await joinFamilyCircle(
      code,
      elderName,
      memberName,
      pushToken,
      elderPronoun
    );
    setCircle(joined);
    setPendingCode(code);
    const saved = await loadLocalSession();
    setSession(saved);
  };

  const sendCheckIn = async (senderName = 'Rohit'): Promise<void> => {
    const activeCheckIn = await dispatchCheckIn(circle, senderName);
    setCircle((prev) => ({ ...prev, activeCheckIn }));
  };

  const replyToCheckIn = async (reply: 'ok' | 'help'): Promise<void> => {
    await respondToCheckIn(circle, reply);
    const nowStr = new Date().toLocaleTimeString([], {
      hour: 'numeric',
      minute: '2-digit',
    });
    setCircle((prev) => ({
      ...prev,
      status: reply === 'ok' ? 'ok' : 'sos',
      lastSeenAtMs: Date.now(),
      lastCheckInText:
        reply === 'ok'
          ? `Last check-in: ${nowStr}, you said OK`
          : `SOS sent at ${nowStr}`,
      activeCheckIn: prev.activeCheckIn
        ? { ...prev.activeCheckIn, state: reply === 'ok' ? 'ok' : 'no_reply' }
        : null,
    }));
  };

  const sendSos = async (): Promise<void> => {
    const snapshot = await captureDeviceSnapshotAsync();
    await triggerSosAlert(circle, {
      latitude: snapshot.latitude,
      longitude: snapshot.longitude,
    });
    setCircle((prev) => ({
      ...prev,
      status: 'sos',
      lastSeenAtMs: Date.now(),
      latitude: snapshot.latitude ?? prev.latitude,
      longitude: snapshot.longitude ?? prev.longitude,
    }));
  };

  const markNormal = async (): Promise<void> => {
    setCircle((prev) => ({ ...prev, status: 'ok', sosResponder: null }));
    await updateCircleFields(circle.code, { status: 'ok', sosResponder: null }).catch(
      () => {}
    );
  };

  const setSosResponder = async (responderName: string): Promise<void> => {
    setCircle((prev) => ({ ...prev, sosResponder: responderName }));
    await updateCircleFields(circle.code, { sosResponder: responderName }).catch(
      () => {}
    );
  };

  const updateSettings = async (
    partial: Partial<CircleDocument['settings']>
  ): Promise<void> => {
    const nextSettings = { ...circle.settings, ...partial };
    setCircle((prev) => ({ ...prev, settings: nextSettings }));
    await updateCircleFields(circle.code, { settings: nextSettings }).catch(() => {});
  };

  const updatePhones = async (phones: {
    elderPhone?: string;
    familyPhone?: string;
  }): Promise<void> => {
    const nextElder = phones.elderPhone ?? circle.elderPhone;
    const nextFamily = phones.familyPhone ?? circle.familyPhone;
    setCircle((prev) => ({
      ...prev,
      elderPhone: nextElder,
      familyPhone: nextFamily,
    }));
    await updateCircleFields(circle.code, {
      elderPhone: nextElder,
      familyPhone: nextFamily,
    }).catch(() => {});
  };

  const updateElderPhoto = async (photoUri: string | null): Promise<void> => {
    setCircle((prev) => ({ ...prev, elderPhotoUri: photoUri }));
    const targetCode = session?.circleCode ?? circle.code;
    await updateCircleFields(targetCode, { elderPhotoUri: photoUri }).catch(() => {});
  };

  const setCurrentSpotAsHome = async (): Promise<void> => {
    if (circle.latitude == null || circle.longitude == null) return;
    const homeLocation = { latitude: circle.latitude, longitude: circle.longitude };
    setCircle((prev) => ({ ...prev, homeLocation, locationLabel: 'At home' }));
    await updateCircleFields(circle.code, {
      homeLocation,
      locationLabel: 'At home',
    }).catch(() => {});
  };

  const setElderNickname = (name: string) => {
    setCircle((prev) => ({ ...prev, elderName: name }));
  };

  const refreshDeviceSnapshot = async (): Promise<void> => {
    const snapshot = await captureDeviceSnapshotAsync();
    const battery = snapshot.batteryPercent ?? circle.batteryPercent;
    const lat = snapshot.latitude ?? circle.latitude;
    const lng = snapshot.longitude ?? circle.longitude;
    const homeLoc =
      circle.homeLocation ??
      (lat != null && lng != null ? { latitude: lat, longitude: lng } : null);

    let locationLabel = circle.locationLabel;
    if (lat != null && lng != null && homeLoc) {
      const dist = distanceMeters(lat, lng, homeLoc.latitude, homeLoc.longitude);
      locationLabel = dist <= circle.settings.safeZoneRadius ? 'At home' : `${dist} m from home`;
    }

    let pushToken = circle.elderPushToken;
    if (!pushToken) {
      pushToken = await registerForPushTokenAsync().catch(() => null);
    }

    setCircle((prev) => ({
      ...prev,
      batteryPercent: battery,
      latitude: lat,
      longitude: lng,
      homeLocation: homeLoc,
      locationLabel,
      elderPushToken: pushToken ?? prev.elderPushToken,
      lastSeenAtMs: Date.now(),
    }));

    const targetCode = session?.circleCode ?? circle.code;
    await updateCircleFields(targetCode, {
      batteryPercent: battery,
      latitude: lat,
      longitude: lng,
      homeLocation: homeLoc,
      locationLabel,
      ...(pushToken ? { elderPushToken: pushToken } : {}),
      lastSeenAtMs: Date.now(),
    }).catch(() => {});

    await startElderBackgroundTracking().catch(() => false);
  };

  const requestAllElderPermissions = async () => {
    await configureNotificationSystem().catch(() => {});
    const loc = await requestLocationPermissionsAsync().catch(() => ({
      foreground: false,
      background: false,
    }));
    if (loc.background) {
      await startElderBackgroundTracking().catch(() => false);
    }
    const token = await registerForPushTokenAsync().catch(() => null);
    const targetCode = session?.circleCode ?? circle.code;
    if (token && targetCode) {
      setCircle((prev) => ({ ...prev, elderPushToken: token }));
      await updateCircleFields(targetCode, { elderPushToken: token }).catch(() => {});
    }
    return {
      location: loc.foreground,
      notifications: Boolean(token),
    };
  };

  const resetPairing = async (): Promise<void> => {
    await stopElderBackgroundTracking().catch(() => {});
    await clearLocalSession();
    setSession(null);
  };

  return (
    <CareCircleContext.Provider
      value={{
        isHydrated,
        session,
        circle,
        pendingCode,
        startElderPairing,
        joinAsFamily,
        sendCheckIn,
        replyToCheckIn,
        sendSos,
        markNormal,
        setSosResponder,
        updateSettings,
        updatePhones,
        updateElderPhoto,
        setCurrentSpotAsHome,
        setElderNickname,
        refreshDeviceSnapshot,
        requestAllElderPermissions,
        resetPairing,
      }}>
      {children}
    </CareCircleContext.Provider>
  );
}

export function useCareCircle(): CareCircleContextValue {
  const ctx = useContext(CareCircleContext);
  if (!ctx) {
    throw new Error('useCareCircle must be used inside CareCircleProvider');
  }
  return ctx;
}
