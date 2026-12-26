import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSwipeToDismiss } from '../hooks/useSwipeToDismiss';
import { Theme } from '../theme';
import { useThemedStyles } from '../ThemeContext';
import { PopupSurface } from './PopupSurface';

export const SHEET_PADDING = 24;

interface Props {
  visible: boolean;
  onClose: () => void;
  title?: string;
  /**
   * Open at the full height allowed and leave the scrolling to the children, for
   * content that gets filtered. Otherwise the sheet fits its content, and scrolls
   * it when there is too much.
   */
  fill?: boolean;
  /** Mounted only while the sheet is open, so its state starts fresh every time. */
  children: React.ReactNode;
}

export function BottomSheet({ visible, onClose, ...sheet }: Props) {
  const { styles } = useThemedStyles(makeStyles);
  return (
    <Modal
      visible={visible}
      transparent
      // Dims the whole screen, system bars included.
      statusBarTranslucent
      navigationBarTranslucent
      // The backdrop fades in, while the sheet slides up by itself.
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Sheet onClose={onClose} {...sheet} />
      </Pressable>
    </Modal>
  );
}

function Sheet({
  onClose,
  title,
  fill = false,
  children,
}: Omit<Props, 'visible'>) {
  const { styles } = useThemedStyles(makeStyles);
  const { top, bottom } = useSafeAreaInsets();
  const { translateY, panHandlers } = useSwipeToDismiss(onClose);
  const [viewHeight, setViewHeight] = useState(0);
  const [contentHeight, setContentHeight] = useState(0);
  // Heights are rounded to pixels, so allow for a small difference.
  const overflows = contentHeight > viewHeight + 1;
  // Where the content scrolls, dragging it shouldn't drag the sheet.
  const swipeAnywhere = !fill && !overflows;

  return (
    <KeyboardAvoidingView
      behavior="padding"
      style={[styles.container, { paddingTop: top }]}
    >
      <PopupSurface
        fill={fill}
        style={[
          styles.sheet,
          { paddingBottom: bottom + 16, transform: [{ translateY }] },
        ]}
        {...(swipeAnywhere && panHandlers)}
      >
        <View style={styles.handleArea} {...(!swipeAnywhere && panHandlers)}>
          <View style={styles.handle} />
        </View>
        {title !== undefined && <Text style={styles.title}>{title}</Text>}
        {fill ? (
          children
        ) : (
          <ScrollView
            scrollEnabled={overflows}
            onLayout={e => setViewHeight(e.nativeEvent.layout.height)}
            onContentSizeChange={(_, height) => setContentHeight(height)}
          >
            {children}
          </ScrollView>
        )}
      </PopupSurface>
    </KeyboardAvoidingView>
  );
}

const makeStyles = ({ colors, spacing }: Theme) =>
  StyleSheet.create({
    backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' },
    container: { flex: 1 },
    sheet: {
      // Sits at the bottom, but the keyboard can't push it off the top.
      marginTop: 'auto',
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
