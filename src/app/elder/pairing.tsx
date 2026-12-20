import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/fikar-not/ScreenContainer';
import { StepHeader } from '@/components/fikar-not/StepHeader';
import { Palette, Radii, Space, Typography } from '@/constants/design-system';
import { useCareCircle } from '@/context/CareCircleContext';

export default function PairingElderScreen() {
  const router = useRouter();
  const { circle, pendingCode, startElderPairing } = useCareCircle();
  const [code, setCode] = useState(pendingCode);

  useEffect(() => {
    let active = true;
    startElderPairing().then((generated) => {
      if (active) setCode(generated);
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-advance to Consent as soon as a family member joins with this code
  useEffect(() => {
    if (circle.familyMembers.length > 0) {
      router.push('/elder/consent');
    }
  }, [circle.familyMembers.length, router]);

  const firstHalf = code.slice(0, 3);
  const secondHalf = code.slice(3, 6);

  return (
    <ScreenContainer>
      <StepHeader currentStep={1} />

      <View style={styles.mainSection}>
        <View style={styles.iconCircle}>
          <MaterialIcons name="link" size={36} color={Palette.primary} />
        </View>

        <View style={styles.copyGroup}>
          <Text style={styles.title}>Share this code with your family</Text>
          <Text style={styles.subtitle}>
            Read these 6 numbers to your family or anyone joining you.
          </Text>
        </View>

        <View
          accessibilityLabel={`Pairing code ${code.split('').join(' ')}. Waiting for family to enter this code.`}
          style={styles.codeCard}>
          <View style={styles.codeRow}>
            <Text style={styles.codeDigits}>{firstHalf}</Text>
            <View style={styles.codeDash} />
            <Text style={styles.codeDigits}>{secondHalf}</Text>
          </View>

          <View style={styles.waitingPill}>
            <MaterialIcons name="hourglass-top" size={20} color={Palette.onSageContainer} />
            <Text style={styles.waitingText}>Waiting for family...</Text>
          </View>
        </View>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>Once they enter this code, you are all set.</Text>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  mainSection: {
    alignItems: 'center',
    gap: Space.lg,
    marginVertical: 'auto',
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: Radii.full,
    backgroundColor: Palette.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copyGroup: {
    gap: Space.sm,
    alignItems: 'center',
  },
  title: {
    ...Typography.headlineLg,
    color: Palette.onSurface,
    textAlign: 'center',
  },
  subtitle: {
    ...Typography.bodyLg,
    color: Palette.onSurfaceVariant,
    textAlign: 'center',
  },
  codeCard: {
    width: '100%',
    backgroundColor: Palette.surfaceContainerLowest,
    borderRadius: Radii.xl,
    padding: Space.xl,
    borderWidth: 2,
    borderColor: Palette.primaryContainer,
    alignItems: 'center',
    gap: Space.md,
  },
  pressed: {
    opacity: 0.94,
    transform: [{ scale: 0.99 }],
  },
  codeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.md,
  },
  codeDigits: {
    ...Typography.displayLg,
    color: Palette.primary,
    letterSpacing: 4,
    fontVariant: ['tabular-nums'],
  },
  codeDash: {
    width: 12,
    height: 4,
    borderRadius: Radii.full,
    backgroundColor: Palette.outline,
  },
  waitingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    paddingHorizontal: Space.md,
    paddingVertical: Space.sm,
    borderRadius: Radii.full,
    backgroundColor: Palette.sageContainer,
  },
  waitingText: {
    ...Typography.labelLg,
    color: Palette.onSageContainer,
  },
  footer: {
    paddingBottom: Space.sm,
    alignItems: 'center',
  },
  footerText: {
    ...Typography.bodyLg,
    color: Palette.onSurfaceVariant,
    textAlign: 'center',
  },
});
