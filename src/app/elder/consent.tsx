import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ActionButton } from '@/components/fikar-not/ActionButton';
import { ScreenContainer } from '@/components/fikar-not/ScreenContainer';
import { StepHeader } from '@/components/fikar-not/StepHeader';
import { Palette, Radii, Space, Typography } from '@/constants/design-system';

const CAN_SEE_ITEMS = [
  'Your location',
  'Phone battery',
  'If your phone is moving',
] as const;

const NEVER_SHARED_ITEMS: {
  label: string;
  icon: keyof typeof MaterialIcons.glyphMap;
}[] = [
  { label: 'Photos', icon: 'no-photography' },
  { label: 'Calls', icon: 'phone-disabled' },
  { label: 'Messages', icon: 'speaker-notes-off' },
  { label: 'Apps you use', icon: 'block' },
];

export default function ConsentElderScreen() {
  const router = useRouter();

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <StepHeader currentStep={2} />
        <Text style={styles.title}>You are always in control</Text>
        <Text style={styles.subtitle}>
          Fikar Not only shares what keeps you safe. Nothing else.
        </Text>
      </View>

      <View style={styles.cardsColumn}>
        {/* Card 1: What your family can see */}
        <View style={styles.canSeeCard}>
          <Text style={styles.canSeeTitle}>What your family can see</Text>
          <View style={styles.canSeeList}>
            {CAN_SEE_ITEMS.map((item) => (
              <View key={item} style={styles.canSeeRow}>
                <View style={styles.checkBadge}>
                  <MaterialIcons name="check" size={20} color={Palette.onSageContainer} />
                </View>
                <Text style={styles.canSeeText}>{item}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Card 2: What is never shared */}
        <View style={styles.neverSharedCard}>
          <Text style={styles.neverSharedTitle}>What is never shared</Text>
          <View style={styles.neverSharedGrid}>
            {NEVER_SHARED_ITEMS.map((item) => (
              <View key={item.label} style={styles.neverSharedCell}>
                <MaterialIcons name={item.icon} size={22} color={Palette.onSurfaceVariant} />
                <Text style={styles.neverSharedText}>{item.label}</Text>
              </View>
            ))}
          </View>
        </View>
      </View>

      <View style={styles.footer}>
        <ActionButton
          label="I understand, continue"
          variant="primary"
          onPress={() => router.push('/elder/permissions')}
        />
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
  cardsColumn: {
    gap: Space.md,
  },
  canSeeCard: {
    backgroundColor: Palette.surfaceContainerLowest,
    borderRadius: Radii.xl,
    padding: Space.lg,
    borderWidth: 1,
    borderColor: Palette.sage,
    gap: Space.md,
  },
  canSeeTitle: {
    ...Typography.titleLg,
    color: Palette.onSageContainer,
  },
  canSeeList: {
    gap: Space.sm,
  },
  canSeeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
  },
  checkBadge: {
    width: 32,
    height: 32,
    borderRadius: Radii.full,
    backgroundColor: Palette.sageContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  canSeeText: {
    ...Typography.bodyLg,
    color: Palette.onSurface,
    flex: 1,
  },
  neverSharedCard: {
    backgroundColor: Palette.surfaceContainerLow,
    borderRadius: Radii.xl,
    padding: Space.lg,
    borderWidth: 1,
    borderColor: Palette.outlineVariant,
    gap: Space.md,
  },
  neverSharedTitle: {
    ...Typography.titleLg,
    color: Palette.onSurface,
  },
  neverSharedGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Space.sm,
  },
  neverSharedCell: {
    width: '48%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
  },
  neverSharedText: {
    ...Typography.bodyLg,
    color: Palette.onSurfaceVariant,
    flexShrink: 1,
  },
  footer: {
    paddingBottom: Space.sm,
  },
});
