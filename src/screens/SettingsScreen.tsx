import React from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import {
  Delete01Icon,
  InformationCircleIcon,
  Moon02Icon,
  PaintBoardIcon,
} from 'hugeicons-react-native';
import { version } from '../../package.json';
import { ScreenTitle } from '../components/ScreenTitle';
import {
  SettingsRow,
  SettingsSection,
  SwitchRow,
} from '../components/SettingsList';
import { ACCENT_COLORS, Theme, accentShade } from '../theme';
import { useTheme, useThemedStyles } from '../ThemeContext';

interface Props {
  onShowDeletedFiles: () => void;
}

export function SettingsScreen({ onShowDeletedFiles }: Props) {
  const { styles } = useThemedStyles(makeStyles);
  const { isDark, accent, updateTheme } = useTheme();

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <ScreenTitle title="Settings" />

      <SettingsSection title="Appearance">
        <SwitchRow
          icon={Moon02Icon}
          label="Dark mode"
          value={isDark}
          onChange={value => updateTheme({ isDark: value })}
        />
        <SettingsRow icon={PaintBoardIcon} label="Accent">
          <View style={styles.swatches}>
            {ACCENT_COLORS.map(color => (
              <TouchableOpacity
                key={color.id}
                accessibilityLabel={color.name}
                accessibilityState={{ selected: accent.id === color.id }}
                style={[
                  styles.swatchRing,
                  accent.id === color.id && styles.swatchSelected,
                ]}
                onPress={() => updateTheme({ accent: color })}
                hitSlop={{ top: 10, bottom: 10 }}
              >
                <View
                  style={[
                    styles.swatch,
                    { backgroundColor: accentShade(color, isDark) },
                  ]}
                />
              </TouchableOpacity>
            ))}
          </View>
        </SettingsRow>
      </SettingsSection>

      <SettingsSection title="Library">
        <SettingsRow
          icon={Delete01Icon}
          label="Deleted files"
          onPress={onShowDeletedFiles}
          chevron
        />
      </SettingsSection>

      <SettingsSection title="About">
        <SettingsRow
          icon={InformationCircleIcon}
          label="Version"
          value={version}
        />
      </SettingsSection>
    </ScrollView>
  );
}

function makeStyles(theme: Theme) {
  const { colors, spacing } = theme;
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    scrollContent: { paddingHorizontal: spacing.lg },
    swatches: { flexDirection: 'row' },
    swatchRing: {
      padding: 3,
      borderRadius: 16,
      borderWidth: 2,
      borderColor: 'transparent',
    },
    swatchSelected: { borderColor: colors.textPrimary },
    swatch: { width: 20, height: 20, borderRadius: 10 },
  });
}
