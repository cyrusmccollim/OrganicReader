import React from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Theme } from '../theme';
import { useThemedStyles } from '../ThemeContext';
import { Icon } from './icon';

interface Props {
  visible: boolean;
  title: string;
  message?: string;
  confirmLabel: string;
  /** Marks the action as destructive and shows this icon above the title. */
  dangerIcon?: Icon;
  onConfirm: () => void;
  onClose: () => void;
  children?: React.ReactNode;
}

export function Dialog({
  visible,
  title,
  message,
  confirmLabel,
  dangerIcon: DangerIcon,
  onConfirm,
  onClose,
  children,
}: Props) {
  const { theme, styles } = useThemedStyles(makeStyles);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        {/* Claim taps so they don't reach the backdrop and close the dialog. */}
        <View style={styles.box} onStartShouldSetResponder={() => true}>
          {DangerIcon && (
            <View style={styles.icon}>
              <DangerIcon size={28} color={theme.colors.danger} />
            </View>
          )}
          <Text style={styles.title}>{title}</Text>
          {message !== undefined && (
            <Text style={styles.message}>{message}</Text>
          )}
          {children}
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
                DangerIcon ? styles.danger : styles.confirm,
              ]}
              onPress={onConfirm}
            >
              <Text style={DangerIcon ? styles.dangerText : styles.confirmText}>
                {confirmLabel}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Pressable>
    </Modal>
  );
}

const makeStyles = ({ colors, spacing }: Theme) =>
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
      borderRadius: 20,
      padding: spacing.xl,
      width: '100%',
      maxWidth: 340,
    },
    icon: {
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: `${colors.danger}18`,
      justifyContent: 'center',
      alignItems: 'center',
      alignSelf: 'center',
      marginBottom: spacing.lg,
    },
    title: {
      fontSize: 18,
      fontWeight: '700',
      color: colors.textPrimary,
      textAlign: 'center',
      marginBottom: spacing.sm,
    },
    message: {
      fontSize: 14,
      lineHeight: 20,
      color: colors.textSecondary,
      textAlign: 'center',
      marginBottom: spacing.xl,
    },
    actions: { flexDirection: 'row', gap: spacing.sm },
    button: {
      flex: 1,
      paddingVertical: 13,
      borderRadius: 10,
      alignItems: 'center',
    },
    cancel: { backgroundColor: colors.darkerBg },
    cancelText: {
      fontSize: 15,
      fontWeight: '600',
      color: colors.textSecondary,
    },
    confirm: { backgroundColor: colors.primary },
    confirmText: { fontSize: 15, fontWeight: '700', color: colors.darkBg },
    danger: { backgroundColor: colors.danger },
    dangerText: { fontSize: 15, fontWeight: '700', color: '#ffffff' },
  });
