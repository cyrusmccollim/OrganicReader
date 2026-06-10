import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ArrowLeft01Icon } from 'hugeicons-react-native';
import { Theme } from '../theme';
import { useThemedStyles } from '../ThemeContext';

interface Props {
  title: string;
  onBack: () => void;
  /** Shown on the right. */
  action?: React.ReactNode;
}

export function ScreenHeader({ title, onBack, action }: Props) {
  const { theme, styles } = useThemedStyles(makeStyles);
  return (
    <View style={styles.row}>
      <TouchableOpacity
        accessibilityLabel="Back"
        onPress={onBack}
        style={styles.side}
        hitSlop={8}
      >
        <ArrowLeft01Icon size={24} color={theme.colors.textPrimary} />
      </TouchableOpacity>
      <Text style={styles.title}>{title}</Text>
      <View style={[styles.side, styles.action]}>{action}</View>
    </View>
  );
}

const makeStyles = ({ colors, spacing }: Theme) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: spacing.sm,
    },
    side: { minWidth: 48, height: 40, justifyContent: 'center' },
    action: { alignItems: 'flex-end' },
    title: { fontSize: 17, fontWeight: '700', color: colors.textPrimary },
  });
