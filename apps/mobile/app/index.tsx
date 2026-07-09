import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useColorScheme, View } from 'react-native';
import { can } from '@homeos/shared/authorization';
import { levelForXp, levelProgress, type FamilyRole } from '@homeos/types';
import { darkPalette, palette, radius, space } from '@/theme';

/**
 * Today screen.
 *
 * The role switcher is a development affordance, not a product feature: it
 * demonstrates that the *same* `can()` matrix the NestJS guards enforce also
 * drives what this screen renders. There is no second, mobile-only copy of the
 * permission rules to fall out of sync.
 *
 * Data is stubbed. Wiring it to the API is the next commit, not this one.
 */

const CHORES = [
  { id: '1', title: 'Take out the bins', points: 10, done: true },
  { id: '2', title: 'Wash the dishes', points: 15, done: true },
  { id: '3', title: 'Water the plants', points: 10, done: false },
  { id: '4', title: 'Cook dinner', points: 35, done: false },
] as const;

const ROLES: readonly FamilyRole[] = ['PARENT', 'GRANDPARENT', 'CHILD', 'GUEST'];

const XP = 520;

export default function TodayScreen() {
  const isDark = useColorScheme() === 'dark';
  const colors = isDark ? darkPalette : palette;
  const [role, setRole] = useState<FamilyRole>('CHILD');

  const styles = useMemo(() => createStyles(colors), [colors]);

  const canSeeBills = can(role, 'bill:read');
  const canApprove = can(role, 'chore:approve');
  const remaining = CHORES.filter((chore) => !chore.done).length;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.eyebrow}>TODAY</Text>
      <Text style={styles.heading}>
        {remaining === 0 ? 'All done.' : `${remaining} left to do.`}
      </Text>

      {/* Role switcher — dev only. */}
      <View style={styles.roleRow}>
        {ROLES.map((option) => {
          const active = option === role;
          return (
            <Pressable
              key={option}
              onPress={() => {
                setRole(option);
              }}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={[styles.rolePill, active && styles.rolePillActive]}
            >
              <Text style={[styles.rolePillText, active && styles.rolePillTextActive]}>
                {option.toLowerCase()}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.card}>
        {CHORES.map((chore) => (
          <View key={chore.id} style={styles.choreRow}>
            <View style={[styles.checkbox, chore.done && styles.checkboxDone]} />
            <Text style={[styles.choreTitle, chore.done && styles.choreTitleDone]}>
              {chore.title}
            </Text>
            <Text style={styles.chorePoints}>+{chore.points}</Text>
          </View>
        ))}
      </View>

      <View style={[styles.card, styles.accentCard]}>
        <Text style={styles.accentLabel}>Level {levelForXp(XP)}</Text>
        <View style={styles.progressTrack}>
          <View
            style={[styles.progressFill, { width: `${Math.round(levelProgress(XP) * 100)}%` }]}
          />
        </View>
        <Text style={styles.accentMeta}>{XP} XP</Text>
      </View>

      {canApprove ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Awaiting your approval</Text>
          <Text style={styles.cardBody}>Johnny submitted “Wash the dishes”.</Text>
        </View>
      ) : null}

      {canSeeBills ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Next bill</Text>
          <Text style={styles.cardBody}>Electricity · $142.50 · in 6 days</Text>
        </View>
      ) : (
        <Text style={styles.note}>
          Bills are hidden from your role ({role.toLowerCase()}) — the same rule the API enforces.
        </Text>
      )}
    </ScrollView>
  );
}

type Palette = typeof palette | typeof darkPalette;

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.surface },
    content: { padding: space.lg, gap: space.md, paddingBottom: space.xxl },

    eyebrow: {
      color: colors.inkMuted,
      fontSize: 12,
      letterSpacing: 2,
      fontWeight: '500',
    },
    heading: {
      color: colors.ink,
      fontSize: 40,
      fontWeight: '700',
      letterSpacing: -1.5,
      marginBottom: space.sm,
    },

    roleRow: { flexDirection: 'row', gap: space.xs, flexWrap: 'wrap', marginBottom: space.sm },
    rolePill: {
      paddingHorizontal: space.md,
      paddingVertical: space.sm,
      borderRadius: radius.pill,
      backgroundColor: colors.surfaceSunken,
    },
    rolePillActive: { backgroundColor: colors.ink },
    rolePillText: { color: colors.inkMuted, fontSize: 13 },
    rolePillTextActive: { color: colors.inkInverse },

    card: {
      backgroundColor: colors.surfaceSunken,
      borderRadius: radius.card,
      padding: space.lg,
      gap: space.sm,
    },
    cardTitle: { color: colors.ink, fontSize: 17, fontWeight: '600', letterSpacing: -0.3 },
    cardBody: { color: colors.inkMuted, fontSize: 15 },

    choreRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: 6 },
    checkbox: {
      width: 20,
      height: 20,
      borderRadius: 6,
      borderWidth: 1.5,
      borderColor: colors.inkSubtle,
    },
    checkboxDone: { backgroundColor: colors.accent, borderColor: colors.accent },
    choreTitle: { flex: 1, color: colors.ink, fontSize: 15 },
    choreTitleDone: { color: colors.inkSubtle, textDecorationLine: 'line-through' },
    chorePoints: { color: colors.inkMuted, fontSize: 13, fontVariant: ['tabular-nums'] },

    accentCard: { backgroundColor: colors.accent },
    accentLabel: { color: colors.accentForeground, fontSize: 17, fontWeight: '700' },
    accentMeta: { color: colors.accentForeground, fontSize: 13, opacity: 0.8 },
    progressTrack: {
      height: 6,
      borderRadius: radius.pill,
      backgroundColor: 'rgba(255,255,255,0.3)',
      overflow: 'hidden',
    },
    progressFill: {
      height: 6,
      borderRadius: radius.pill,
      backgroundColor: colors.accentForeground,
    },

    note: { color: colors.inkSubtle, fontSize: 13, lineHeight: 20, paddingHorizontal: space.xs },
  });
