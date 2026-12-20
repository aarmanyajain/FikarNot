import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Palette, Radii, Space } from '@/constants/design-system';

type StepHeaderProps = {
  currentStep: 1 | 2 | 3;
  totalSteps?: number;
  onBack?: () => void;
};

export function StepHeader({ currentStep, totalSteps = 3, onBack }: StepHeaderProps) {
  const router = useRouter();

  const handleBack = () => {
    if (onBack) {
      onBack();
      return;
    }
    router.back();
  };

  return (
    <View style={styles.container}>
      <Pressable
        onPress={handleBack}
        accessibilityRole="button"
        accessibilityLabel="Go back"
        style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}>
        <MaterialIcons name="arrow-back" size={26} color={Palette.onSurface} />
      </Pressable>

      <View
        style={styles.dotsRow}
        accessibilityLabel={`Step ${currentStep} of ${totalSteps}`}
        accessible>
        {Array.from({ length: totalSteps }).map((_, index) => {
          const stepNumber = index + 1;
          const isCompleted = stepNumber < currentStep;
          const isActive = stepNumber === currentStep;
          const isLastActive = isActive && currentStep === totalSteps;

          return (
            <View
              key={stepNumber}
              style={[
                styles.dot,
                isLastActive && styles.dotPill,
                isActive && styles.dotActive,
                isCompleted && styles.dotCompleted,
              ]}
            />
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    width: 56,
    height: 56,
    borderRadius: Radii.full,
    backgroundColor: Palette.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: Palette.outlineVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.97 }],
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.xs,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: Radii.full,
    backgroundColor: Palette.outlineVariant,
  },
  dotActive: {
    backgroundColor: Palette.primary,
  },
  dotCompleted: {
    backgroundColor: Palette.sage,
  },
  dotPill: {
    width: 24,
  },
});
