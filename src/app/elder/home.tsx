import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, BackHandler, Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { ActionButton } from '@/components/fikar-not/ActionButton';
import { ScreenContainer } from '@/components/fikar-not/ScreenContainer';
import { Palette, Radii, Space, Typography } from '@/constants/design-system';
import { useCareCircle } from '@/context/CareCircleContext';
import { getPrimaryFamilyName } from '@/services/careCircle';

function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function ElderHomeScreen() {
  const { circle, sendSos, refreshDeviceSnapshot } = useCareCircle();
  const [sosSent, setSosSent] = useState(false);
  const familyName = getPrimaryFamilyName(circle, 'Family');

  useEffect(() => {
    refreshDeviceSnapshot().catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Prevent hardware Back from returning to onboarding/pairing screens
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        BackHandler.exitApp();
        return true;
      });
      return () => sub.remove();
    }, [])
  );

  const handleSos = () => {
    Alert.alert(
      `Send SOS to ${familyName} and family?`,
      `${familyName} will be told right away that you need help.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Yes, send SOS',
          style: 'destructive',
          onPress: async () => {
            await sendSos().catch(() => {});
            setSosSent(true);
          },
        },
      ]
    );
  };

  const handleCallFamily = () => {
    const phone = circle.familyPhone.trim();
    if (!phone) {
      Alert.alert(
        `${familyName}'s number not set yet`,
        `Ask ${familyName} to add their phone number in Family Settings.`
      );
      return;
    }
    Linking.openURL(`tel:${phone}`).catch(() => {
      Alert.alert(`Calling ${familyName}`, `Opening phone dialer for ${familyName}.`);
    });
  };

  return (
    <ScreenContainer scrollable={false}>
      {/* Top Greeting */}
      <View style={styles.header}>
        <Text style={styles.greeting}>
          {getTimeGreeting()}, {circle.elderName}
        </Text>
        <View style={styles.familyRow}>
          <MaterialIcons name="favorite" size={20} color={Palette.primary} />
          <Text style={styles.familyText}>{familyName} and family are with you</Text>
        </View>
      </View>

      {/* Center Huge Coral-Red SOS Button + Call Family */}
      <View style={styles.centerSection}>
        <View style={styles.sosOuterRing}>
          <Pressable
            onPress={handleSos}
            accessibilityRole="button"
            accessibilityLabel="SOS — Tap if you need help"
            style={({ pressed }) => [styles.sosButton, pressed && styles.sosPressed]}>
            <MaterialIcons name="sos" size={42} color={Palette.onCoralDeep} />
            <Text style={styles.sosText}>SOS</Text>
          </Pressable>
        </View>

        {sosSent || circle.status === 'sos' ? (
          <View style={styles.sosSentBanner}>
            <MaterialIcons name="check-circle" size={20} color={Palette.onCoralContainer} />
            <Text style={styles.sosSentText}>
              {familyName} has been told. Stay calm, help is coming.
            </Text>
          </View>
        ) : null}

        <ActionButton
          label={`Call ${familyName}`}
          icon="call"
          variant="primary"
          onPress={handleCallFamily}
        />
      </View>

      {/* Tiny Muted Last Check-in Line */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>{circle.lastCheckInText}</Text>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    gap: Space.sm,
    paddingTop: Space.lg,
  },
  greeting: {
    ...Typography.headlineLg,
    color: Palette.onSurface,
    textAlign: 'center',
  },
  familyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.xs,
  },
  familyText: {
    ...Typography.bodyLg,
    color: Palette.onSurfaceVariant,
  },
  centerSection: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.xl,
    marginVertical: 'auto',
  },
  sosOuterRing: {
    width: 248,
    height: 248,
    borderRadius: Radii.full,
    backgroundColor: Palette.coralContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sosButton: {
    width: 208,
    height: 208,
    borderRadius: Radii.full,
    backgroundColor: Palette.coralDeep,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.xs,
    elevation: 6,
    shadowColor: Palette.coralDeep,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
  },
  sosPressed: {
    transform: [{ scale: 0.97 }],
    opacity: 0.95,
  },
  sosText: {
    ...Typography.displayLg,
    color: Palette.onCoralDeep,
    letterSpacing: 2,
  },
  sosSentBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    backgroundColor: Palette.coralContainer,
    borderWidth: 1,
    borderColor: Palette.coral,
    borderRadius: Radii.lg,
    paddingHorizontal: Space.md,
    paddingVertical: Space.sm,
  },
  sosSentText: {
    ...Typography.bodyMd,
    color: Palette.onCoralContainer,
    flex: 1,
  },
  footer: {
    paddingBottom: Space.sm,
    alignItems: 'center',
  },
  footerText: {
    ...Typography.bodyLg,
    color: Palette.onSurfaceVariant,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
});
