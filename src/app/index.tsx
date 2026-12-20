import { Image } from 'expo-image';
import { usePathname, useRouter } from 'expo-router';
import React, { useEffect, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ActionButton } from '@/components/fikar-not/ActionButton';
import { BrandLogo } from '@/components/fikar-not/BrandLogo';
import { ScreenContainer } from '@/components/fikar-not/ScreenContainer';
import { Palette, Radii, Space, Typography } from '@/constants/design-system';
import { useCareCircle } from '@/context/CareCircleContext';

export default function WelcomeScreen() {
  const router = useRouter();
  const pathname = usePathname();
  const { isHydrated, session } = useCareCircle();
  const hasCheckedInitialSession = useRef(false);

  useEffect(() => {
    if (!isHydrated || hasCheckedInitialSession.current) return;
    hasCheckedInitialSession.current = true;
    if (!session || pathname !== '/') return;
    if (session.mode === 'elder') {
      router.replace('/elder/home');
    } else {
      router.replace('/family/home');
    }
  }, [isHydrated, session, pathname, router]);

  return (
    <ScreenContainer>
      {/* Brand Logo & Tagline */}
      <View style={styles.header}>
        <BrandLogo />
        <Text style={styles.tagline}>Know they&apos;re OK.</Text>
      </View>

      {/* Warm Illustration */}
      <View style={styles.heroSection}>
        <View style={styles.illustrationFrame}>
          <Image
            source={require('@/assets/images/welcome_family_call.jpg')}
            style={styles.illustration}
            contentFit="cover"
            accessibilityLabel="A warm illustration of a family on a phone call with their grandfather"
          />
        </View>
        <Text style={styles.subtitle}>
          Calm peace of mind for families, with no spying and no complicated menus.
        </Text>
      </View>

      {/* Two Big Mode Buttons */}
      <View style={styles.footer}>
        <ActionButton
          label="I am the elder"
          icon="elderly"
          variant="primary"
          onPress={() => router.push('/elder/pairing')}
        />
        <ActionButton
          label="I am family"
          icon="family-restroom"
          variant="secondary"
          onPress={() => router.push('/family/pairing')}
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    gap: Space.sm,
    paddingTop: Space.md,
  },
  tagline: {
    ...Typography.titleLg,
    color: Palette.onSurfaceVariant,
    textAlign: 'center',
  },
  heroSection: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 'auto',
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
  subtitle: {
    ...Typography.bodyMd,
    color: Palette.onSurfaceVariant,
    textAlign: 'center',
    marginTop: Space.md,
    paddingHorizontal: Space.xs,
  },
  footer: {
    gap: Space.md,
    paddingBottom: Space.sm,
  },
});
