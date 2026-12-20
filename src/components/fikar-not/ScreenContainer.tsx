import React from 'react';
import { ScrollView, StyleSheet, View, ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Palette, Space } from '@/constants/design-system';

type ScreenContainerProps = {
  children: React.ReactNode;
  backgroundColor?: string;
  scrollable?: boolean;
  contentStyle?: ViewStyle;
};

export function ScreenContainer({
  children,
  backgroundColor = Palette.surface,
  scrollable = true,
  contentStyle,
}: ScreenContainerProps) {
  const inner = scrollable ? (
    <ScrollView
      contentContainerStyle={[styles.scrollContent, contentStyle]}
      showsVerticalScrollIndicator={false}
      bounces={false}>
      <View style={styles.maxWidthWrapper}>{children}</View>
    </ScrollView>
  ) : (
    <View style={[styles.fixedContent, contentStyle]}>
      <View style={styles.maxWidthWrapper}>{children}</View>
    </View>
  );

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor }]} edges={['top', 'bottom']}>
      {inner}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: Space.lg,
    paddingVertical: Space.lg,
    alignItems: 'center',
  },
  fixedContent: {
    flex: 1,
    paddingHorizontal: Space.lg,
    paddingVertical: Space.lg,
    alignItems: 'center',
  },
  maxWidthWrapper: {
    flex: 1,
    width: '100%',
    maxWidth: 420,
    justifyContent: 'space-between',
    gap: Space.lg,
  },
});
