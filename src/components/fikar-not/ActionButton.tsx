import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import React from 'react';
import { Pressable, StyleSheet, Text, ViewStyle } from 'react-native';

import { Palette, Radii, Space, Typography } from '@/constants/design-system';

type ButtonVariant = 'primary' | 'secondary' | 'sage' | 'coral' | 'surface';

type ActionButtonProps = {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  icon?: keyof typeof MaterialIcons.glyphMap;
  minHeight?: number;
  style?: ViewStyle;
  accessibilityLabel?: string;
};

export function ActionButton({
  label,
  onPress,
  variant = 'primary',
  icon,
  minHeight = 64,
  style,
  accessibilityLabel,
}: ActionButtonProps) {
  const variantStyles = VARIANT_STYLES[variant];

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      style={({ pressed }) => [
        styles.base,
        { minHeight },
        variantStyles.container,
        pressed && styles.pressed,
        style,
      ]}>
      {icon ? <MaterialIcons name={icon} size={24} color={variantStyles.textColor} /> : null}
      <Text style={[styles.label, { color: variantStyles.textColor }]}>{label}</Text>
    </Pressable>
  );
}

const VARIANT_STYLES: Record<
  ButtonVariant,
  { container: ViewStyle; textColor: string }
> = {
  primary: {
    container: {
      backgroundColor: Palette.primary,
    },
    textColor: Palette.onPrimary,
  },
  secondary: {
    container: {
      backgroundColor: Palette.surfaceContainerLowest,
      borderWidth: 2,
      borderColor: Palette.primary,
    },
    textColor: Palette.primary,
  },
  sage: {
    container: {
      backgroundColor: Palette.sageContainer,
      borderWidth: 1,
      borderColor: Palette.sage,
    },
    textColor: Palette.onSageContainer,
  },
  coral: {
    container: {
      backgroundColor: Palette.coralDeep,
    },
    textColor: Palette.onCoralDeep,
  },
  surface: {
    container: {
      backgroundColor: Palette.surfaceContainerLowest,
      borderWidth: 1,
      borderColor: Palette.amber,
    },
    textColor: Palette.onSurface,
  },
};

const styles = StyleSheet.create({
  base: {
    width: '100%',
    borderRadius: Radii.xl,
    paddingHorizontal: Space.lg,
    paddingVertical: Space.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.sm,
  },
  label: {
    ...Typography.titleLg,
  },
  pressed: {
    opacity: 0.92,
    transform: [{ scale: 0.99 }],
  },
});
