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
import { useSwipeToDismiss } from '../hooks/useSwipeToDismiss';
import { Theme } from '../theme';
import { useThemedStyles } from '../ThemeContext';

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
  const { translateY, panHandlers } = useSwipeToDismiss(onClose);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Animated.View
          style={[styles.sheet, { maxHeight, transform: [{ translateY }] }]}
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

const makeStyles = ({ colors }: Theme) =>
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
      paddingHorizontal: 24,
      paddingBottom: 40,
    },
    handleArea: { paddingTop: 14, paddingBottom: 8, alignItems: 'center' },
    handle: {
      width: 40,
      height: 4,
      borderRadius: 2,
      backgroundColor: colors.border,
    },
    title: {
      fontSize: 18,
      fontWeight: '800',
      textAlign: 'center',
      marginBottom: 20,
      color: colors.textPrimary,
    },
  });
