import React, { useRef } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { Theme } from '../theme';
import { useThemedStyles } from '../ThemeContext';

interface Props<T extends string> {
  options: readonly T[];
  selected: T;
  onSelect: (option: T) => void;
  /** The parent's horizontal padding, which the chips scroll through. */
  inset: number;
}

/** Pick one of several, scrolling sideways when they don't fit. */
export function ChipRow<T extends string>({
  options,
  selected,
  onSelect,
  inset,
}: Props<T>) {
  const { styles } = useThemedStyles(makeStyles);
  const scrollRef = useRef<ScrollView>(null);
  const initial = useRef(selected).current;

  return (
    <ScrollView
      ref={scrollRef}
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      style={[styles.scroll, { marginHorizontal: -inset }]}
      contentContainerStyle={[styles.content, { paddingHorizontal: inset }]}
    >
      {options.map(option => {
        const isSelected = option === selected;
        return (
          <TouchableOpacity
            key={option}
            accessibilityState={{ selected: isSelected }}
            style={[styles.chip, isSelected && styles.chipSelected]}
            onPress={() => onSelect(option)}
            // Opens with the current choice in view.
            onLayout={
              option === initial
                ? ({ nativeEvent: { layout } }) =>
                    scrollRef.current?.scrollTo({
                      x: Math.max(0, layout.x - inset),
                      animated: false,
                    })
                : undefined
            }
          >
            <Text style={[styles.label, isSelected && styles.labelSelected]}>
              {option}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

const makeStyles = ({ colors, spacing }: Theme) =>
  StyleSheet.create({
    scroll: { flexGrow: 0, flexShrink: 0, marginVertical: spacing.md },
    content: { gap: spacing.sm },
    chip: {
      paddingVertical: 7,
      paddingHorizontal: 14,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: colors.border,
    },
    chipSelected: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    label: { fontSize: 13, fontWeight: '600', color: colors.textSecondary },
    labelSelected: { color: colors.onPrimary },
  });
