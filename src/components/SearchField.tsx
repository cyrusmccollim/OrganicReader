import React from 'react';
import {
  StyleProp,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import { Cancel01Icon, Search01Icon } from 'hugeicons-react-native';
import { Theme } from '../theme';
import { useThemedStyles } from '../ThemeContext';

interface Props {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  autoFocus?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function SearchField({
  value,
  onChange,
  placeholder,
  autoFocus,
  style,
}: Props) {
  const { theme, styles } = useThemedStyles(makeStyles);
  const { colors } = theme;
  return (
    <View style={[styles.field, style]}>
      <Search01Icon size={16} color={colors.textSecondary} />
      <TextInput
        style={styles.input}
        placeholder={placeholder}
        placeholderTextColor={colors.textSecondary}
        selectionColor={colors.primary}
        value={value}
        onChangeText={onChange}
        autoFocus={autoFocus}
        autoCorrect={false}
        returnKeyType="search"
      />
      {value !== '' && (
        <TouchableOpacity onPress={() => onChange('')} hitSlop={8}>
          <Cancel01Icon size={16} color={colors.textSecondary} />
        </TouchableOpacity>
      )}
    </View>
  );
}

const makeStyles = ({ colors, spacing, borderRadius }: Theme) =>
  StyleSheet.create({
    field: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      backgroundColor: colors.surface,
      borderRadius: borderRadius.md,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: spacing.md,
      paddingVertical: 10,
    },
    input: { flex: 1, fontSize: 15, color: colors.textPrimary, padding: 0 },
  });
