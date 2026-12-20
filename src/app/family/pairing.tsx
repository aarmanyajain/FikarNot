import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { ActionButton } from '@/components/fikar-not/ActionButton';
import { ScreenContainer } from '@/components/fikar-not/ScreenContainer';
import { Palette, Radii, Space, Typography } from '@/constants/design-system';
import { useCareCircle } from '@/context/CareCircleContext';
import { ElderPronoun, inferPronounFromName } from '@/services/careCircle';

const KEYPAD_ROWS: (string | 'empty' | 'backspace')[][] = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['empty', '0', 'backspace'],
];

export default function FamilyPairingScreen() {
  const router = useRouter();
  const { joinAsFamily } = useCareCircle();
  const [code, setCode] = useState('');
  const [nickname, setNickname] = useState('Mom');
  const [yourName, setYourName] = useState('');
  const [pronoun, setPronoun] = useState<ElderPronoun>('she');
  const [manualPronoun, setManualPronoun] = useState(false);
  const [isJoining, setIsJoining] = useState(false);

  const displayName = nickname.trim() || 'Mom';

  const handleNicknameChange = (value: string) => {
    setNickname(value);
    if (!manualPronoun) {
      setPronoun(inferPronounFromName(value));
    }
  };

  const handleDigit = (digit: string) => {
    setCode((prev) => (prev.length < 6 ? prev + digit : prev));
  };

  const handleBackspace = () => {
    setCode((prev) => prev.slice(0, -1));
  };

  const handleConnect = async () => {
    if (code.length < 6) {
      Alert.alert('Enter 6 digits', `Please enter all 6 numbers shown on ${displayName}'s phone.`);
      return;
    }
    const cleanMemberName = yourName.trim() || 'Family';
    setIsJoining(true);
    try {
      await joinAsFamily(code, displayName, cleanMemberName, pronoun);
      if (router.canDismiss()) {
        router.dismissAll();
      }
      router.replace('/family/home');
    } catch (err) {
      const isNotFound = err instanceof Error && err.message === 'CODE_NOT_FOUND';
      Alert.alert(
        isNotFound ? 'Code not found' : 'Could not connect',
        isNotFound
          ? `No phone is waiting with code ${code.slice(0, 3)} ${code.slice(3, 6)}. Check ${displayName}'s screen and try again.`
          : 'Please check your internet connection and try again.'
      );
    } finally {
      setIsJoining(false);
    }
  };

  return (
    <ScreenContainer>
      {/* Top Header */}
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}>
          <MaterialIcons name="arrow-back" size={24} color={Palette.onSurface} />
        </Pressable>
        <Text style={styles.title}>Enter the code on {displayName}&apos;s phone</Text>
      </View>

      {/* 6 Separate Code Boxes + Name Field */}
      <View style={styles.formSection}>
        <View style={styles.codeGrid} accessibilityLabel="6-digit pairing code">
          {Array.from({ length: 6 }).map((_, idx) => {
            const char = code[idx] ?? '';
            const isFilled = char.length > 0;
            const isTeal = idx < 3 && isFilled;

            return (
              <View
                key={idx}
                style={[styles.codeBox, isFilled ? styles.codeBoxFilled : styles.codeBoxEmpty]}>
                <Text
                  style={[
                    styles.codeChar,
                    isTeal ? styles.codeCharPrimary : styles.codeCharDefault,
                  ]}>
                  {char}
                </Text>
              </View>
            );
          })}
        </View>

        <View style={styles.nameGroup}>
          <Text style={styles.nameLabel}>What do you call them?</Text>
          <View style={styles.nameRow}>
            <TextInput
              value={nickname}
              onChangeText={handleNicknameChange}
              placeholder="e.g. Mom, Nanaji, Dad"
              placeholderTextColor={Palette.onSurfaceVariant}
              style={[styles.nameInput, styles.nameInputFlex]}
              accessibilityLabel="What do you call them?"
            />
            <View style={styles.pronounToggle}>
              {(['she', 'he'] as const).map((p) => {
                const active = pronoun === p;
                return (
                  <Pressable
                    key={p}
                    onPress={() => {
                      setPronoun(p);
                      setManualPronoun(true);
                    }}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    style={[
                      styles.pronounChip,
                      active && styles.pronounChipActive,
                    ]}>
                    <Text
                      style={[
                        styles.pronounText,
                        active && styles.pronounTextActive,
                      ]}>
                      {p === 'she' ? 'She' : 'He'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>

        <View style={styles.nameGroup}>
          <Text style={styles.nameLabel}>Your name</Text>
          <TextInput
            value={yourName}
            onChangeText={setYourName}
            placeholder="e.g. Aarmanya, Priya"
            placeholderTextColor={Palette.onSurfaceVariant}
            style={styles.nameInput}
            accessibilityLabel="Your name"
          />
        </View>
      </View>

      {/* Large Numeric Keypad + Connect CTA */}
      <View style={styles.keypadSection}>
        <View style={styles.keypadGrid}>
          {KEYPAD_ROWS.map((row, rowIdx) => (
            <View key={rowIdx} style={styles.keypadRow}>
              {row.map((item, colIdx) => {
                if (item === 'empty') {
                  return <View key={`empty-${colIdx}`} style={styles.keySpacer} />;
                }

                if (item === 'backspace') {
                  return (
                    <Pressable
                      key="backspace"
                      onPress={handleBackspace}
                      accessibilityRole="button"
                      accessibilityLabel="Backspace"
                      style={({ pressed }) => [
                        styles.keyButton,
                        styles.backspaceButton,
                        pressed && styles.keyPressed,
                      ]}>
                      <MaterialIcons name="backspace" size={24} color={Palette.onSurface} />
                    </Pressable>
                  );
                }

                return (
                  <Pressable
                    key={item}
                    onPress={() => handleDigit(item)}
                    accessibilityRole="button"
                    accessibilityLabel={item}
                    style={({ pressed }) => [styles.keyButton, pressed && styles.keyPressed]}>
                    <Text style={styles.keyText}>{item}</Text>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>

        <ActionButton
          label={isJoining ? `Connecting...` : `Connect with ${displayName}`}
          variant="primary"
          minHeight={56}
          onPress={handleConnect}
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: Space.sm,
  },
  backButton: {
    width: 48,
    height: 48,
    borderRadius: Radii.full,
    backgroundColor: Palette.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: Palette.outlineVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.85,
  },
  title: {
    ...Typography.headlineLg,
    color: Palette.onSurface,
  },
  formSection: {
    gap: Space.md,
  },
  codeGrid: {
    flexDirection: 'row',
    gap: Space.sm,
  },
  codeBox: {
    flex: 1,
    height: 60,
    borderRadius: Radii.lg,
    backgroundColor: Palette.surfaceContainerLowest,
    alignItems: 'center',
    justifyContent: 'center',
  },
  codeBoxFilled: {
    borderWidth: 2,
    borderColor: Palette.primary,
  },
  codeBoxEmpty: {
    borderWidth: 1,
    borderColor: Palette.outline,
  },
  codeChar: {
    ...Typography.headlineMd,
    fontVariant: ['tabular-nums'],
  },
  codeCharPrimary: {
    color: Palette.primary,
  },
  codeCharDefault: {
    color: Palette.onSurface,
  },
  nameGroup: {
    gap: Space.xs,
  },
  nameLabel: {
    ...Typography.titleMd,
    color: Palette.onSurface,
  },
  nameInput: {
    minHeight: 52,
    paddingHorizontal: Space.md,
    borderRadius: Radii.lg,
    backgroundColor: Palette.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: Palette.outline,
    ...Typography.bodyMd,
    color: Palette.onSurface,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
  },
  nameInputFlex: {
    flex: 1,
  },
  pronounToggle: {
    flexDirection: 'row',
    gap: Space.xs,
  },
  pronounChip: {
    minHeight: 52,
    paddingHorizontal: Space.md,
    borderRadius: Radii.lg,
    backgroundColor: Palette.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: Palette.outline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pronounChipActive: {
    backgroundColor: Palette.primary,
    borderColor: Palette.primary,
  },
  pronounText: {
    ...Typography.labelMd,
    color: Palette.onSurface,
  },
  pronounTextActive: {
    color: Palette.onPrimary,
  },
  keypadSection: {
    gap: Space.sm,
  },
  keypadGrid: {
    gap: Space.sm,
  },
  keypadRow: {
    flexDirection: 'row',
    gap: Space.sm,
  },
  keySpacer: {
    flex: 1,
    minHeight: 56,
  },
  keyButton: {
    flex: 1,
    minHeight: 56,
    borderRadius: Radii.xl,
    backgroundColor: Palette.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: Palette.outlineVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backspaceButton: {
    backgroundColor: Palette.surfaceContainerLow,
  },
  keyPressed: {
    backgroundColor: Palette.surfaceContainerLow,
  },
  keyText: {
    ...Typography.headlineMd,
    color: Palette.onSurface,
    fontVariant: ['tabular-nums'],
  },
});
