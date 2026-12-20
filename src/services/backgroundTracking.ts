import * as Battery from 'expo-battery';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';

import { AsyncStorage } from '@/config/firebase';
import {
  ActivityEntry,
  fetchCircleOnce,
  getPronouns,
  loadLocalSession,
  updateCircleFields,
} from '@/services/careCircle';
import {
  sendExpoPushNotification,
  triggerLocalBatteryNotification,
} from '@/services/notifications';

export const BACKGROUND_LOCATION_TASK = 'FIKAR_NOT_BACKGROUND_LOCATION';

const LOW_BATTERY_THROTTLE_KEY = 'fikarnot:lastLowBatteryMs';
const LATE_NIGHT_THROTTLE_KEY = 'fikarnot:lastLateNightMs';
const TWO_HOURS_MS = 2 * 60 * 60 * 1000;

/**
 * Calculates distance in meters between two GPS coordinates using Haversine formula.
 */
export function distanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

function isQuietHoursNow(): boolean {
  const hour = new Date().getHours();
  return hour >= 22 || hour < 6;
}

TaskManager.defineTask(BACKGROUND_LOCATION_TASK, async ({ data, error }) => {
  if (error || !data) return;

  const { locations } = data as { locations?: Location.LocationObject[] };
  const latest = locations?.[0];
  if (!latest) return;

  const session = await loadLocalSession().catch(() => null);
  if (!session || session.mode !== 'elder' || !session.circleCode) return;

  let batteryPercent: number | undefined;
  try {
    const level = await Battery.getBatteryLevelAsync();
    if (level >= 0) {
      batteryPercent = Math.round(level * 100);
    }
  } catch {
    // Ignore battery read failure in background
  }

  const lat = latest.coords.latitude;
  const lng = latest.coords.longitude;
  const now = Date.now();
  const nowStr = new Date().toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });

  const circle = await fetchCircleOnce(session.circleCode);
  const patch: Record<string, unknown> = {
    latitude: lat,
    longitude: lng,
    lastSeenAtMs: now,
    ...(batteryPercent !== undefined ? { batteryPercent } : {}),
  };

  if (circle) {
    let nextActivities: ActivityEntry[] = [...circle.activities];
    const familyTokens = circle.familyMembers
      .map((m) => m.pushToken)
      .filter((t): t is string => Boolean(t));

    // Home safe-zone check
    const homeLoc = circle.homeLocation ?? { latitude: lat, longitude: lng };
    if (!circle.homeLocation) {
      patch.homeLocation = homeLoc;
    }
    const dist = distanceMeters(lat, lng, homeLoc.latitude, homeLoc.longitude);
    const isAtHome = dist <= circle.settings.safeZoneRadius;
    patch.locationLabel = isAtHome ? 'At home' : `${dist} m from home`;

    // Late-night departure alert
    if (circle.settings.lateNightAlert && isQuietHoursNow() && !isAtHome) {
      const lastLateStr = await AsyncStorage.getItem(LATE_NIGHT_THROTTLE_KEY);
      const lastLate = lastLateStr ? Number(lastLateStr) : 0;
      if (now - lastLate > TWO_HOURS_MS) {
        await AsyncStorage.setItem(LATE_NIGHT_THROTTLE_KEY, String(now));
        patch.status = 'attention';
        nextActivities = [
          {
            id: `late_${now}`,
            day: 'Today',
            category: 'attention',
            tone: 'amber',
            icon: 'schedule',
            title: `${circle.elderName} left home late at night`,
            time: nowStr,
            timestampMs: now,
          },
          ...nextActivities,
        ];
        if (familyTokens.length > 0) {
          await sendExpoPushNotification({
            toTokens: familyTokens,
            title: `${circle.elderName} left home`,
            body: `Currently ${dist} m from home at ${nowStr}.`,
            channelId: 'check-ins',
            data: { type: 'late_night', circleCode: circle.code },
          });
        }
      }
    }

    // Low-battery reminder (<= 15%)
    if (batteryPercent !== undefined && batteryPercent <= 15) {
      const lastBatStr = await AsyncStorage.getItem(LOW_BATTERY_THROTTLE_KEY);
      const lastBat = lastBatStr ? Number(lastBatStr) : 0;
      if (now - lastBat > TWO_HOURS_MS) {
        await AsyncStorage.setItem(LOW_BATTERY_THROTTLE_KEY, String(now));
        await triggerLocalBatteryNotification(batteryPercent).catch(() => {});
        nextActivities = [
          {
            id: `bat_${now}`,
            day: 'Today',
            category: 'attention',
            tone: 'amber',
            icon: 'battery-1-bar',
            title: `Phone battery low (${batteryPercent}%)`,
            time: nowStr,
            timestampMs: now,
          },
          ...nextActivities,
        ];
        if (familyTokens.length > 0) {
          const pronouns = getPronouns(circle.elderPronoun, circle.elderName);
          await sendExpoPushNotification({
            toTokens: familyTokens,
            title: `${circle.elderName}'s phone is at ${batteryPercent}%`,
            body: `Remind ${pronouns.obj} to charge ${pronouns.poss} phone.`,
            channelId: 'battery-reminders',
            data: { type: 'low_battery', circleCode: circle.code },
          });
        }
      }
    }

    patch.activities = nextActivities.slice(0, 30);
  }

  await updateCircleFields(session.circleCode, patch).catch(() => {});
});

export async function startElderBackgroundTracking(): Promise<boolean> {
  try {
    const fg = await Location.getForegroundPermissionsAsync();
    const bg = await Location.getBackgroundPermissionsAsync();
    if (fg.status !== 'granted' || bg.status !== 'granted') {
      return false;
    }

    const alreadyRunning = await Location.hasStartedLocationUpdatesAsync(
      BACKGROUND_LOCATION_TASK
    );
    if (alreadyRunning) return true;

    await Location.startLocationUpdatesAsync(BACKGROUND_LOCATION_TASK, {
      accuracy: Location.Accuracy.Balanced,
      timeInterval: 5 * 60 * 1000,
      distanceInterval: 100,
      showsBackgroundLocationIndicator: true,
      foregroundService: {
        notificationTitle: 'Fikar Not is keeping you connected',
        notificationBody: 'Sharing calm location updates with your family.',
        notificationColor: '#1F6F6B',
      },
    });
    return true;
  } catch {
    return false;
  }
}

export async function stopElderBackgroundTracking(): Promise<void> {
  try {
    const running = await Location.hasStartedLocationUpdatesAsync(
      BACKGROUND_LOCATION_TASK
    );
    if (running) {
      await Location.stopLocationUpdatesAsync(BACKGROUND_LOCATION_TASK);
    }
  } catch {
    // Ignore stop error
  }
}
