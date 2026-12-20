import { Image } from 'expo-image';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Palette, Radii, Typography } from '@/constants/design-system';

type ElderAvatarProps = {
  name: string;
  photoUri?: string | null;
  borderColor?: string;
  size?: number;
};

export function ElderAvatar({
  name,
  photoUri,
  borderColor = Palette.sage,
  size = 56,
}: ElderAvatarProps) {
  const initial = (name.trim().charAt(0) || 'E').toUpperCase();

  if (photoUri) {
    return (
      <Image
        source={{ uri: photoUri }}
        style={[
          styles.image,
          {
            width: size,
            height: size,
            borderRadius: Radii.full,
            borderColor,
          },
        ]}
        contentFit="cover"
        accessibilityLabel={`${name} photo`}
      />
    );
  }

  return (
    <View
      style={[
        styles.fallback,
        {
          width: size,
          height: size,
          borderRadius: Radii.full,
          borderColor,
        },
      ]}
      accessibilityLabel={`${name} avatar`}>
      <Text style={[styles.initial, { fontSize: Math.round(size * 0.42) }]}>
        {initial}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  image: {
    borderWidth: 2,
  },
  fallback: {
    backgroundColor: Palette.primaryContainer,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initial: {
    ...Typography.headlineMd,
    color: Palette.onPrimaryContainer,
  },
});
