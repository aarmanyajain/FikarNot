import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { Palette, Space, Typography } from '@/constants/design-system';

export function BrandLogo({ size = 48 }: { size?: number }) {
  return (
    <View style={styles.row}>
      <View style={styles.shadowBox}>
        <Svg
          width={size}
          height={size}
          viewBox="0 0 120 120"
          fill="none"
          accessibilityLabel="Fikar Not logo">
          <Defs>
            <LinearGradient
              id="fikarTeal"
              x1="60"
              y1="6"
              x2="60"
              y2="114"
              gradientUnits="userSpaceOnUse">
              <Stop offset="0%" stopColor="#1F6F6B" />
              <Stop offset="100%" stopColor="#155350" />
            </LinearGradient>
          </Defs>

          {/* Deep Teal Squircle */}
          <Rect x="6" y="6" width="108" height="108" rx="28" fill="url(#fikarTeal)" />

          {/* Rounded White House Outline */}
          <Path
            d="M30 56L60 32L90 56"
            stroke="#FFFFFF"
            strokeWidth={5.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Path
            d="M38 50V75C38 79.9706 42.0294 84 47 84H73C77.9706 84 82 79.9706 82 75V50"
            stroke="#FFFFFF"
            strokeWidth={5.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Sage Green Heart */}
          <Path
            d="M60 75.5C60 75.5 46.5 66.2 46.5 57.5C46.5 53.1 49.9 49.8 54.1 49.8C56.7 49.8 58.9 51.2 60 53.3C61.1 51.2 63.3 49.8 65.9 49.8C70.1 49.8 73.5 53.1 73.5 57.5C73.5 66.2 60 75.5 60 75.5Z"
            fill="#7FB89A"
          />

          {/* White Checkmark */}
          <Path
            d="M54.5 61.5L58.5 65.5L66.5 57.5"
            stroke="#FFFFFF"
            strokeWidth={3.6}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      </View>
      <Text style={styles.wordmark}>
        Fikar <Text style={styles.wordmarkAccent}>Not</Text>
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
  },
  shadowBox: {
    shadowColor: Palette.androidScrim,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 4,
    elevation: 4,
  },
  wordmark: {
    ...Typography.headlineLg,
    color: Palette.primary,
  },
  wordmarkAccent: {
    color: Palette.onSageContainer,
  },
});
