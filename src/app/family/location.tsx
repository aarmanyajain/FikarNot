import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LiveOsmMap } from '@/components/fikar-not/LiveOsmMap';
import { Palette, Radii, Space, Typography } from '@/constants/design-system';
import { useCareCircle } from '@/context/CareCircleContext';

function formatUpdatedAgo(lastSeenAtMs: number, nowMs: number): string {
  const mins = Math.max(0, Math.round((nowMs - lastSeenAtMs) / 60_000));
  if (mins < 1) return 'Updated just now';
  if (mins === 1) return 'Updated 1 min ago';
  return `Updated ${mins} min ago`;
}

export default function LiveLocationMapScreen() {
  const router = useRouter();
  const { circle, refreshDeviceSnapshot } = useCareCircle();
  const displayName = circle.elderName.trim() || 'Nanaji';

  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);

  const lat = circle.latitude ?? 28.4595;
  const lng = circle.longitude ?? 77.0266;
  const hasRealFix = circle.latitude != null && circle.longitude != null;
  const isStale = nowMs - circle.lastSeenAtMs > 15 * 60_000;
  const [forceStalePreview, setForceStalePreview] = useState(false);

  const showStaleBanner = !hasRealFix || isStale || forceStalePreview;
  const statusLabel = formatUpdatedAgo(circle.lastSeenAtMs, nowMs);

  const handleCall = () => {
    const phone = circle.elderPhone.trim();
    if (!phone) {
      Alert.alert(
        `Add ${displayName}'s number`,
        `Set ${displayName}'s phone number in Settings to call directly.`
      );
      return;
    }
    Linking.openURL(`tel:${phone}`).catch(() => {
      Alert.alert(`Calling ${displayName}`, `Opening phone dialer for ${displayName}.`);
    });
  };

  const handleOpenMaps = () => {
    Linking.openURL(`https://maps.google.com/?q=${lat},${lng}`).catch(() => {
      Alert.alert('Google Maps', 'Could not open Google Maps.');
    });
  };

  const handleLiveRefresh = async () => {
    setForceStalePreview(false);
    await refreshDeviceSnapshot().catch(() => {});
  };

  return (
    <View style={styles.root}>
      {/* Full-screen Interactive OpenStreetMap */}
      <View style={StyleSheet.absoluteFill}>
        <LiveOsmMap
          latitude={lat}
          longitude={lng}
          homeLatitude={circle.homeLocation?.latitude}
          homeLongitude={circle.homeLocation?.longitude}
          safeZoneRadius={circle.settings.safeZoneRadius}
          elderName={displayName}
          statusLabel={statusLabel}
          interactive
        />
      </View>

      <SafeAreaView style={styles.overlay} edges={['top', 'bottom']} pointerEvents="box-none">
        {/* Top Bar + Stale State Amber Banner */}
        <View style={styles.topSection} pointerEvents="box-none">
          <View style={styles.topBar} pointerEvents="box-none">
            <Pressable
              onPress={() => router.back()}
              accessibilityRole="button"
              accessibilityLabel="Go back"
              style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}>
              <MaterialIcons name="arrow-back" size={24} color={Palette.onSurface} />
            </Pressable>

            <View style={styles.livePill}>
              <Text style={styles.livePillText}>
                {hasRealFix ? statusLabel : 'Waiting for GPS'}
              </Text>
            </View>
          </View>

          {showStaleBanner ? (
            <View style={styles.staleBanner}>
              <MaterialIcons name="wifi-off" size={20} color={Palette.onAmberContainer} />
              <Text style={styles.staleText}>
                {hasRealFix
                  ? `${statusLabel}, phone may be offline`
                  : 'Waiting for first GPS fix from Elder device'}
              </Text>
            </View>
          ) : null}
        </View>

        {/* Bottom Sheet */}
        <View style={styles.bottomSheet}>
          <View style={styles.sheetHeader}>
            <View style={styles.statusRow}>
              <View style={styles.sageDot} />
              <Text style={styles.sheetTitle}>{circle.locationLabel}</Text>
            </View>
            <View style={styles.batteryPill}>
              <MaterialIcons name="battery-5-bar" size={18} color={Palette.onSageContainer} />
              <Text style={styles.batteryText}>{circle.batteryPercent}%</Text>
            </View>
          </View>

          <View style={styles.sheetActions}>
            <Pressable
              onPress={handleLiveRefresh}
              accessibilityRole="button"
              style={({ pressed }) => [styles.actionLive, pressed && styles.pressed]}>
              <MaterialIcons name="my-location" size={22} color={Palette.onPrimaryContainer} />
              <Text style={styles.actionLiveText}>Live</Text>
            </Pressable>

            <Pressable
              onPress={handleCall}
              accessibilityRole="button"
              style={({ pressed }) => [styles.actionCall, pressed && styles.pressed]}>
              <MaterialIcons name="call" size={22} color={Palette.onPrimary} />
              <Text style={styles.actionCallText}>Call</Text>
            </Pressable>

            <Pressable
              onPress={handleOpenMaps}
              accessibilityRole="button"
              style={({ pressed }) => [styles.actionMaps, pressed && styles.pressed]}>
              <MaterialIcons name="map" size={22} color={Palette.onSurface} />
              <Text style={styles.actionMapsText}>Google Maps</Text>
            </Pressable>
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Palette.surface,
  },
  overlay: {
    flex: 1,
    padding: Space.md,
    justifyContent: 'space-between',
  },
  topSection: {
    gap: Space.sm,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    width: 48,
    height: 48,
    borderRadius: Radii.full,
    backgroundColor: Palette.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: Palette.outlineVariant,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
  },
  livePill: {
    paddingHorizontal: Space.md,
    paddingVertical: Space.xs,
    borderRadius: Radii.full,
    backgroundColor: Palette.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: Palette.outlineVariant,
    elevation: 2,
  },
  livePillText: {
    ...Typography.labelMd,
    color: Palette.primary,
    fontVariant: ['tabular-nums'],
  },
  staleBanner: {
    backgroundColor: Palette.amberContainer,
    borderWidth: 1,
    borderColor: Palette.amber,
    borderRadius: Radii.xl,
    paddingHorizontal: Space.md,
    paddingVertical: Space.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    elevation: 2,
  },
  staleText: {
    ...Typography.bodyMd,
    color: Palette.onAmberContainer,
    flex: 1,
    fontVariant: ['tabular-nums'],
  },
  bottomSheet: {
    backgroundColor: Palette.surfaceContainerLowest,
    borderRadius: Radii.xl,
    padding: Space.lg,
    borderWidth: 1,
    borderColor: Palette.outlineVariant,
    gap: Space.md,
    elevation: 6,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Space.md,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
  },
  sageDot: {
    width: 12,
    height: 12,
    borderRadius: Radii.full,
    backgroundColor: Palette.sage,
  },
  sheetTitle: {
    ...Typography.headlineMd,
    color: Palette.onSurface,
  },
  batteryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.xs,
    paddingHorizontal: Space.md,
    paddingVertical: Space.xs,
    borderRadius: Radii.full,
    backgroundColor: Palette.sageContainer,
  },
  batteryText: {
    ...Typography.labelMd,
    color: Palette.onSageContainer,
    fontVariant: ['tabular-nums'],
  },
  sheetActions: {
    flexDirection: 'row',
    gap: Space.sm,
  },
  actionLive: {
    flex: 1,
    minHeight: 56,
    paddingHorizontal: Space.sm,
    borderRadius: Radii.lg,
    backgroundColor: Palette.primaryContainer,
    borderWidth: 1,
    borderColor: Palette.primary,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.xs,
  },
  actionLiveText: {
    ...Typography.labelMd,
    color: Palette.onPrimaryContainer,
  },
  actionCall: {
    flex: 1,
    minHeight: 56,
    paddingHorizontal: Space.sm,
    borderRadius: Radii.lg,
    backgroundColor: Palette.primary,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.xs,
  },
  actionCallText: {
    ...Typography.labelMd,
    color: Palette.onPrimary,
  },
  actionMaps: {
    flex: 1,
    minHeight: 56,
    paddingHorizontal: Space.sm,
    borderRadius: Radii.lg,
    backgroundColor: Palette.surfaceContainerLow,
    borderWidth: 1,
    borderColor: Palette.outlineVariant,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.xs,
  },
  actionMapsText: {
    ...Typography.labelMd,
    color: Palette.onSurface,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.9,
  },
});
