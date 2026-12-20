import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ActionButton } from '@/components/fikar-not/ActionButton';
import { FamilyBottomNav } from '@/components/fikar-not/FamilyBottomNav';
import { Palette, Radii, Space, Typography } from '@/constants/design-system';
import { useCareCircle } from '@/context/CareCircleContext';
import { getLearningProgress, getPronouns } from '@/services/careCircle';

export default function LearningRoutineScreen() {
  const router = useRouter();
  const { circle } = useCareCircle();
  const displayName = circle.elderName.trim() || 'Nanaji';
  const pronouns = getPronouns(circle.elderPronoun, displayName);
  const learning = getLearningProgress(circle.createdAtMs);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.body}>
        <View style={styles.maxWidth}>
          <View style={styles.illustrationFrame}>
            <Image
              source={require('@/assets/images/learning_routine_illustration.jpg')}
              style={styles.illustration}
              contentFit="cover"
              accessibilityLabel={`Warm illustration of a cozy morning teacup and sunbeams representing ${displayName}'s daily routine`}
            />
          </View>

          <View style={styles.copyBlock}>
            <View style={styles.dayPill}>
              <MaterialIcons
                name="auto-awesome"
                size={18}
                color={Palette.onPrimaryContainer}
              />
              <Text style={styles.dayPillText}>
                Day {learning.day} of {learning.totalDays}
              </Text>
            </View>

            <Text style={styles.title}>
              Fikar Not is learning {displayName}&apos;s routine.
            </Text>
            <Text style={styles.subtitle}>
              Alerts get smarter in a few days. Meanwhile, you can still check on{' '}
              {displayName} or call {pronouns.obj} anytime.
            </Text>
          </View>

          <ActionButton
            label="Back to Home"
            variant="primary"
            minHeight={56}
            onPress={() => router.replace('/family/home')}
          />
        </View>
      </View>

      <FamilyBottomNav activeTab="home" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Palette.surface,
  },
  body: {
    flex: 1,
    paddingHorizontal: Space.lg,
    paddingTop: Space.xl,
    paddingBottom: Space.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  maxWidth: {
    width: '100%',
    maxWidth: 420,
    alignItems: 'center',
    gap: Space.lg,
  },
  illustrationFrame: {
    width: '100%',
    borderRadius: Radii.xl,
    backgroundColor: Palette.surfaceContainerLow,
    borderWidth: 1,
    borderColor: Palette.outlineVariant,
    padding: Space.sm,
    overflow: 'hidden',
  },
  illustration: {
    width: '100%',
    aspectRatio: 4 / 3,
    borderRadius: Radii.lg,
  },
  copyBlock: {
    alignItems: 'center',
    gap: Space.sm,
  },
  dayPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.xs,
    paddingHorizontal: Space.md,
    paddingVertical: Space.xs,
    borderRadius: Radii.full,
    backgroundColor: Palette.primaryContainer,
  },
  dayPillText: {
    ...Typography.labelMd,
    color: Palette.onPrimaryContainer,
    fontVariant: ['tabular-nums'],
  },
  title: {
    ...Typography.headlineMd,
    color: Palette.onSurface,
    textAlign: 'center',
  },
  subtitle: {
    ...Typography.bodyMd,
    color: Palette.onSurfaceVariant,
    textAlign: 'center',
  },
});
