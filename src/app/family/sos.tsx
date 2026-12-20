import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import { Alert, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LiveOsmMap } from '@/components/fikar-not/LiveOsmMap';

import { Palette, Radii, Space, Typography } from '@/constants/design-system';
import { useCareCircle } from '@/context/CareCircleContext';
import { distanceMeters } from '@/services/backgroundTracking';
import { getPrimaryFamilyName, getPronouns } from '@/services/careCircle';

export default function SosAlertScreen() {
  const router = useRouter();
  const { circle, session, markNormal, setSosResponder } = useCareCircle();
  const displayName = circle.elderName.trim() || 'Nanaji';
  const memberName = session?.memberName?.trim() || getPrimaryFamilyName(circle, 'Family');
  const pronouns = getPronouns(circle.elderPronoun, displayName);
  const [onMyWay, setOnMyWay] = useState(false);

  const distanceText =
    circle.latitude != null &&
    circle.longitude != null &&
    circle.homeLocation != null
      ? `${distanceMeters(
          circle.latitude,
          circle.longitude,
          circle.homeLocation.latitude,
          circle.homeLocation.longitude
        )} m from home`
      : 'Near home';

  const handleCallElder = () => {
    setSosResponder(`${memberName} is calling ${pronouns.obj}`).catch(() => {});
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

  const handleOnMyWay = () => {
    const next = !onMyWay;
    setOnMyWay(next);
    setSosResponder(
      next
        ? `${memberName} is on the way`
        : `${memberName} is calling ${pronouns.obj}`
    ).catch(() => {});
  };

  const handleCall112 = () => {
    Alert.alert('Call emergency services (112)?', 'This will open your phone dialer to call 112.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Call 112',
        style: 'destructive',
        onPress: () => {
          Linking.openURL('tel:112').catch(() => {});
        },
      },
    ]);
  };

  const handleClose = () => {
    markNormal().catch(() => {});
    router.back();
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <StatusBar style="light" />

      {/* Coral-Red Top Alert Header */}
      <View style={styles.header}>
        <Pressable
          onPress={handleClose}
          accessibilityRole="button"
          accessibilityLabel="Close SOS alert"
          style={styles.closeButton}>
          <MaterialIcons name="arrow-back" size={24} color={Palette.onCoralDeep} />
        </Pressable>

        <View style={styles.sosBadge}>
          <MaterialIcons name="sos" size={36} color={Palette.onCoralDeep} />
        </View>
        <Text style={styles.headerTitle}>{displayName} needs help</Text>
        <Text style={styles.headerSub}>
          SOS pressed just now · {circle.locationLabel}
        </Text>
      </View>

      {/* Map Preview + Family Coordination Banner */}
      <View style={styles.middleSection}>
        <View style={styles.coordBanner}>
          <View style={styles.rohitAvatar}>
            <Text style={styles.rohitInitial}>{memberName.charAt(0).toUpperCase()}</Text>
          </View>
          <Text style={styles.coordText}>
            {circle.sosResponder ??
              (onMyWay
                ? `You are on your way · ${memberName} is calling ${pronouns.obj}`
                : `${memberName} is calling ${pronouns.obj}`)}
          </Text>
        </View>

        <View style={styles.mapCard}>
          <LiveOsmMap
            latitude={circle.latitude ?? 28.4595}
            longitude={circle.longitude ?? 77.0266}
            homeLatitude={circle.homeLocation?.latitude}
            homeLongitude={circle.homeLocation?.longitude}
            safeZoneRadius={circle.settings.safeZoneRadius}
            elderName={displayName}
            statusLabel="SOS"
            isSos
            interactive={false}
          />
          <View style={styles.distancePill}>
            <Text style={styles.distanceText}>{distanceText}</Text>
          </View>
        </View>
      </View>

      {/* Actions: Giant Call Nanaji + Secondary I'm on my way & Call 112 */}
      <View style={styles.footer}>
        <Pressable
          onPress={handleCallElder}
          accessibilityRole="button"
          style={({ pressed }) => [styles.primaryCallBtn, pressed && styles.pressed]}>
          <MaterialIcons name="call" size={26} color={Palette.onCoralDeep} />
          <Text style={styles.primaryCallText}>Call {displayName}</Text>
        </Pressable>

        <View style={styles.secondaryRow}>
          <Pressable
            onPress={handleOnMyWay}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.onMyWayBtn,
              onMyWay && styles.onMyWayActive,
              pressed && styles.pressed,
            ]}>
            <MaterialIcons
              name="directions-car"
              size={20}
              color={onMyWay ? Palette.onPrimary : Palette.primary}
            />
            <Text style={[styles.onMyWayText, onMyWay && styles.onMyWayTextActive]}>
              {onMyWay ? 'On my way' : "I'm on my way"}
            </Text>
          </Pressable>

          <Pressable
            onPress={handleCall112}
            accessibilityRole="button"
            style={({ pressed }) => [styles.call112Btn, pressed && styles.pressed]}>
            <MaterialIcons name="local-hospital" size={20} color={Palette.coralDeep} />
            <Text style={styles.call112Text}>Call 112</Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Palette.surface,
    justifyContent: 'space-between',
  },
  header: {
    backgroundColor: Palette.coralDeep,
    paddingTop: 52,
    paddingBottom: Space.lg,
    paddingHorizontal: Space.lg,
    borderBottomLeftRadius: Radii.xl,
    borderBottomRightRadius: Radii.xl,
    alignItems: 'center',
    gap: Space.sm,
  },
  closeButton: {
    position: 'absolute',
    left: Space.md,
    top: 48,
    width: 44,
    height: 44,
    borderRadius: Radii.full,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sosBadge: {
    width: 64,
    height: 64,
    borderRadius: Radii.full,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    ...Typography.headlineLg,
    color: Palette.onCoralDeep,
    textAlign: 'center',
  },
  headerSub: {
    ...Typography.bodyMd,
    color: Palette.onCoralDeep,
    opacity: 0.95,
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
  },
  middleSection: {
    paddingHorizontal: Space.lg,
    paddingVertical: Space.md,
    gap: Space.md,
  },
  coordBanner: {
    backgroundColor: Palette.primaryContainer,
    borderRadius: Radii.xl,
    paddingHorizontal: Space.md,
    paddingVertical: Space.sm,
    borderWidth: 1,
    borderColor: Palette.primary,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
  },
  rohitAvatar: {
    width: 32,
    height: 32,
    borderRadius: Radii.full,
    backgroundColor: Palette.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rohitInitial: {
    ...Typography.labelMd,
    color: Palette.onPrimary,
  },
  coordText: {
    ...Typography.labelMd,
    color: Palette.onPrimaryContainer,
    flex: 1,
  },
  mapCard: {
    width: '100%',
    height: 220,
    borderRadius: Radii.xl,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Palette.outlineVariant,
  },
  mapCenterOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sosPulseRing: {
    width: 88,
    height: 88,
    borderRadius: Radii.full,
    backgroundColor: 'rgba(229, 72, 77, 0.25)',
    borderWidth: 2,
    borderColor: Palette.coralDeep,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markerAvatar: {
    width: 52,
    height: 52,
    borderRadius: Radii.full,
    borderWidth: 4,
    borderColor: Palette.surfaceContainerLowest,
  },
  distancePill: {
    position: 'absolute',
    bottom: Space.sm,
    left: Space.sm,
    paddingHorizontal: Space.md,
    paddingVertical: Space.xs,
    borderRadius: Radii.full,
    backgroundColor: Palette.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: Palette.outlineVariant,
  },
  distanceText: {
    ...Typography.labelMd,
    color: Palette.onSurface,
  },
  footer: {
    paddingHorizontal: Space.lg,
    paddingBottom: Space.lg,
    gap: Space.sm,
  },
  primaryCallBtn: {
    width: '100%',
    minHeight: 64,
    paddingHorizontal: Space.lg,
    borderRadius: Radii.xl,
    backgroundColor: Palette.coralDeep,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.sm,
    elevation: 4,
  },
  primaryCallText: {
    ...Typography.titleLg,
    color: Palette.onCoralDeep,
  },
  secondaryRow: {
    flexDirection: 'row',
    gap: Space.sm,
  },
  onMyWayBtn: {
    flex: 1,
    minHeight: 56,
    paddingHorizontal: Space.md,
    borderRadius: Radii.xl,
    backgroundColor: Palette.surfaceContainerLowest,
    borderWidth: 2,
    borderColor: Palette.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.xs,
  },
  onMyWayActive: {
    backgroundColor: Palette.primary,
  },
  onMyWayText: {
    ...Typography.labelLg,
    color: Palette.primary,
  },
  onMyWayTextActive: {
    color: Palette.onPrimary,
  },
  call112Btn: {
    flex: 1,
    minHeight: 56,
    paddingHorizontal: Space.md,
    borderRadius: Radii.xl,
    backgroundColor: Palette.surfaceContainerLowest,
    borderWidth: 2,
    borderColor: Palette.coralDeep,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.xs,
  },
  call112Text: {
    ...Typography.labelLg,
    color: Palette.coralDeep,
  },
  pressed: {
    opacity: 0.9,
  },
});
