import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { TextFontIcon } from 'hugeicons-react-native';
import { BottomSheet } from '../../components/BottomSheet';
import {
  FONT_FAMILIES,
  FONT_SIZE,
  READER_PALETTES,
  ReaderFont,
  ReaderTheme,
} from '../../config/readerSettings';
import { useReaderSettings } from '../../context/ReaderSettingsContext';
import { Theme } from '../../theme';
import { useThemedStyles } from '../../ThemeContext';
import { clamp } from '../../utils/clamp';

const READER_THEMES = Object.keys(READER_PALETTES) as ReaderTheme[];
const FONTS = Object.keys(FONT_FAMILIES) as ReaderFont[];

interface Props {
  visible: boolean;
  onClose: () => void;
}

export function AppearanceSheet({ visible, onClose }: Props) {
  const { theme, styles } = useThemedStyles(makeStyles);
  const { appearance, updateAppearance } = useReaderSettings();
  const { fontSize } = appearance;

  const { min, max, step } = FONT_SIZE;
  const fill = ((fontSize - min) / (max - min)) * 100;
  const resize = (delta: number) =>
    updateAppearance({ fontSize: clamp(fontSize + delta, min, max) });

  return (
    <BottomSheet visible={visible} onClose={onClose} title="Appearance">
      <ScrollView showsVerticalScrollIndicator={false}>
        <Text style={styles.sectionLabel}>Theme</Text>
        <View style={styles.themes}>
          {READER_THEMES.map(id => {
            const { label, colors } = READER_PALETTES[id];
            return (
              <TouchableOpacity
                key={id}
                style={[
                  styles.theme,
                  { backgroundColor: colors.background },
                  appearance.theme === id && styles.themeSelected,
                ]}
                onPress={() => updateAppearance({ theme: id })}
              >
                <Text style={[styles.themeLabel, { color: colors.textPrimary }]}>
                  {label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={styles.sectionLabel}>Text Size</Text>
        <View style={styles.sizeRow}>
          <TouchableOpacity
            accessibilityLabel="Smaller text"
            style={styles.sizeButton}
            onPress={() => resize(-step)}
          >
            <TextFontIcon size={16} color={theme.colors.textPrimary} />
          </TouchableOpacity>
          <View style={styles.sizeTrack}>
            <View style={[styles.sizeFill, { width: `${fill}%` }]} />
          </View>
          <TouchableOpacity
            accessibilityLabel="Larger text"
            style={styles.sizeButton}
            onPress={() => resize(step)}
          >
            <TextFontIcon size={24} color={theme.colors.textPrimary} />
          </TouchableOpacity>
        </View>

        <Text style={styles.sectionLabel}>Typography</Text>
        <View style={styles.fonts}>
          {FONTS.map(font => {
            const isSelected = appearance.fontStyle === font;
            return (
              <TouchableOpacity
                key={font}
                style={[styles.font, isSelected && styles.fontSelected]}
                onPress={() => updateAppearance({ fontStyle: font })}
              >
                <Text
                  style={[
                    styles.fontPreview,
                    { fontFamily: FONT_FAMILIES[font] },
                    isSelected && styles.fontPreviewSelected,
                  ]}
                >
                  Aa
                </Text>
                <Text style={styles.fontLabel}>{font}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>
    </BottomSheet>
  );
}

const makeStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    sectionLabel: {
      fontSize: 12,
      fontWeight: '700',
      letterSpacing: 1.5,
      textTransform: 'uppercase',
      marginBottom: 10,
      marginTop: 4,
      color: colors.textSecondary,
    },
    themes: { flexDirection: 'row', gap: 10, marginBottom: 24 },
    theme: {
      flex: 1,
      height: 56,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.1)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    themeSelected: { borderColor: colors.primary, borderWidth: 2 },
    themeLabel: { fontSize: 13, fontWeight: '700' },
    sizeRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 16,
      marginBottom: 24,
    },
    sizeButton: {
      width: 44,
      height: 44,
      borderRadius: 22,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: colors.recessed,
    },
    sizeTrack: {
      flex: 1,
      height: 6,
      borderRadius: 3,
      overflow: 'hidden',
      backgroundColor: colors.border,
    },
    sizeFill: { height: 6, borderRadius: 3, backgroundColor: colors.primary },
    fonts: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    font: {
      width: '31%',
      aspectRatio: 1,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: 'transparent',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.recessed,
    },
    fontSelected: {
      borderColor: colors.primary,
      backgroundColor: `${colors.primary}11`,
    },
    fontPreview: {
      fontSize: 24,
      fontWeight: '600',
      marginBottom: 4,
      color: colors.textPrimary,
    },
    fontPreviewSelected: { color: colors.primary },
    fontLabel: { fontSize: 12, fontWeight: '700', color: colors.textSecondary },
  });
