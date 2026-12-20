import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { ActionButton } from '@/components/fikar-not/ActionButton';
import { ScreenContainer } from '@/components/fikar-not/ScreenContainer';
import { StepHeader } from '@/components/fikar-not/StepHeader';
import { Palette, Radii, Space, Typography } from '@/constants/design-system';
import { useCareCircle } from '@/context/CareCircleContext';
import { requestLocationPermissionsAsync } from '@/services/location';
import { registerForPushTokenAsync } from '@/services/notifications';

type PermissionKey = 'location' | 'notifications' | 'battery';

type PermissionConfig = {
  key: PermissionKey;
  title: string;
  description: string;
  icon: keyof typeof MaterialIcons.glyphMap;
  iconBg: string;
  iconColor: string;
};

const PERMISSIONS: PermissionConfig[] = [
  {
    key: 'location',
    title: 'Allow location all the time',
    description: 'So your family knows you reached home safely.',
    icon: 'location-on',
    iconBg: Palette.primaryContainer,
    iconColor: Palette.primary,
  },
  {
    key: 'notifications',
    title: 'Allow notifications',
    description: 'Tap "I\'m OK" right from your lock screen.',
    icon: 'notifications-active',
    iconBg: Palette.primaryContainer,
    iconColor: Palette.primary,
  },
  {
    key: 'battery',
    title: 'Keep Fikar Not running',
    description: 'Turn off battery saver so check-ins always reach you.',
    icon: 'battery-charging-full',
    iconBg: Palette.amberContainer,
    iconColor: Palette.onAmberContainer,
  },
];

export default function PermissionsSetupScreen() {
  const router = useRouter();
  const { requestAllElderPermissions } = useCareCircle();
  const [switches, setSwitches] = useState<Record<PermissionKey, boolean>>({
    location: true,
    notifications: true,
    battery: false,
  });

  const toggleSwitch = async (key: PermissionKey) => {
    const nextValue = !switches[key];
    setSwitches((prev) => ({ ...prev, [key]: nextValue }));

    if (!nextValue) return;

    if (key === 'location') {
      await requestLocationPermissionsAsync().catch(() => {});
    } else if (key === 'notifications') {
      await registerForPushTokenAsync().catch(() => {});
    } else if (key === 'battery' && Platform.OS === 'android') {
      await Linking.openSettings().catch(() => {});
    }
  };

  const handleDone = async () => {
    await requestAllElderPermissions().catch(() => {});
    if (router.canDismiss()) {
      router.dismissAll();
    }
    router.replace('/elder/home');
  };

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <StepHeader currentStep={3} />
        <Text style={styles.title}>Three quick switches</Text>
        <Text style={styles.subtitle}>
          Turn these on once, and you won&apos;t need to open the app again.
        </Text>
      </View>

      <View style={styles.list}>
        {PERMISSIONS.map((item) => {
          const isOn = switches[item.key];
          return (
            <Pressable
              key={item.key}
              onPress={() => toggleSwitch(item.key)}
              accessibilityRole="switch"
              accessibilityState={{ checked: isOn }}
              accessibilityLabel={item.title}
              style={({ pressed }) => [styles.rowCard, pressed && styles.pressed]}>
              <View style={styles.rowLeft}>
                <View style={[styles.iconBadge, { backgroundColor: item.iconBg }]}>
                  <MaterialIcons name={item.icon} size={24} color={item.iconColor} />
                </View>
                <View style={styles.textColumn}>
                  <Text style={styles.rowTitle}>{item.title}</Text>
                  <Text style={styles.rowDescription}>{item.description}</Text>
                </View>
              </View>

              <View style={[styles.track, isOn ? styles.trackOn : styles.trackOff]}>
                <View style={[styles.thumb, isOn ? styles.thumbOn : styles.thumbOff]} />
              </View>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.footer}>
        <ActionButton label="Done" variant="primary" onPress={handleDone} />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: Space.sm,
  },
  title: {
    ...Typography.headlineLg,
    color: Palette.onSurface,
    marginTop: Space.sm,
  },
  subtitle: {
    ...Typography.bodyLg,
    color: Palette.onSurfaceVariant,
  },
  list: {
    gap: Space.md,
  },
  rowCard: {
    minHeight: 72,
    padding: Space.lg,
    borderRadius: Radii.xl,
    backgroundColor: Palette.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: Palette.outlineVariant,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Space.md,
  },
  pressed: {
    opacity: 0.95,
  },
  rowLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Space.md,
  },
  iconBadge: {
    width: 44,
    height: 44,
    borderRadius: Radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textColumn: {
    flex: 1,
    gap: Space.xs,
  },
  rowTitle: {
    ...Typography.titleMd,
    color: Palette.onSurface,
  },
  rowDescription: {
    ...Typography.bodyMd,
    color: Palette.onSurfaceVariant,
  },
  track: {
    width: 56,
    height: 32,
    borderRadius: Radii.full,
    padding: 4,
    justifyContent: 'center',
  },
  trackOn: {
    backgroundColor: Palette.primary,
  },
  trackOff: {
    backgroundColor: Palette.outline,
  },
  thumb: {
    width: 24,
    height: 24,
    borderRadius: Radii.full,
  },
  thumbOn: {
    backgroundColor: Palette.onPrimary,
    transform: [{ translateX: 24 }],
  },
  thumbOff: {
    backgroundColor: Palette.surfaceContainerLowest,
    transform: [{ translateX: 0 }],
  },
  footer: {
    paddingBottom: Space.sm,
  },
});
