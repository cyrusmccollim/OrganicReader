import React, { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  CheckmarkCircle01Icon,
  Clock01Icon,
  Delete01Icon,
  File02Icon,
  InformationCircleIcon,
  Moon02Icon,
  Notification01Icon,
  Share01Icon,
  StarIcon,
} from 'hugeicons-react-native';
import { version } from '../../package.json';
import { BottomSheet } from '../components/BottomSheet';
import {
  SettingsRow,
  SettingsSection,
  SwitchRow,
} from '../components/SettingsList';
import { ACCENT_COLORS, Theme } from '../theme';
import { useTheme, useThemedStyles } from '../ThemeContext';

const DAILY_GOALS = ['30 min', '1 hr', '1.5 hr', '2 hr', '3 hr', 'No limit'];

interface Props {
  onShowDeletedFiles: () => void;
}

export function SettingsScreen({ onShowDeletedFiles }: Props) {
  const { theme, styles } = useThemedStyles(makeStyles);
  const { isDark, accent, updateTheme } = useTheme();

  // Placeholders: nothing reads or saves these yet.
  const [suggestions, setSuggestions] = useState(true);
  const [notifications, setNotifications] = useState(true);
  const [dailyGoal, setDailyGoal] = useState('1 hr');
  const [showGoals, setShowGoals] = useState(false);

  return (
    <>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerRow}>
          <Text style={styles.headerTitle}>Settings</Text>
        </View>

        <SettingsSection title="Reading">
          <SettingsRow
            icon={Clock01Icon}
            label="Daily Goal"
            value={dailyGoal}
            onPress={() => setShowGoals(true)}
            chevron
          />
          <SwitchRow
            icon={Notification01Icon}
            label="Notifications"
            value={notifications}
            onChange={setNotifications}
          />
        </SettingsSection>

        <SettingsSection title="Appearance">
          <SwitchRow
            icon={Moon02Icon}
            label="Dark Mode"
            value={isDark}
            onChange={value => updateTheme({ isDark: value })}
          />
          <View style={styles.accentSection}>
            <Text style={styles.accentLabel}>Accent Color</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.swatchRow}
            >
              {ACCENT_COLORS.map(color => (
                <TouchableOpacity
                  key={color.id}
                  style={[
                    styles.swatch,
                    { backgroundColor: color.value },
                    accent.id === color.id && styles.swatchSelected,
                  ]}
                  onPress={() => updateTheme({ accent: color })}
                >
                  {accent.id === color.id && <View style={styles.swatchDot} />}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </SettingsSection>

        <SettingsSection title="Content">
          <SwitchRow
            icon={File02Icon}
            label="File Suggestions"
            value={suggestions}
            onChange={setSuggestions}
          />
          <SettingsRow
            icon={Delete01Icon}
            label="Deleted Files"
            onPress={onShowDeletedFiles}
            chevron
          />
        </SettingsSection>

        {/* Not implemented yet. */}
        <SettingsSection title="Support">
          <SettingsRow icon={Share01Icon} label="Share OrganicReader" chevron />
          <SettingsRow icon={StarIcon} label="Rate the App" chevron />
          <SettingsRow
            icon={InformationCircleIcon}
            label="About"
            value={`v${version}`}
            chevron
          />
        </SettingsSection>

        <Text style={styles.footer}>OrganicReader v{version}</Text>
      </ScrollView>

      <BottomSheet
        visible={showGoals}
        onClose={() => setShowGoals(false)}
        title="Daily Reading Goal"
      >
        {DAILY_GOALS.map(goal => (
          <TouchableOpacity
            key={goal}
            style={styles.goal}
            onPress={() => {
              setDailyGoal(goal);
              setShowGoals(false);
            }}
          >
            <Text
              style={[styles.goalText, dailyGoal === goal && styles.goalActive]}
            >
              {goal}
            </Text>
            {dailyGoal === goal && (
              <CheckmarkCircle01Icon size={20} color={theme.colors.primary} />
            )}
          </TouchableOpacity>
        ))}
      </BottomSheet>
    </>
  );
}

function makeStyles(theme: Theme) {
  const { colors, spacing } = theme;
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    scrollContent: { padding: spacing.lg, paddingBottom: 40 },
    headerRow: {
      alignItems: 'center',
      marginTop: spacing.xl,
      marginBottom: spacing.lg,
    },
    headerTitle: { fontSize: 22, fontWeight: '700', color: colors.primary },
    // Accent color picker
    accentLabel: { fontSize: 15, fontWeight: '500', color: colors.textPrimary },
    accentSection: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: 12,
      paddingHorizontal: 14,
    },
    swatchRow: { flexDirection: 'row', gap: 10, paddingLeft: 20 },
    swatch: {
      width: 24,
      height: 24,
      borderRadius: 12,
      justifyContent: 'center',
      alignItems: 'center',
    },
    swatchSelected: { borderWidth: 2, borderColor: colors.textPrimary },
    swatchDot: {
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor: 'rgba(255,255,255,0.9)',
    },
    footer: {
      textAlign: 'center',
      color: colors.textSecondary,
      fontSize: 12,
      marginTop: 8,
      marginBottom: 16,
    },
    goal: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: 16,
      paddingHorizontal: 4,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.border,
    },
    goalText: { fontSize: 15, color: colors.textPrimary },
    goalActive: { color: colors.primary, fontWeight: '600' },
  });
}
