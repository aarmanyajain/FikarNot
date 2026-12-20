import { Stack } from 'expo-router';
import React from 'react';

import { Palette } from '@/constants/design-system';

export default function FamilyLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: Palette.surface },
        animation: 'fade_from_bottom',
      }}
    />
  );
}
