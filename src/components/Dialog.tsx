import React from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Theme } from '../theme';
import { useThemedStyles } from '../ThemeContext';
import { PopupSurface } from './PopupSurface';

interface Props {
  visible: boolean;
  title: string;
  message?: string;
  confirmLabel: string;
  destructive?: boolean;
  onConfirm: () => void;
  onClose: () => void;
  children?: React.ReactNode;
}

export function Dialog({
  visible,
  title,
  message,
  confirmLabel,
  destructive = false,
  onConfirm,
  onClose,
  children,
}: Props) {
  const { styles } = useThemedStyles(makeStyles);

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <PopupSurface style={styles.box}>
          <ScrollView alwaysBounceVertical={false}>
            <Text style={styles.title}>{title}</Text>
            {message !== undefined && (
              <Text style={styles.message}>{message}</Text>
            )}
            {children}
          </ScrollView>
          <View style={styles.actions}>
            <TouchableOpacity
              style={[styles.button, styles.cancel]}
              onPress={onClose}
            >
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.button,
                destructive ? styles.danger : styles.confirm,
              ]}
              onPress={onConfirm}
            >
              <Text
                style={destructive ? styles.dangerText : styles.confirmText}
              >
                {confirmLabel}
              </Text>
            </TouchableOpacity>
          </View>
        </PopupSurface>
      </Pressable>
    </Modal>
  );
}

const makeStyles = ({ colors, spacing, borderRadius }: Theme) =>
  StyleSheet.create({
    backdrop: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.6)',
      justifyContent: 'center',
      alignItems: 'center',
      padding: spacing.xl,
    },
    box: {
      backgroundColor: colors.surface,
      borderRadius: borderRadius.lg,
      padding: spacing.xl,
      width: '100%',
      maxWidth: 340,
    },
    title: {
      fontSize: 17,
      fontWeight: '700',
      color: colors.textPrimary,
      marginBottom: spacing.sm,
    },
    message: {
      fontSize: 15,
      lineHeight: 20,
      color: colors.textSecondary,
      marginBottom: spacing.xl,
    },
    actions: { flexDirection: 'row', gap: spacing.sm },
    button: {
      flex: 1,
      paddingVertical: 13,
      borderRadius: borderRadius.sm,
      alignItems: 'center',
    },
    cancel: { borderWidth: 1, borderColor: colors.border },
    cancelText: {
      fontSize: 15,
      fontWeight: '600',
      color: colors.textPrimary,
    },
    confirm: { backgroundColor: colors.primary },
    confirmText: { fontSize: 15, fontWeight: '700', color: colors.onPrimary },
    danger: { backgroundColor: colors.danger },
    dangerText: { fontSize: 15, fontWeight: '700', color: colors.onPrimary },
  });
