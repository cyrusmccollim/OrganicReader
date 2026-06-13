import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import {
  Add01Icon,
  BookOpen01Icon,
  Home01Icon,
  Settings01Icon,
} from 'hugeicons-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ImportSource } from '../config/importSources';
import { Theme } from '../theme';
import { useThemedStyles } from '../ThemeContext';
import { Icon } from './icon';
import { ImportSheet } from './ImportSheet';

export type Tab = 'home' | 'library' | 'settings';

interface Props {
  current: Tab;
  onNavigate: (tab: Tab) => void;
  onImport: (source: ImportSource) => void;
}

export function NavigationBar({ current, onNavigate, onImport }: Props) {
  const { theme, styles } = useThemedStyles(makeStyles);
  const { colors } = theme;
  const { bottom } = useSafeAreaInsets();
  const [showImport, setShowImport] = useState(false);

  const renderTab = (tab: Tab, label: string, TabIcon: Icon) => {
    const color = tab === current ? colors.primary : colors.textSecondary;
    return (
      <TouchableOpacity style={styles.tab} onPress={() => onNavigate(tab)}>
        <TabIcon size={24} color={color} />
        <Text
          style={[styles.tabLabel, { color }]}
          numberOfLines={1}
          maxFontSizeMultiplier={1.3}
        >
          {label}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <>
      <View style={[styles.bar, { paddingBottom: bottom + 8 }]}>
        {renderTab('home', 'Home', Home01Icon)}
        {renderTab('library', 'Library', BookOpen01Icon)}
        {renderTab('settings', 'Settings', Settings01Icon)}
        <TouchableOpacity
          accessibilityLabel="Add document"
          style={styles.addSlot}
          onPress={() => setShowImport(true)}
          activeOpacity={0.8}
        >
          <View style={styles.addCircle}>
            <Add01Icon size={28} color={colors.onPrimary} />
          </View>
        </TouchableOpacity>
      </View>

      <ImportSheet
        visible={showImport}
        onClose={() => setShowImport(false)}
        onSelect={onImport}
      />
    </>
  );
}

const makeStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    bar: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border,
      paddingTop: 8,
      paddingHorizontal: 12,
    },
    tab: { flex: 1, alignItems: 'center', padding: 4, gap: 3 },
    tabLabel: { fontSize: 12, fontWeight: '600' },
    addSlot: { flex: 1, alignItems: 'center', paddingVertical: 6 },
    addCircle: {
      width: 52,
      height: 52,
      borderRadius: 26,
      backgroundColor: colors.primary,
      justifyContent: 'center',
      alignItems: 'center',
    },
  });
