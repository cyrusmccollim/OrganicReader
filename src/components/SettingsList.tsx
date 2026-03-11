import React from 'react';
import { StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { ArrowRight01Icon } from 'hugeicons-react-native';
import { Theme } from '../theme';
import { useThemedStyles } from '../ThemeContext';
import { Icon } from './icon';

/** A titled card that puts a separator between its rows. */
export function SettingsSection({
  title,
  inset = false,
  children,
}: {
  title: string;
  /** Recessed colours, for use inside a sheet. */
  inset?: boolean;
  children: React.ReactNode;
}) {
  const { styles } = useThemedStyles(makeStyles);
  return (
    <>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={[styles.card, inset && styles.cardInset]}>
        {React.Children.toArray(children).map((row, i) => (
          <React.Fragment key={i}>
            {i > 0 && <View style={styles.separator} />}
            {row}
          </React.Fragment>
        ))}
      </View>
    </>
  );
}

interface RowProps {
  icon?: Icon;
  label: string;
  value?: string;
  danger?: boolean;
  onPress?: () => void;
  /** Shows a chevron, for rows that lead somewhere. */
  chevron?: boolean;
  /** A control for the right-hand side. */
  children?: React.ReactNode;
}

export function SettingsRow({
  icon: RowIcon,
  label,
  value,
  danger,
  onPress,
  chevron,
  children,
}: RowProps) {
  const { theme, styles } = useThemedStyles(makeStyles);
  const { colors } = theme;
  return (
    <TouchableOpacity style={styles.row} onPress={onPress} disabled={!onPress}>
      {RowIcon && (
        <RowIcon size={18} color={danger ? colors.danger : colors.primary} />
      )}
      <Text style={[styles.label, danger && styles.labelDanger]}>{label}</Text>
      {value !== undefined && (
        <Text style={styles.value} numberOfLines={1}>
          {value}
        </Text>
      )}
      {children}
      {chevron && <ArrowRight01Icon size={16} color={colors.textSecondary} />}
    </TouchableOpacity>
  );
}

export function SwitchRow({
  icon,
  label,
  value,
  onChange,
}: {
  icon?: Icon;
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  const { theme } = useThemedStyles(makeStyles);
  return (
    <SettingsRow icon={icon} label={label}>
      <Switch
        accessibilityLabel={label}
        value={value}
        onValueChange={onChange}
        trackColor={{ true: theme.colors.primary, false: theme.colors.border }}
        thumbColor="#ffffff"
      />
    </SettingsRow>
  );
}

const makeStyles = ({ colors, spacing, borderRadius }: Theme) =>
  StyleSheet.create({
    sectionTitle: {
      color: colors.textSecondary,
      fontSize: 11,
      fontWeight: '700',
      letterSpacing: 1,
      textTransform: 'uppercase',
      marginBottom: 6,
      marginLeft: 4,
      marginTop: 4,
    },
    card: {
      backgroundColor: colors.surface,
      borderRadius: borderRadius.md,
      paddingVertical: 4,
      marginBottom: spacing.lg,
      overflow: 'hidden',
    },
    cardInset: { backgroundColor: colors.darkerBg },
    separator: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: colors.border,
      marginLeft: 14,
    },
    row: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14 },
    label: {
      flex: 1,
      fontSize: 15,
      fontWeight: '500',
      color: colors.textPrimary,
    },
    labelDanger: { color: colors.danger },
    value: { fontSize: 14, color: colors.textSecondary, maxWidth: 180 },
  });
