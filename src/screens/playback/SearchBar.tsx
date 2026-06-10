import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ArrowDown01Icon, ArrowUp01Icon } from 'hugeicons-react-native';
import { SearchField } from '../../components/SearchField';
import { TextSearch } from '../../hooks/useTextSearch';
import { Theme } from '../../theme';
import { useThemedStyles } from '../../ThemeContext';

interface Props {
  query: string;
  search: TextSearch;
  onChangeQuery: (query: string) => void;
  onStep: (direction: 1 | -1) => void;
  onClose: () => void;
}

export function SearchBar({
  query,
  search: { matches, current },
  onChangeQuery,
  onStep,
  onClose,
}: Props) {
  const { theme, styles } = useThemedStyles(makeStyles);
  const hasMatches = matches.length > 0;
  const arrowColor = hasMatches
    ? theme.colors.textPrimary
    : theme.colors.textSecondary;

  return (
    <View style={styles.bar}>
      <SearchField
        style={styles.field}
        placeholder="Search in document…"
        value={query}
        onChange={onChangeQuery}
        autoFocus
      />
      {query.trim() !== '' && (
        <Text style={styles.count}>
          {hasMatches ? `${current + 1} / ${matches.length}` : 'No results'}
        </Text>
      )}
      <TouchableOpacity
        accessibilityLabel="Previous match"
        style={styles.arrow}
        onPress={() => onStep(-1)}
        disabled={!hasMatches}
        hitSlop={6}
      >
        <ArrowUp01Icon size={18} color={arrowColor} />
      </TouchableOpacity>
      <TouchableOpacity
        accessibilityLabel="Next match"
        style={styles.arrow}
        onPress={() => onStep(1)}
        disabled={!hasMatches}
        hitSlop={6}
      >
        <ArrowDown01Icon size={18} color={arrowColor} />
      </TouchableOpacity>
      <TouchableOpacity onPress={onClose} hitSlop={6}>
        <Text style={styles.done}>Done</Text>
      </TouchableOpacity>
    </View>
  );
}

const makeStyles = ({ colors, spacing }: Theme) =>
  StyleSheet.create({
    bar: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: spacing.md,
      paddingVertical: 8,
      backgroundColor: colors.surface,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.border,
    },
    field: { flex: 1, backgroundColor: colors.recessed },
    count: {
      fontSize: 12,
      fontWeight: '600',
      minWidth: 42,
      textAlign: 'center',
      color: colors.textSecondary,
    },
    arrow: {
      width: 32,
      height: 32,
      justifyContent: 'center',
      alignItems: 'center',
    },
    done: { fontSize: 15, fontWeight: '700', color: colors.primary },
  });
