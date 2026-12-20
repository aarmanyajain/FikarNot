import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FamilyBottomNav } from '@/components/fikar-not/FamilyBottomNav';
import { Palette, Radii, Space, Typography } from '@/constants/design-system';
import { useCareCircle } from '@/context/CareCircleContext';
import { ActivityEntry } from '@/services/careCircle';

type FilterType = 'all' | 'attention' | 'checkins';

export default function AlertsHistoryScreen() {
  const { circle } = useCareCircle();
  const [filter, setFilter] = useState<FilterType>('all');

  const filtered = circle.activities.filter((item) =>
    filter === 'all' ? true : item.category === filter
  );

  const todayItems = filtered.filter((item) => item.day === 'Today');
  const yesterdayItems = filtered.filter((item) => item.day === 'Yesterday');

  const renderGroup = (label: string, groupItems: ActivityEntry[]) => {
    if (groupItems.length === 0) return null;

    return (
      <View style={styles.group}>
        <Text style={styles.groupLabel}>{label}</Text>
        <View style={styles.groupCard}>
          {groupItems.map((item, idx) => {
            const isSage = item.tone === 'sage';
            const isCoral = item.tone === 'coral';
            return (
              <React.Fragment key={item.id}>
                {idx > 0 ? <View style={styles.divider} /> : null}
                <View style={styles.itemRow}>
                  <View style={styles.itemLeft}>
                    <View
                      style={[
                        styles.iconCircle,
                        isSage
                          ? styles.iconSage
                          : isCoral
                            ? styles.iconCoral
                            : styles.iconAmber,
                      ]}>
                      <MaterialIcons
                        name={item.icon}
                        size={20}
                        color={
                          isSage
                            ? Palette.onSageContainer
                            : isCoral
                              ? Palette.onCoralContainer
                              : Palette.onAmberContainer
                        }
                      />
                    </View>
                    <View style={styles.itemCopy}>
                      <Text style={styles.itemTitle}>{item.title}</Text>
                      <Text style={styles.itemTime}>{item.time}</Text>
                    </View>
                  </View>
                  <View
                    style={[
                      styles.statusDot,
                      isSage
                        ? styles.dotSage
                        : isCoral
                          ? styles.dotCoral
                          : styles.dotAmber,
                    ]}
                  />
                </View>
              </React.Fragment>
            );
          })}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        <View style={styles.maxWidth}>
          <View style={styles.header}>
            <Text style={styles.title}>Alerts</Text>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipsRow}>
              {(
                [
                  { key: 'all', label: 'All' },
                  { key: 'attention', label: 'Needs attention' },
                  { key: 'checkins', label: 'Check-ins' },
                ] as const
              ).map((chip) => {
                const selected = filter === chip.key;
                return (
                  <Pressable
                    key={chip.key}
                    onPress={() => setFilter(chip.key)}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    style={[
                      styles.chip,
                      selected ? styles.chipSelected : styles.chipDefault,
                    ]}>
                    <Text
                      style={[
                        styles.chipText,
                        selected ? styles.chipTextSelected : styles.chipTextDefault,
                      ]}>
                      {chip.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          {filtered.length === 0 ? (
            <View style={styles.groupCard}>
              <View style={styles.itemRow}>
                <Text style={styles.itemTitle}>No alerts yet. Everything is calm.</Text>
              </View>
            </View>
          ) : (
            <>
              {renderGroup('Today', todayItems)}
              {renderGroup('Yesterday', yesterdayItems)}
            </>
          )}
        </View>
      </ScrollView>

      <FamilyBottomNav activeTab="alerts" />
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
    gap: Space.md,
  },
  title: {
    ...Typography.headlineLg,
    color: Palette.onSurface,
  },
  chipsRow: {
    flexDirection: 'row',
    gap: Space.sm,
  },
  chip: {
    minHeight: 44,
    paddingHorizontal: Space.md,
    borderRadius: Radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipSelected: {
    backgroundColor: Palette.primary,
  },
  chipDefault: {
    backgroundColor: Palette.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: Palette.outline,
  },
  chipText: {
    ...Typography.labelMd,
  },
  chipTextSelected: {
    color: Palette.onPrimary,
  },
  chipTextDefault: {
    color: Palette.onSurface,
  },
  group: {
    gap: Space.sm,
  },
  groupLabel: {
    ...Typography.labelMd,
    color: Palette.onSurfaceVariant,
  },
  groupCard: {
    backgroundColor: Palette.surfaceContainerLowest,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: Palette.outlineVariant,
  },
  divider: {
    height: 1,
    backgroundColor: Palette.outlineVariant,
  },
  itemRow: {
    padding: Space.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Space.md,
  },
  itemLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: Radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconSage: {
    backgroundColor: Palette.sageContainer,
  },
  iconAmber: {
    backgroundColor: Palette.amberContainer,
  },
  iconCoral: {
    backgroundColor: Palette.coralContainer,
  },
  itemCopy: {
    flex: 1,
  },
  itemTitle: {
    ...Typography.bodyMd,
    color: Palette.onSurface,
  },
  itemTime: {
    ...Typography.labelMd,
    color: Palette.onSurfaceVariant,
    fontVariant: ['tabular-nums'],
  },
  statusDot: {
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
});
