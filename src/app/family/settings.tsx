import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ElderAvatar } from '@/components/fikar-not/ElderAvatar';
import { FamilyBottomNav } from '@/components/fikar-not/FamilyBottomNav';
import { LiveOsmMap } from '@/components/fikar-not/LiveOsmMap';
import { Palette, Radii, Space, Typography } from '@/constants/design-system';
import { useCareCircle } from '@/context/CareCircleContext';
import {
  getLearningProgress,
  getPrimaryFamilyName,
  getPronouns,
} from '@/services/careCircle';

const RADIUS_STEPS = [100, 150, 200, 250, 300, 400, 500] as const;

export default function FamilySettingsScreen() {
  const router = useRouter();
  const {
    circle,
    session,
    updateSettings,
    updatePhones,
    updateElderPhoto,
    setCurrentSpotAsHome,
    resetPairing,
  } = useCareCircle();

  const handlePickPhoto = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission needed', 'Allow photo access to set a profile picture.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.25,
      base64: true,
    });
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      const uri = asset.base64
        ? `data:image/jpeg;base64,${asset.base64}`
        : asset.uri;
      await updateElderPhoto(uri);
    }
  };

  const displayName = circle.elderName.trim() || 'Nanaji';
  const memberName = session?.memberName?.trim() || getPrimaryFamilyName(circle, 'Family');
  const pronouns = getPronouns(circle.elderPronoun, displayName);
  const { inactivityHours, safeZoneRadius, lateNightAlert } = circle.settings;
  const learning = getLearningProgress(circle.createdAtMs);
  const [elderPhoneInput, setElderPhoneInput] = useState(circle.elderPhone);
  const [familyPhoneInput, setFamilyPhoneInput] = useState(circle.familyPhone);

  const handleSavePhones = async () => {
    await updatePhones({
      elderPhone: elderPhoneInput.trim(),
      familyPhone: familyPhoneInput.trim(),
    });
    Alert.alert('Saved', 'Phone numbers have been updated for your circle.');
  };

  const handleQuietHours = () => {
    Alert.alert('Quiet hours (sleep)', 'Sleep quiet hours are set to 10:00 PM – 6:30 AM.');
  };

  const handleInvite = () => {
    Alert.alert(
      'Invite family',
      `Share pairing code ${circle.code.slice(0, 3)} ${circle.code.slice(3, 6)} with another family member to join.`
    );
  };

  const handleSwitchMode = () => {
    Alert.alert('Switch mode?', 'Return to the welcome screen to re-pair this phone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Switch',
        onPress: async () => {
          await resetPairing();
          router.replace('/');
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        <View style={styles.maxWidth}>
          <Pressable onLongPress={handleSwitchMode}>
            <Text style={styles.pageTitle}>Settings</Text>
          </Pressable>

          {/* Alerts Card */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Alerts</Text>

            <View style={styles.stepperRow}>
              <Text style={styles.rowLabel}>Alert me after no activity for</Text>
              <View style={styles.stepperControls}>
                <Pressable
                  onPress={() =>
                    updateSettings({
                      inactivityHours: Math.max(1, inactivityHours - 1),
                    }).catch(() => {})
                  }
                  accessibilityRole="button"
                  accessibilityLabel="Decrease hours"
                  style={styles.stepperBtn}>
                  <MaterialIcons name="remove" size={20} color={Palette.onSurface} />
                </Pressable>
                <Text style={styles.stepperValue}>{inactivityHours} hrs</Text>
                <Pressable
                  onPress={() =>
                    updateSettings({
                      inactivityHours: Math.min(12, inactivityHours + 1),
                    }).catch(() => {})
                  }
                  accessibilityRole="button"
                  accessibilityLabel="Increase hours"
                  style={styles.stepperBtn}>
                  <MaterialIcons name="add" size={20} color={Palette.onSurface} />
                </Pressable>
              </View>
            </View>

            <Pressable onPress={handleQuietHours} style={styles.quietHoursRow}>
              <View>
                <Text style={styles.rowLabel}>Quiet hours (sleep)</Text>
                <Text style={styles.quietHoursSub}>10:00 PM – 6:30 AM</Text>
              </View>
              <MaterialIcons
                name="chevron-right"
                size={22}
                color={Palette.onSurfaceVariant}
              />
            </Pressable>
          </View>

          {/* Safe Zone Card */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Safe zone</Text>

            <View style={styles.miniMapBox}>
              <LiveOsmMap
                latitude={circle.homeLocation?.latitude ?? circle.latitude ?? 28.4595}
                longitude={circle.homeLocation?.longitude ?? circle.longitude ?? 77.0266}
                safeZoneRadius={safeZoneRadius}
                elderName={displayName}
                statusLabel="Home"
                interactive={false}
                zoom={15}
              />
            </View>

            <View style={styles.sliderSection}>
              <View style={styles.sliderHeader}>
                <Text style={styles.sliderLabel}>Home radius</Text>
                <Text style={styles.sliderValue}>{safeZoneRadius} m</Text>
              </View>
              <View style={styles.radiusChips}>
                {RADIUS_STEPS.map((step) => {
                  const selected = safeZoneRadius === step;
                  return (
                    <Pressable
                      key={step}
                      onPress={() =>
                        updateSettings({ safeZoneRadius: step }).catch(() => {})
                      }
                      accessibilityRole="button"
                      style={[
                        styles.radiusStep,
                        selected && styles.radiusStepSelected,
                      ]}>
                      <Text
                        style={[
                          styles.radiusStepText,
                          selected && styles.radiusStepTextSelected,
                        ]}>
                        {step}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <Pressable
              onPress={() =>
                updateSettings({ lateNightAlert: !lateNightAlert }).catch(() => {})
              }
              accessibilityRole="switch"
              accessibilityState={{ checked: lateNightAlert }}
              accessibilityLabel={`Alert if ${pronouns.subj} leaves late at night`}
              style={styles.switchRow}>
              <Text style={styles.rowLabel}>
                Alert if {pronouns.subj} leaves late at night
              </Text>
              <View
                style={[
                  styles.track,
                  lateNightAlert ? styles.trackOn : styles.trackOff,
                ]}>
                <View
                  style={[
                    styles.thumb,
                    lateNightAlert ? styles.thumbOn : styles.thumbOff,
                  ]}
                />
              </View>
            </Pressable>
          </View>

          {/* Routine Learning Card */}
          <Pressable
            onPress={() => router.push('/family/learning')}
            accessibilityRole="button"
            style={styles.card}>
            <View style={styles.routineHeader}>
              <Text style={styles.cardTitle}>Routine</Text>
              <Text style={styles.routineDay}>
                Day {learning.day} of {learning.totalDays}
              </Text>
            </View>
            <Text style={styles.rowLabel}>
              Fikar Not is learning {displayName}&apos;s normal day
            </Text>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${learning.percent}%` }]} />
            </View>
            <Text style={styles.routineHint}>
              After 7 days, check-ins adapt to when {displayName} usually wakes up and goes
              for walks.
            </Text>
          </Pressable>

          {/* Family Members Card */}
          <View style={styles.card}>
            <View style={styles.membersHeader}>
              <Text style={styles.cardTitle}>Family members</Text>
              <Pressable onPress={handleInvite} style={styles.inviteBtn}>
                <Text style={styles.inviteText}>Invite</Text>
              </Pressable>
            </View>

            <View style={styles.membersList}>
              {(circle.familyMembers.length > 0
                ? circle.familyMembers
                : [{ uid: 'you', name: memberName, pushToken: null }]
              ).map((member, index) => (
                <View key={member.uid} style={styles.memberRow}>
                  <View
                    style={[
                      styles.memberAvatar,
                      {
                        backgroundColor:
                          index % 2 === 0
                            ? Palette.primaryContainer
                            : Palette.sageContainer,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.memberInitial,
                        {
                          color:
                            index % 2 === 0
                              ? Palette.onPrimaryContainer
                              : Palette.onSageContainer,
                        },
                      ]}>
                      {member.name.charAt(0).toUpperCase()}
                    </Text>
                  </View>
                  <Text style={styles.memberName}>
                    {member.name}
                    {member.name === memberName ? ' (You)' : ''}
                  </Text>
                </View>
              ))}
            </View>
          </View>

          {/* Privacy Link */}
          <Pressable
            onPress={() => router.push('/elder/consent')}
            accessibilityRole="button"
            style={styles.privacyCard}>
            <View style={styles.privacyLeft}>
              <MaterialIcons name="verified-user" size={22} color={Palette.primary} />
              <Text style={styles.privacyText}>
                What {displayName} shares with us
              </Text>
            </View>
            <MaterialIcons
              name="chevron-right"
              size={22}
              color={Palette.onSurfaceVariant}
            />
          </Pressable>

          {/* Phone Numbers & Photo Card */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{displayName}&apos;s profile &amp; phones</Text>
            <Pressable
              onPress={handlePickPhoto}
              accessibilityRole="button"
              style={styles.quietHoursRowNoBorder}>
              <View style={styles.privacyLeft}>
                <ElderAvatar
                  name={displayName}
                  photoUri={circle.elderPhotoUri}
                  size={44}
                />
                <Text style={styles.rowLabel}>
                  {circle.elderPhotoUri ? `Change ${displayName}'s photo` : `Add ${displayName}'s photo`}
                </Text>
              </View>
              <MaterialIcons name="photo-camera" size={22} color={Palette.primary} />
            </Pressable>
            <View style={styles.phoneField}>
              <Text style={styles.sliderLabel}>{displayName}&apos;s phone number</Text>
              <TextInput
                value={elderPhoneInput}
                onChangeText={setElderPhoneInput}
                placeholder="+91 98765 43210"
                placeholderTextColor={Palette.onSurfaceVariant}
                keyboardType="phone-pad"
                style={styles.phoneInput}
              />
            </View>
            <View style={styles.phoneField}>
              <Text style={styles.sliderLabel}>
                Your phone number (for Call {memberName})
              </Text>
              <TextInput
                value={familyPhoneInput}
                onChangeText={setFamilyPhoneInput}
                placeholder="+91 98765 43210"
                placeholderTextColor={Palette.onSurfaceVariant}
                keyboardType="phone-pad"
                style={styles.phoneInput}
              />
            </View>
            <Pressable
              onPress={handleSavePhones}
              accessibilityRole="button"
              style={styles.savePhonesBtn}>
              <Text style={styles.savePhonesText}>Save phone numbers</Text>
            </Pressable>
          </View>

          {/* Home Safe Zone & 1-Device Mode Switch */}
          <View style={styles.card}>
            <Pressable
              onPress={async () => {
                await setCurrentSpotAsHome();
                Alert.alert('Home updated', 'Home safe zone is set to the latest GPS location.');
              }}
              accessibilityRole="button"
              style={styles.quietHoursRowNoBorder}>
              <Text style={styles.rowLabel}>Set latest GPS spot as Home</Text>
              <MaterialIcons name="my-location" size={22} color={Palette.primary} />
            </Pressable>

            <Pressable
              onPress={handleSwitchMode}
              accessibilityRole="button"
              style={styles.quietHoursRow}>
              <Text style={styles.rowLabel}>Switch phone mode (Elder / Family)</Text>
              <MaterialIcons name="swap-horiz" size={22} color={Palette.primary} />
            </Pressable>
          </View>
        </View>
      </ScrollView>

      <FamilyBottomNav activeTab="settings" />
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
  pageTitle: {
    ...Typography.headlineLg,
    color: Palette.onSurface,
  },
  card: {
    backgroundColor: Palette.surfaceContainerLowest,
    borderRadius: Radii.xl,
    padding: Space.lg,
    borderWidth: 1,
    borderColor: Palette.outlineVariant,
    gap: Space.md,
  },
  cardTitle: {
    ...Typography.titleLg,
    color: Palette.onSurface,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Space.md,
  },
  rowLabel: {
    ...Typography.bodyMd,
    color: Palette.onSurface,
    flex: 1,
  },
  stepperControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
  },
  stepperBtn: {
    width: 40,
    height: 40,
    borderRadius: Radii.full,
    backgroundColor: Palette.surfaceContainerLow,
    borderWidth: 1,
    borderColor: Palette.outlineVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperValue: {
    ...Typography.titleMd,
    color: Palette.primary,
    minWidth: 48,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  quietHoursRow: {
    paddingTop: Space.sm,
    borderTopWidth: 1,
    borderTopColor: Palette.outlineVariant,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Space.md,
  },
  quietHoursSub: {
    ...Typography.labelMd,
    color: Palette.onSurfaceVariant,
    fontVariant: ['tabular-nums'],
  },
  miniMapBox: {
    width: '100%',
    height: 120,
    borderRadius: Radii.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Palette.outlineVariant,
  },
  miniMapCenter: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniZoneCircle: {
    width: 76,
    height: 76,
    borderRadius: Radii.full,
    backgroundColor: 'rgba(31, 111, 107, 0.2)',
    borderWidth: 2,
    borderColor: Palette.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sliderSection: {
    gap: Space.xs,
  },
  sliderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sliderLabel: {
    ...Typography.labelMd,
    color: Palette.onSurfaceVariant,
  },
  sliderValue: {
    ...Typography.labelMd,
    color: Palette.primary,
    fontVariant: ['tabular-nums'],
  },
  radiusChips: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Space.xs,
  },
  radiusStep: {
    flex: 1,
    minHeight: 36,
    borderRadius: Radii.sm,
    backgroundColor: Palette.surfaceContainerLow,
    borderWidth: 1,
    borderColor: Palette.outlineVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radiusStepSelected: {
    backgroundColor: Palette.primary,
    borderColor: Palette.primary,
  },
  radiusStepText: {
    ...Typography.labelMd,
    fontSize: 12,
    color: Palette.onSurfaceVariant,
    fontVariant: ['tabular-nums'],
  },
  radiusStepTextSelected: {
    color: Palette.onPrimary,
  },
  switchRow: {
    paddingTop: Space.sm,
    borderTopWidth: 1,
    borderTopColor: Palette.outlineVariant,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Space.md,
  },
  track: {
    width: 56,
    height: 32,
    borderRadius: Radii.full,
    padding: 4,
    justifyContent: 'center',
  },
  trackOn: {
    backgroundColor: Palette.primary,
  },
  trackOff: {
    backgroundColor: Palette.outline,
  },
  thumb: {
    width: 24,
    height: 24,
    borderRadius: Radii.full,
  },
  thumbOn: {
    backgroundColor: Palette.onPrimary,
    transform: [{ translateX: 24 }],
  },
  thumbOff: {
    backgroundColor: Palette.surfaceContainerLowest,
    transform: [{ translateX: 0 }],
  },
  routineHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  routineDay: {
    ...Typography.labelMd,
    color: Palette.primary,
    fontVariant: ['tabular-nums'],
  },
  progressTrack: {
    width: '100%',
    height: 12,
    borderRadius: Radii.full,
    backgroundColor: Palette.primaryContainer,
    overflow: 'hidden',
  },
  progressFill: {
    width: '57%',
    height: '100%',
    borderRadius: Radii.full,
    backgroundColor: Palette.primary,
  },
  routineHint: {
    ...Typography.labelMd,
    color: Palette.onSurfaceVariant,
  },
  membersHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  inviteBtn: {
    minHeight: 40,
    paddingHorizontal: Space.md,
    borderRadius: Radii.full,
    backgroundColor: Palette.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inviteText: {
    ...Typography.labelMd,
    color: Palette.onPrimaryContainer,
  },
  membersList: {
    gap: Space.sm,
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
  },
  memberAvatar: {
    width: 40,
    height: 40,
    borderRadius: Radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  memberInitial: {
    ...Typography.titleMd,
  },
  memberName: {
    ...Typography.bodyMd,
    color: Palette.onSurface,
    flex: 1,
  },
  privacyCard: {
    backgroundColor: Palette.surfaceContainerLowest,
    borderRadius: Radii.xl,
    padding: Space.lg,
    borderWidth: 1,
    borderColor: Palette.outlineVariant,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Space.md,
  },
  privacyLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
  },
  privacyText: {
    ...Typography.titleMd,
    color: Palette.onSurface,
    flex: 1,
  },
  phoneField: {
    gap: Space.xs,
  },
  phoneInput: {
    minHeight: 48,
    paddingHorizontal: Space.md,
    borderRadius: Radii.md,
    backgroundColor: Palette.surfaceContainerLow,
    borderWidth: 1,
    borderColor: Palette.outlineVariant,
    ...Typography.bodyMd,
    color: Palette.onSurface,
    fontVariant: ['tabular-nums'],
  },
  savePhonesBtn: {
    minHeight: 48,
    borderRadius: Radii.md,
    backgroundColor: Palette.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  savePhonesText: {
    ...Typography.labelLg,
    color: Palette.onPrimary,
  },
  quietHoursRowNoBorder: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Space.md,
  },
});
