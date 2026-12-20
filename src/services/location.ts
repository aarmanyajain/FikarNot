import * as Battery from 'expo-battery';
import * as Location from 'expo-location';

export type DeviceSnapshot = {
  latitude: number | null;
  longitude: number | null;
  batteryPercent: number | null;
};

/**
 * Requests foreground & background location permissions cleanly.
 */
export async function requestLocationPermissionsAsync(): Promise<{
  foreground: boolean;
  background: boolean;
}> {
  const fg = await Location.requestForegroundPermissionsAsync();
  if (fg.status !== 'granted') {
    return { foreground: false, background: false };
  }

  const bg = await Location.requestBackgroundPermissionsAsync().catch(() => ({
    status: 'denied' as const,
  }));

  return {
    foreground: true,
    background: bg.status === 'granted',
  };
}

/**
 * Reads current GPS coordinates and battery percentage from the device.
 */
export async function captureDeviceSnapshotAsync(): Promise<DeviceSnapshot> {
  let latitude: number | null = null;
  let longitude: number | null = null;
  let batteryPercent: number | null = null;

  try {
    const perm = await Location.getForegroundPermissionsAsync();
    if (perm.status === 'granted') {
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      latitude = pos.coords.latitude;
      longitude = pos.coords.longitude;
    }
  } catch {
    // Location unavailable on emulator or GPS disabled
  }

  try {
    const level = await Battery.getBatteryLevelAsync();
    if (level >= 0) {
      batteryPercent = Math.round(level * 100);
    }
  } catch {
    // Battery API unavailable on web
  }

  return { latitude, longitude, batteryPercent };
}
