import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  BackHandler,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ElderAvatar } from '@/components/fikar-not/ElderAvatar';
import { FamilyBottomNav } from '@/components/fikar-not/FamilyBottomNav';
import { Palette, Radii, Space, Typography } from '@/constants/design-system';
import { useCareCircle } from '@/context/CareCircleContext';
import { getPrimaryFamilyName } from '@/services/careCircle';

function formatLastSeen(lastSeenAtMs: number, nowMs: number): string {
  const diffMin = Math.max(0, Math.round((nowMs - lastSeenAtMs) / 60_000));
  if (diffMin < 1) return 'Last seen just now';
  if (diffMin === 1) return 'Last seen 1 min ago';
  return `Last seen ${diffMin} min ago`;
}

function getTimeGreeting(nowMs: number): string {
  const hour = new Date(nowMs).getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function isQuietHours(nowMs: number): boolean {
  const hour = new Date(nowMs).getHours();
  return hour >= 22 || hour < 6;
}

export default function FamilyHomeScreen() {
  const router = useRouter();
  const { circle, session, markNormal, sendCheckIn } = useCareCircle();
  const displayName = circle.elderName.trim() || 'Nanaji';
  const memberName = session?.memberName?.trim() || getPrimaryFamilyName(circle, 'Family');

  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);

  const inactivityThresholdMs = circle.settings.inactivityHours * 3_600_000;
  const isInactive =
    !isQuietHours(nowMs) && nowMs - circle.lastSeenAtMs > inactivityThresholdMs;
  const isAttention = circle.status === 'attention' || isInactive;

  useEffect(() => {
    if (circle.status === 'sos') {
      router.push('/family/sos');
    }
  }, [circle.status, router]);

  // Prevent hardware Back from returning to pairing/welcome screens
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        BackHandler.exitApp();
        return true;
      });
      return () => sub.remove();
    }, [])
  );

  const handleCall = () => {
    const phone = circle.elderPhone.trim();
    if (!phone) {
      Alert.alert(
        `Add ${displayName}'s number`,
        `Set ${displayName}'s phone number in Settings to call directly.`
      );
      return;
    }
    Linking.openURL(`tel:${phone}`).catch(() => {
      Alert.alert(`Calling ${displayName}`, `Opening phone dialer for ${displayName}.`);
    });
  };

  const handleCheckOnMe = async () => {
    await sendCheckIn(memberName).catch(() => {});
    router.push('/family/check-in');
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        <View style={styles.maxWidth}>
          {/* Top Greeting & Loved One Avatar */}
          <View style={styles.header}>
            <View style={styles.greetingCol}>
              <Text style={styles.greeting}>
                {getTimeGreeting(nowMs)}, {memberName}
              </Text>
              <Text style={styles.elderTitle}>{displayName}</Text>
            </View>
            <ElderAvatar
              name={displayName}
              photoUri={circle.elderPhotoUri}
              borderColor={isAttention ? Palette.amber : Palette.sage}
              size={56}
            />
          </View>

          {/* Status Card: All OK (Screen 8) vs Attention (Screen 9) */}
          {isAttention ? (
            <View style={styles.attentionCard}>
              <View style={styles.attentionHeader}>
                <View style={styles.attentionIconCircle}>
                  <MaterialIcons name="schedule" size={30} color={Palette.onAmber} />
                </View>
                <View style={styles.statusTextCol}>
                  <Text style={styles.attentionTitle}>Attention</Text>
                  <Text style={styles.attentionSubtitle}>
                    No movement since 9 AM, usually active by 7
                  </Text>
                </View>
              </View>

              <View style={styles.attentionActions}>
                <Pressable
                  onPress={handleCall}
                  accessibilityRole="button"
                  style={({ pressed }) => [styles.callNowBtn, pressed && styles.pressed]}>
                  <MaterialIcons name="call" size={20} color={Palette.onPrimary} />
                  <Text style={styles.callNowText}>Call now</Text>
                </Pressable>
                <Pressable
                  onPress={() => markNormal().catch(() => {})}
                  accessibilityRole="button"
                  style={({ pressed }) => [styles.normalBtn, pressed && styles.pressed]}>
                  <Text style={styles.normalText}>This is normal</Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <View style={styles.okCard}>
              <View style={styles.okRow}>
                <View style={styles.okIconCircle}>
                  <MaterialIcons name="check-circle" size={32} color={Palette.onSage} />
                </View>
                <View style={styles.statusTextCol}>
                  <Text style={styles.okTitle}>All OK</Text>
                  <Text style={styles.okSubtitle}>
                    {formatLastSeen(circle.lastSeenAtMs, nowMs)} · Battery {circle.batteryPercent}% ·{' '}
                    {circle.locationLabel}
                  </Text>
                </View>
              </View>
            </View>
          )}

          {/* Row of 3 Large Action Buttons */}
          <View style={styles.quickActionsRow}>
            <Pressable
              onPress={handleCheckOnMe}
              accessibilityRole="button"
              style={({ pressed }) => [styles.quickBtn, pressed && styles.pressed]}>
              <MaterialIcons name="waving-hand" size={26} color={Palette.primary} />
              <Text style={styles.quickBtnLabel}>Check on me</Text>
            </Pressable>

            <Pressable
              onPress={() => router.push('/family/location')}
              accessibilityRole="button"
              style={({ pressed }) => [styles.quickBtn, pressed && styles.pressed]}>
              <MaterialIcons name="location-on" size={26} color={Palette.primary} />
              <Text style={styles.quickBtnLabel}>Live location</Text>
            </Pressable>

            <Pressable
              onPress={handleCall}
              accessibilityRole="button"
              style={({ pressed }) => [
                isAttention ? styles.quickBtn : styles.quickBtnPrimary,
                pressed && styles.pressed,
              ]}>
              <MaterialIcons
                name="call"
                size={26}
                color={isAttention ? Palette.primary : Palette.onPrimary}
              />
              <Text
                style={
                  isAttention ? styles.quickBtnLabel : styles.quickBtnPrimaryLabel
                }>
                Call
              </Text>
            </Pressable>
          </View>

          {/* Recent Activity List */}
          <View style={styles.activitySection}>
            <Text style={styles.sectionTitle}>Recent activity</Text>

            <View style={styles.activityCard}>
              {circle.activities.length === 0 ? (
                <View style={styles.activityRowBetween}>
                  <Text style={styles.activityText}>
                    No activity yet. Everything is calm.
                  </Text>
                </View>
              ) : (
                circle.activities.slice(0, 4).map((item, idx) => (
                  <React.Fragment key={item.id}>
                    {idx > 0 ? <View style={styles.divider} /> : null}
                    <View style={styles.activityRowBetween}>
                      <View style={styles.activityRowInline}>
                        <View
                          style={[
                            styles.dot,
                            item.tone === 'sage'
                              ? styles.dotSage
                              : item.tone === 'coral'
                                ? styles.dotCoral
                                : styles.dotAmber,
                          ]}
                        />
                        <Text style={styles.activityText}>
                          {item.title}, {item.time}
                        </Text>
                      </View>
                      {item.tone === 'amber' && idx === 1 ? (
                        <Pressable
                          onPress={handleCall}
                          accessibilityRole="button"
                          style={({ pressed }) => [styles.inlineCallBtn, pressed && styles.pressed]}>
                          <Text style={styles.inlineCallText}>Call now</Text>
                        </Pressable>
                      ) : null}
                    </View>
                  </React.Fragment>
                ))
              )}
            </View>
          </View>
        </View>
      </ScrollView>

      <FamilyBottomNav activeTab="home" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Palette.surface,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Space.lg,
    paddingTop: Space.lg,
    paddingBottom: Space.lg,
    alignItems: 'center',
  },
  maxWidth: {
    width: '100%',
    maxWidth: 420,
    gap: Space.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Space.md,
  },
  greetingCol: {
    flex: 1,
  },
  greeting: {
    ...Typography.bodyMd,
    color: Palette.onSurfaceVariant,
  },
  elderTitle: {
    ...Typography.headlineLg,
    color: Palette.onSurface,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: Radii.full,
    borderWidth: 2,
  },
  okCard: {
    backgroundColor: Palette.sageContainer,
    borderRadius: Radii.xl,
    padding: Space.lg,
    borderWidth: 1,
    borderColor: Palette.sage,
  },
  okRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
  },
  okIconCircle: {
    width: 56,
    height: 56,
    borderRadius: Radii.full,
    backgroundColor: Palette.sage,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusTextCol: {
    flex: 1,
    gap: Space.xs,
  },
  okTitle: {
    ...Typography.headlineMd,
    color: Palette.onSageContainer,
  },
  okSubtitle: {
    ...Typography.bodyMd,
    color: Palette.onSageContainer,
    fontVariant: ['tabular-nums'],
  },
  attentionCard: {
    backgroundColor: Palette.amberContainer,
    borderRadius: Radii.xl,
    padding: Space.lg,
    borderWidth: 1,
    borderColor: Palette.amber,
    gap: Space.md,
  },
  attentionHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Space.md,
  },
  attentionIconCircle: {
    width: 56,
    height: 56,
    borderRadius: Radii.full,
    backgroundColor: Palette.amber,
    alignItems: 'center',
    justifyContent: 'center',
  },
  attentionTitle: {
    ...Typography.headlineMd,
    color: Palette.onAmberContainer,
  },
  attentionSubtitle: {
    ...Typography.bodyMd,
    color: Palette.onAmberContainer,
  },
  attentionActions: {
    flexDirection: 'row',
    gap: Space.sm,
  },
  callNowBtn: {
    flex: 1,
    minHeight: 56,
    paddingHorizontal: Space.md,
    borderRadius: Radii.md,
    backgroundColor: Palette.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.xs,
  },
  callNowText: {
    ...Typography.labelLg,
    color: Palette.onPrimary,
  },
  normalBtn: {
    flex: 1,
    minHeight: 56,
    paddingHorizontal: Space.md,
    borderRadius: Radii.md,
    backgroundColor: Palette.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: Palette.outline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  normalText: {
    ...Typography.labelLg,
    color: Palette.onSurface,
  },
  quickActionsRow: {
    flexDirection: 'row',
    gap: Space.sm,
  },
  quickBtn: {
    flex: 1,
    minHeight: 84,
    padding: Space.sm,
    borderRadius: Radii.xl,
    backgroundColor: Palette.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: Palette.outlineVariant,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.xs,
  },
  quickBtnPrimary: {
    flex: 1,
    minHeight: 84,
    padding: Space.sm,
    borderRadius: Radii.xl,
    backgroundColor: Palette.primary,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.xs,
  },
  quickBtnLabel: {
    ...Typography.labelMd,
    color: Palette.onSurface,
    textAlign: 'center',
  },
  quickBtnPrimaryLabel: {
    ...Typography.labelMd,
    color: Palette.onPrimary,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.9,
  },
  activitySection: {
    gap: Space.sm,
  },
  sectionTitle: {
    ...Typography.titleLg,
    color: Palette.onSurface,
  },
  activityCard: {
    backgroundColor: Palette.surfaceContainerLowest,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: Palette.outlineVariant,
  },
  activityRowBetween: {
    padding: Space.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Space.sm,
  },
  activityRowInline: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
  },
  divider: {
    height: 1,
    backgroundColor: Palette.outlineVariant,
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: Radii.full,
  },
  dotSage: {
    backgroundColor: Palette.sage,
  },
  dotAmber: {
    backgroundColor: Palette.amber,
  },
  dotCoral: {
    backgroundColor: Palette.coralDeep,
  },
  activityText: {
    ...Typography.bodyMd,
    color: Palette.onSurface,
    flex: 1,
    fontVariant: ['tabular-nums'],
  },
  inlineCallBtn: {
    minHeight: 40,
    paddingHorizontal: Space.md,
    borderRadius: Radii.md,
    backgroundColor: Palette.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inlineCallText: {
    ...Typography.labelMd,
    color: Palette.onPrimary,
  },
});
