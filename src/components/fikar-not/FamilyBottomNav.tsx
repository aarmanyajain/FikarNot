import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Palette, Space, Typography } from '@/constants/design-system';

type TabKey = 'home' | 'alerts' | 'settings';

type FamilyBottomNavProps = {
  activeTab: TabKey;
};

const TABS: {
  key: TabKey;
  label: string;
  icon: keyof typeof MaterialIcons.glyphMap;
  route: '/family/home' | '/family/alerts' | '/family/settings';
}[] = [
  { key: 'home', label: 'Home', icon: 'home', route: '/family/home' },
  { key: 'alerts', label: 'Alerts', icon: 'notifications', route: '/family/alerts' },
  { key: 'settings', label: 'Settings', icon: 'settings', route: '/family/settings' },
];

export function FamilyBottomNav({ activeTab }: FamilyBottomNavProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.container,
        { paddingBottom: Math.max(insets.bottom, Space.sm) },
      ]}>
      {TABS.map((tab) => {
        const isActive = tab.key === activeTab;
        const color = isActive ? Palette.primary : Palette.onSurfaceVariant;

        return (
          <Pressable
            key={tab.key}
            onPress={() => {
              if (!isActive) {
                router.replace(tab.route);
              }
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            style={({ pressed }) => [styles.tab, pressed && styles.pressed]}>
            <MaterialIcons name={tab.icon} size={24} color={color} />
            <Text style={[styles.label, { color }]}>{tab.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: Palette.surfaceContainerLowest,
    borderTopWidth: 1,
    borderTopColor: Palette.outlineVariant,
    paddingHorizontal: Space.lg,
    paddingTop: Space.sm,
  },
  tab: {
    flex: 1,
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.xs,
  },
  pressed: {
    opacity: 0.75,
  },
  label: {
    ...Typography.labelMd,
  },
});
