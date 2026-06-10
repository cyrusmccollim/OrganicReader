import React from 'react';
import {
  Animated,
  DimensionValue,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSwipeToDismiss } from '../hooks/useSwipeToDismiss';
import { Theme } from '../theme';
import { useThemedStyles } from '../ThemeContext';

export const SHEET_PADDING = 24;

interface Props {
  visible: boolean;
  onClose: () => void;
  title?: string;
  maxHeight?: DimensionValue;
  /** Use 'handle' when the content scrolls, so that scrolling doesn't drag the sheet. */
  swipeArea?: 'sheet' | 'handle';
  /** Mounted only while the sheet is open, so its state starts fresh every time. */
  children: React.ReactNode;
}

export function BottomSheet({
  visible,
  onClose,
  title,
  maxHeight,
  swipeArea = 'sheet',
  children,
}: Props) {
  const { styles } = useThemedStyles(makeStyles);
  const { bottom } = useSafeAreaInsets();
  const { translateY, panHandlers } = useSwipeToDismiss(onClose);

  return (
    <Modal
      visible={visible}
      transparent
      // Dims the whole screen, system bars included.
      statusBarTranslucent
      navigationBarTranslucent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Animated.View
          style={[
            styles.sheet,
            {
              maxHeight,
              paddingBottom: bottom + 16,
              transform: [{ translateY }],
            },
          ]}
          {...(swipeArea === 'sheet' && panHandlers)}
          // Claim taps so they don't reach the backdrop and close the sheet.
          onStartShouldSetResponder={() => true}
        >
          <View
            style={styles.handleArea}
            {...(swipeArea === 'handle' && panHandlers)}
          >
            <View style={styles.handle} />
          </View>
          {title !== undefined && <Text style={styles.title}>{title}</Text>}
          {children}
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

const makeStyles = ({ colors, spacing }: Theme) =>
  StyleSheet.create({
    backdrop: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.6)',
      justifyContent: 'flex-end',
    },
    sheet: {
      backgroundColor: colors.surface,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      paddingHorizontal: SHEET_PADDING,
    },
    handleArea: { paddingTop: 14, paddingBottom: 8, alignItems: 'center' },
    handle: {
      width: 40,
      height: 4,
      borderRadius: 2,
      backgroundColor: colors.textSecondary,
      opacity: 0.5,
    },
    title: {
      fontSize: 20,
      fontWeight: '700',
      marginTop: spacing.sm,
      marginBottom: spacing.md,
      color: colors.textPrimary,
    },
  });
