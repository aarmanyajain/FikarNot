import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import {
  AndroidImportance,
  AndroidNotificationVisibility,
} from 'expo-notifications';
import { Platform } from 'react-native';

export const CHECK_IN_CATEGORY = 'FIKAR_NOT_CHECK_IN';
export const ACTION_IM_OK = 'ACTION_IM_OK';
export const ACTION_NEED_HELP = 'ACTION_NEED_HELP';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

/**
 * Sets up Android notification channels (SOS high-priority + Check-in + Battery)
 * and registers lock-screen action buttons ("I'm OK" / "Need help").
 */
export async function configureNotificationSystem(): Promise<void> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('sos-alerts', {
      name: 'SOS Alerts',
      importance: AndroidImportance.MAX,
      vibrationPattern: [0, 500, 250, 500, 250, 500],
      lightColor: '#C62E34',
      lockscreenVisibility: AndroidNotificationVisibility.PUBLIC,
      bypassDnd: true,
    });

    await Notifications.setNotificationChannelAsync('check-ins', {
      name: 'Family Check-Ins',
      importance: AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 150, 250],
      lightColor: '#1F6F6B',
      lockscreenVisibility: AndroidNotificationVisibility.PUBLIC,
    });

    await Notifications.setNotificationChannelAsync('battery-reminders', {
      name: 'Battery Reminders',
      importance: AndroidImportance.DEFAULT,
      lightColor: '#F2B04A',
    });
  }

  await Notifications.setNotificationCategoryAsync(CHECK_IN_CATEGORY, [
    {
      identifier: ACTION_IM_OK,
      buttonTitle: "I'm OK",
      options: { opensAppToForeground: false },
    },
    {
      identifier: ACTION_NEED_HELP,
      buttonTitle: 'Need help',
      options: { opensAppToForeground: true, isDestructive: true },
    },
  ]);
}

/**
 * Requests notification permission and returns an Expo Push Token (backed by FCM on Android).
 */
export async function registerForPushTokenAsync(): Promise<string | null> {
  if (!Device.isDevice && Platform.OS !== 'web') {
    return null;
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    return null;
  }

  const projectId =
    Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId;

  try {
    const tokenData = await Notifications.getExpoPushTokenAsync(
      projectId ? { projectId } : undefined
    );
    return tokenData.data;
  } catch {
    // Expected in Expo Go / local dev without an EAS projectId; local notifications still work.
    return null;
  }
}

/**
 * Sends a push notification via Expo's free Push API (backed by FCM on Android).
 */
export async function sendExpoPushNotification(params: {
  toTokens: string[];
  title: string;
  body: string;
  channelId: 'sos-alerts' | 'check-ins' | 'battery-reminders';
  categoryId?: string;
  data?: Record<string, unknown>;
  priority?: 'default' | 'normal' | 'high';
}): Promise<void> {
  const validTokens = params.toTokens.filter((t) => t.startsWith('ExponentPushToken'));
  if (validTokens.length === 0) return;

  const messages = validTokens.map((to) => ({
    to,
    sound: 'default',
    title: params.title,
    body: params.body,
    channelId: params.channelId,
    categoryId: params.categoryId,
    priority: params.priority ?? 'high',
    data: params.data ?? {},
  }));

  try {
    await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(messages),
    });
  } catch {
    // Non-fatal network error; Firestore real-time listener still delivers state.
  }
}

/**
 * Schedules a local check-in notification with a unique ID and check-ins channel
 * so repeated check-ins always appear on Android.
 */
export async function triggerLocalCheckInNotification(
  senderName = 'Family',
  checkInId?: string
): Promise<void> {
  await Notifications.scheduleNotificationAsync({
    identifier: checkInId ?? `chk_${Date.now()}`,
    content: {
      title: `${senderName} is checking in`,
      body: 'Are you OK?',
      categoryIdentifier: CHECK_IN_CATEGORY,
      data: { type: 'check_in', senderName, checkInId },
    },
    trigger:
      Platform.OS === 'android'
        ? { channelId: 'check-ins' }
        : null,
  });
}

export async function triggerLocalConfirmationNotification(senderName = 'Family'): Promise<void> {
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Fikar Not',
      body: `Thanks, ${senderName} has been told`,
      data: { type: 'confirmation' },
    },
    trigger:
      Platform.OS === 'android'
        ? { channelId: 'check-ins' }
        : null,
  });
}

export async function triggerLocalBatteryNotification(batteryPercent: number): Promise<void> {
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Battery reminder',
      body: `Your phone is at ${batteryPercent}%. Please charge it`,
      data: { type: 'battery' },
    },
    trigger:
      Platform.OS === 'android'
        ? { channelId: 'battery-reminders' }
        : null,
  });
}
