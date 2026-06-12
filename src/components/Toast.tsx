import React, { useRef, useState } from 'react';
import { Animated, StyleSheet, Text } from 'react-native';
import { Theme } from '../theme';
import { useThemedStyles } from '../ThemeContext';

const FADE_MS = 200;
const VISIBLE_MS = 2000;

/** Render `toast` at the end of a screen and call `showToast` to flash a message. */
export function useToast() {
  const { styles } = useThemedStyles(makeStyles);
  const [message, setMessage] = useState<string | null>(null);
  const opacity = useRef(new Animated.Value(0)).current;

  const fadeTo = (toValue: number) =>
    Animated.timing(opacity, {
      toValue,
      duration: FADE_MS,
      useNativeDriver: true,
    });

  const showToast = (next: string) => {
    setMessage(next);
    // Starting again interrupts the previous run, which then reports finished: false.
    Animated.sequence([fadeTo(1), Animated.delay(VISIBLE_MS), fadeTo(0)]).start(
      ({ finished }) => {
        if (finished) setMessage(null);
      },
    );
  };

  const toast = message !== null && (
    <Animated.View style={[styles.toast, { opacity }]} pointerEvents="none">
      <Text style={styles.text}>{message}</Text>
    </Animated.View>
  );

  return { toast, showToast };
}

const makeStyles = ({ colors, borderRadius }: Theme) =>
  StyleSheet.create({
    toast: {
      position: 'absolute',
      bottom: 100,
      alignSelf: 'center',
      width: 300,
      paddingVertical: 12,
      paddingHorizontal: 16,
      borderRadius: borderRadius.md,
      backgroundColor: colors.surface,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.15,
      shadowRadius: 8,
      elevation: 5,
    },
    text: {
      fontSize: 15,
      fontWeight: '500',
      textAlign: 'center',
      color: colors.textPrimary,
    },
  });
