import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/fikar-not/ScreenContainer';
import { Palette, Radii, Space, Typography } from '@/constants/design-system';
import { useCareCircle } from '@/context/CareCircleContext';
import { getPrimaryFamilyName } from '@/services/careCircle';
import { triggerLocalCheckInNotification } from '@/services/notifications';

export default function ElderNotificationsScreen() {
  const router = useRouter();
  const { circle, replyToCheckIn } = useCareCircle();
  const familyName = getPrimaryFamilyName(circle, 'Family');
  const nowClock = new Date().toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const nowDate = new Date().toLocaleDateString([], {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
  const [checkInStatus, setCheckInStatus] = useState<'pending' | 'ok' | 'help'>('pending');
  const [routineStatus, setRoutineStatus] = useState<'pending' | 'ok' | 'help'>('pending');
  const [batteryAck, setBatteryAck] = useState(false);

  const handleCheckInReply = async (reply: 'ok' | 'help') => {
    setCheckInStatus(reply);
    await replyToCheckIn(reply).catch(() => {});
  };

  const handleRoutineReply = async (reply: 'ok' | 'help') => {
    setRoutineStatus(reply);
    await replyToCheckIn(reply).catch(() => {});
  };

  return (
    <ScreenContainer backgroundColor={Palette.androidScrim}>
      <StatusBar style="light" />

      {/* Android Lock Screen Clock & Helper Banner */}
      <View style={styles.lockHeader}>
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Back to Elder Home"
          style={styles.backPill}>
          <MaterialIcons name="arrow-back" size={18} color={Palette.onPrimary} />
          <Text style={styles.backPillText}>Back</Text>
        </Pressable>

        <Text style={styles.dateText}>{nowDate}</Text>
        <Text style={styles.clockText}>{nowClock}</Text>

        <Pressable
          onPress={() => triggerLocalCheckInNotification(familyName).catch(() => {})}
          accessibilityRole="button"
          accessibilityLabel="Send a real test notification to this phone"
          style={styles.helperPill}>
          <MaterialIcons name="touch-app" size={16} color={Palette.onPrimary} />
          <Text style={styles.helperPillText}>Answer without opening the app</Text>
        </Pressable>
      </View>

      {/* Notification Stack */}
      <View style={styles.stack}>
        {/* a) Check-in Notification */}
        <View style={styles.card}>
          <View style={styles.cardTopRow}>
            <View style={styles.appBadgeRow}>
              <View style={styles.appIcon}>
                <MaterialIcons name="home" size={16} color={Palette.onPrimary} />
              </View>
              <Text style={styles.appMeta}>Fikar Not · now</Text>
            </View>
            <Text style={styles.tagLabel}>a) Check-in</Text>
          </View>

          <View>
            <Text style={styles.cardTitle}>{familyName} is checking in</Text>
            <Text style={styles.cardBody}>Are you OK?</Text>
          </View>

          {checkInStatus === 'pending' ? (
            <View style={styles.actionsRow}>
              <Pressable
                onPress={() => handleCheckInReply('ok')}
                style={({ pressed }) => [styles.okButton, pressed && styles.pressed]}
                accessibilityRole="button">
                <MaterialIcons name="check-circle" size={20} color={Palette.onSageContainer} />
                <Text style={styles.okButtonText}>I&apos;m OK</Text>
              </Pressable>
              <Pressable
                onPress={() => handleCheckInReply('help')}
                style={({ pressed }) => [styles.helpButton, pressed && styles.pressed]}
                accessibilityRole="button">
                <MaterialIcons name="sos" size={20} color={Palette.onCoralDeep} />
                <Text style={styles.helpButtonText}>Need help</Text>
              </Pressable>
            </View>
          ) : (
            <Text style={styles.feedbackText}>
              {checkInStatus === 'ok'
                ? `Sent: "I'm OK" to ${familyName}`
                : `Sent: "Need help" — ${familyName} is being called`}
            </Text>
          )}
        </View>

        {/* b) Confirmation Card */}
        <View style={styles.confirmCard}>
          <View style={styles.confirmCheck}>
            <MaterialIcons name="check" size={22} color={Palette.onSage} />
          </View>
          <View style={styles.confirmTextCol}>
            <Text style={styles.confirmTag}>b) After tapping &quot;I&apos;m OK&quot;</Text>
            <Text style={styles.confirmTitle}>Thanks, {familyName} has been told</Text>
          </View>
        </View>

        {/* c) Gentle Routine Notification */}
        <View style={styles.card}>
          <View style={styles.cardTopRow}>
            <View style={styles.appBadgeRow}>
              <View style={styles.appIcon}>
                <MaterialIcons name="home" size={16} color={Palette.onPrimary} />
              </View>
              <Text style={styles.appMeta}>Fikar Not · 15m ago</Text>
            </View>
            <Text style={styles.tagLabel}>c) Routine</Text>
          </View>

          <Text style={styles.cardBodyDark}>
            You&apos;ve been resting for a while. All OK?
          </Text>

          {routineStatus === 'pending' ? (
            <View style={styles.actionsRow}>
              <Pressable
                onPress={() => handleRoutineReply('ok')}
                style={({ pressed }) => [styles.okButton, pressed && styles.pressed]}
                accessibilityRole="button">
                <MaterialIcons name="check-circle" size={20} color={Palette.onSageContainer} />
                <Text style={styles.okButtonText}>I&apos;m OK</Text>
              </Pressable>
              <Pressable
                onPress={() => handleRoutineReply('help')}
                style={({ pressed }) => [styles.helpButton, pressed && styles.pressed]}
                accessibilityRole="button">
                <MaterialIcons name="sos" size={20} color={Palette.onCoralDeep} />
                <Text style={styles.helpButtonText}>Need help</Text>
              </Pressable>
            </View>
          ) : (
            <Text style={styles.feedbackText}>
              {routineStatus === 'ok'
                ? `Sent: "I'm OK" to ${familyName}`
                : `Sent: "Need help" — ${familyName} is being called`}
            </Text>
          )}
        </View>

        {/* d) Battery Notification */}
        <View style={styles.batteryCard}>
          <View style={styles.batteryHeader}>
            <MaterialIcons name="battery-1-bar" size={22} color={Palette.onAmberContainer} />
            <Text style={styles.batteryTag}>d) Battery reminder</Text>
          </View>
          <Text style={styles.batteryBody}>
            Your phone is at {circle.batteryPercent <= 15 ? circle.batteryPercent : 10}%. Please
            charge it
          </Text>
          <Pressable
            onPress={() => setBatteryAck(true)}
            style={({ pressed }) => [styles.gotItButton, pressed && styles.pressed]}
            accessibilityRole="button">
            <Text style={styles.gotItText}>{batteryAck ? 'Dismissed' : 'Got it'}</Text>
          </Pressable>
        </View>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  lockHeader: {
    alignItems: 'center',
    gap: Space.xs,
    paddingTop: Space.xs,
  },
  backPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.xs,
    paddingHorizontal: Space.md,
    paddingVertical: Space.xs,
    borderRadius: Radii.full,
    backgroundColor: 'rgba(255,255,255,0.14)',
    marginBottom: Space.xs,
  },
  backPillText: {
    ...Typography.labelMd,
    color: Palette.onPrimary,
  },
  dateText: {
    ...Typography.labelMd,
    color: Palette.onPrimary,
    opacity: 0.8,
    fontVariant: ['tabular-nums'],
  },
  clockText: {
    ...Typography.displayLg,
    color: Palette.onPrimary,
    fontVariant: ['tabular-nums'],
  },
  helperPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.xs,
    paddingHorizontal: Space.md,
    paddingVertical: Space.xs,
    borderRadius: Radii.full,
    backgroundColor: Palette.primary,
    marginTop: Space.xs,
  },
  helperPillText: {
    ...Typography.labelMd,
    color: Palette.onPrimary,
  },
  stack: {
    gap: Space.md,
    paddingBottom: Space.md,
  },
  card: {
    backgroundColor: Palette.surfaceContainerLowest,
    borderRadius: Radii.xl,
    padding: Space.md,
    borderWidth: 1,
    borderColor: Palette.outlineVariant,
    gap: Space.sm,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  appBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
  },
  appIcon: {
    width: 24,
    height: 24,
    borderRadius: Radii.sm,
    backgroundColor: Palette.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  appMeta: {
    ...Typography.labelMd,
    color: Palette.onSurfaceVariant,
  },
  tagLabel: {
    ...Typography.labelMd,
    color: Palette.primary,
  },
  cardTitle: {
    ...Typography.titleLg,
    color: Palette.onSurface,
  },
  cardBody: {
    ...Typography.bodyLg,
    color: Palette.onSurfaceVariant,
  },
  cardBodyDark: {
    ...Typography.bodyLg,
    color: Palette.onSurface,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: Space.sm,
    paddingTop: Space.xs,
  },
  okButton: {
    flex: 1,
    minHeight: 56,
    borderRadius: Radii.lg,
    backgroundColor: Palette.sageContainer,
    borderWidth: 1,
    borderColor: Palette.sage,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.xs,
  },
  okButtonText: {
    ...Typography.labelLg,
    color: Palette.onSageContainer,
  },
  helpButton: {
    flex: 1,
    minHeight: 56,
    borderRadius: Radii.lg,
    backgroundColor: Palette.coralDeep,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.xs,
  },
  helpButtonText: {
    ...Typography.labelLg,
    color: Palette.onCoralDeep,
  },
  pressed: {
    opacity: 0.9,
  },
  feedbackText: {
    ...Typography.labelLg,
    color: Palette.primary,
    paddingTop: Space.xs,
  },
  confirmCard: {
    backgroundColor: Palette.sageContainer,
    borderRadius: Radii.xl,
    padding: Space.md,
    borderWidth: 1,
    borderColor: Palette.sage,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
  },
  confirmCheck: {
    width: 36,
    height: 36,
    borderRadius: Radii.full,
    backgroundColor: Palette.sage,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmTextCol: {
    flex: 1,
  },
  confirmTag: {
    ...Typography.labelMd,
    color: Palette.onSageContainer,
  },
  confirmTitle: {
    ...Typography.titleMd,
    color: Palette.onSageContainer,
  },
  batteryCard: {
    backgroundColor: Palette.amberContainer,
    borderRadius: Radii.xl,
    padding: Space.md,
    borderWidth: 1,
    borderColor: Palette.amber,
    gap: Space.sm,
  },
  batteryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
  },
  batteryTag: {
    ...Typography.labelMd,
    color: Palette.onAmberContainer,
  },
  batteryBody: {
    ...Typography.bodyLg,
    color: Palette.onAmberContainer,
  },
  gotItButton: {
    minHeight: 56,
    borderRadius: Radii.lg,
    backgroundColor: Palette.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: Palette.amber,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gotItText: {
    ...Typography.labelLg,
    color: Palette.onSurface,
  },
});
