import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Theme } from '../theme';
import { useThemedStyles } from '../ThemeContext';

/** Heads every tab. `children` go on the right. */
export function ScreenTitle({
  title,
  children,
}: {
  title: string;
  children?: React.ReactNode;
}) {
  const { styles } = useThemedStyles(makeStyles);
  return (
    <View style={styles.row}>
      <Text style={styles.title} numberOfLines={1}>
        {title}
      </Text>
      {children}
    </View>
  );
}

const makeStyles = ({ colors, spacing }: Theme) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      minHeight: 44,
      marginTop: spacing.lg,
      marginBottom: spacing.md,
    },
    title: {
      flex: 1,
      fontSize: 24,
      fontWeight: '700',
      color: colors.textPrimary,
    },
  });
