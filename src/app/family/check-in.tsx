import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { ScreenContainer } from '@/components/fikar-not/ScreenContainer';
import { Palette, Radii, Space, Typography } from '@/constants/design-system';
import { useCareCircle } from '@/context/CareCircleContext';
import { getPronouns } from '@/services/careCircle';

const TOTAL_SECONDS = 300;
const RADIUS = 52;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export default function CheckInProgressScreen() {
  const router = useRouter();
  const { circle } = useCareCircle();
  const displayName = circle.elderName.trim() || 'Nanaji';
  const pronouns = getPronouns(circle.elderPronoun, displayName);

  const [secondsLeft, setSecondsLeft] = useState(() => {
    const started = circle.activeCheckIn?.startedAtMs;
    if (!started) return TOTAL_SECONDS;
    const elapsed = Math.floor((Date.now() - started) / 1000);
    return Math.max(0, TOTAL_SECONDS - elapsed);
  });

  useEffect(() => {
    const timer = setInterval(() => {
      const started = circle.activeCheckIn?.startedAtMs;
      if (started) {
        const elapsed = Math.floor((Date.now() - started) / 1000);
        setSecondsLeft(Math.max(0, TOTAL_SECONDS - elapsed));
      } else {
        setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [circle.activeCheckIn?.startedAtMs]);

  const mins = Math.floor(secondsLeft / 60);
  const secs = String(secondsLeft % 60).padStart(2, '0');
  const progress = secondsLeft / TOTAL_SECONDS;
  const strokeDashoffset = CIRCUMFERENCE * (1 - progress);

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

  return (
    <ScreenContainer>
      {/* Contextual Header */}
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}>
          <MaterialIcons name="arrow-back" size={24} color={Palette.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle}>Check-in</Text>
      </View>

      {/* Calm Waiting Card with Soft Countdown Ring (5 min) */}
      <View style={styles.waitingCard}>
        <View style={styles.ringWrapper}>
          <Svg width={128} height={128} viewBox="0 0 120 120" style={styles.ringSvg}>
            <Circle
              cx={60}
              cy={60}
              r={RADIUS}
              fill="none"
              stroke={Palette.primaryContainer}
              strokeWidth={10}
            />
            <Circle
              cx={60}
              cy={60}
              r={RADIUS}
              fill="none"
              stroke={Palette.primary}
              strokeWidth={10}
              strokeLinecap="round"
              strokeDasharray={CIRCUMFERENCE}
              strokeDashoffset={strokeDashoffset}
            />
          </Svg>
          <View style={styles.ringCenter}>
            <Text style={styles.countdownText}>
              {mins}:{secs}
            </Text>
            <Text style={styles.countdownSub}>of 5 min</Text>
          </View>
        </View>

        <View style={styles.waitingCopy}>
          <Text style={styles.waitingTitle}>
            {circle.activeCheckIn?.state === 'ok'
              ? `${displayName} replied: I'm OK`
              : `Asked ${displayName}... waiting for reply`}
          </Text>
          <Text style={styles.waitingBody}>
            {pronouns.subjCap} can tap &quot;I&apos;m OK&quot; right from {pronouns.poss} lock
            screen.
          </Text>
        </View>
      </View>

      {/* Two Result States */}
      <View style={styles.outcomesSection}>
        <Text style={styles.outcomesLabel}>Possible outcomes</Text>

        {/* Result 1: Green OK */}
        <View style={styles.okOutcomeCard}>
          <View style={styles.okIconBadge}>
            <MaterialIcons name="check-circle" size={24} color={Palette.onSage} />
          </View>
          <View style={styles.outcomeCopy}>
            <Text style={styles.okOutcomeTitle}>{displayName} replied: I&apos;m OK</Text>
            <Text style={styles.okOutcomeSub}>Replied just now</Text>
          </View>
        </View>

        {/* Result 2: Amber No Reply */}
        <View style={styles.amberOutcomeCard}>
          <View style={styles.amberHeaderRow}>
            <View style={styles.amberIconBadge}>
              <MaterialIcons name="schedule" size={24} color={Palette.onAmber} />
            </View>
            <View style={styles.outcomeCopy}>
              <Text style={styles.amberOutcomeTitle}>
                No reply yet. Call {pronouns.obj}?
              </Text>
              <Text style={styles.amberOutcomeSub}>
                {pronouns.possCap} phone may be in another room.
              </Text>
            </View>
          </View>

          <Pressable
            onPress={handleCall}
            accessibilityRole="button"
            style={({ pressed }) => [styles.callNowBtn, pressed && styles.pressed]}>
            <MaterialIcons name="call" size={22} color={Palette.onPrimary} />
            <Text style={styles.callNowText}>Call now</Text>
          </Pressable>
        </View>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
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
  },
  pressed: {
    opacity: 0.9,
  },
  headerTitle: {
    ...Typography.headlineMd,
    color: Palette.onSurface,
  },
  waitingCard: {
    backgroundColor: Palette.surfaceContainerLowest,
    borderRadius: Radii.xl,
    padding: Space.lg,
    borderWidth: 1,
    borderColor: Palette.outlineVariant,
    alignItems: 'center',
    gap: Space.md,
  },
  ringWrapper: {
    width: 128,
    height: 128,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringSvg: {
    transform: [{ rotate: '-90deg' }],
  },
  ringCenter: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  countdownText: {
    ...Typography.headlineMd,
    color: Palette.primary,
    fontVariant: ['tabular-nums'],
  },
  countdownSub: {
    ...Typography.labelMd,
    color: Palette.onSurfaceVariant,
    fontVariant: ['tabular-nums'],
  },
  waitingCopy: {
    alignItems: 'center',
    gap: Space.xs,
  },
  waitingTitle: {
    ...Typography.titleLg,
    color: Palette.onSurface,
    textAlign: 'center',
  },
  waitingBody: {
    ...Typography.bodyMd,
    color: Palette.onSurfaceVariant,
    textAlign: 'center',
  },
  outcomesSection: {
    gap: Space.md,
  },
  outcomesLabel: {
    ...Typography.labelMd,
    color: Palette.onSurfaceVariant,
  },
  okOutcomeCard: {
    backgroundColor: Palette.sageContainer,
    borderRadius: Radii.xl,
    padding: Space.lg,
    borderWidth: 1,
    borderColor: Palette.sage,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
  },
  okIconBadge: {
    width: 44,
    height: 44,
    borderRadius: Radii.full,
    backgroundColor: Palette.sage,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outcomeCopy: {
    flex: 1,
    gap: 2,
  },
  okOutcomeTitle: {
    ...Typography.titleLg,
    color: Palette.onSageContainer,
  },
  okOutcomeSub: {
    ...Typography.bodyMd,
    color: Palette.onSageContainer,
    fontVariant: ['tabular-nums'],
  },
  amberOutcomeCard: {
    backgroundColor: Palette.amberContainer,
    borderRadius: Radii.xl,
    padding: Space.lg,
    borderWidth: 1,
    borderColor: Palette.amber,
    gap: Space.md,
  },
  amberHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
  },
  amberIconBadge: {
    width: 44,
    height: 44,
    borderRadius: Radii.full,
    backgroundColor: Palette.amber,
    alignItems: 'center',
    justifyContent: 'center',
  },
  amberOutcomeTitle: {
    ...Typography.titleLg,
    color: Palette.onAmberContainer,
  },
  amberOutcomeSub: {
    ...Typography.bodyMd,
    color: Palette.onAmberContainer,
  },
  callNowBtn: {
    width: '100%',
    minHeight: 56,
    paddingHorizontal: Space.lg,
    borderRadius: Radii.md,
    backgroundColor: Palette.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.sm,
  },
  callNowText: {
    ...Typography.labelLg,
    color: Palette.onPrimary,
  },
});
