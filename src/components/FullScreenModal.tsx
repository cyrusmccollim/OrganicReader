import React, { useEffect, useState } from 'react';
import {
  Alert,
  BackHandler,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Cancel01Icon } from 'hugeicons-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLatest } from '../hooks/useLatest';
import { Theme } from '../theme';
import { useThemedStyles } from '../ThemeContext';

interface Props {
  title: string;
  canConfirm: boolean;
  /** The modal closes when this resolves, and stays open if it fails. */
  onConfirm: () => Promise<void>;
  onClose: () => void;
  children: React.ReactNode;
}

/** Covers its parent while mounted. Render it conditionally to open and close it. */
export function FullScreenModal({
  title,
  canConfirm,
  onConfirm,
  onClose,
  children,
}: Props) {
  const { theme, styles } = useThemedStyles(makeStyles);
  const { colors } = theme;
  const [confirming, setConfirming] = useState(false);
  const confirmEnabled = canConfirm && !confirming;

  const latestOnClose = useLatest(onClose);
  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        latestOnClose.current();
        return true;
      },
    );
    return () => subscription.remove();
  }, [latestOnClose]);

  const confirm = async () => {
    setConfirming(true);
    try {
      await onConfirm();
      onClose();
    } catch (e) {
      setConfirming(false);
      Alert.alert('Could Not Save', e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <View style={styles.overlay}>
      <SafeAreaView style={styles.fill}>
        <KeyboardAvoidingView
          style={styles.fill}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.header}>
            <TouchableOpacity
              accessibilityLabel="Cancel"
              style={styles.headerButton}
              onPress={onClose}
            >
              <Cancel01Icon size={24} color={colors.textSecondary} />
            </TouchableOpacity>
            <Text style={styles.title}>{title}</Text>
            <TouchableOpacity
              style={styles.headerButton}
              onPress={confirm}
              disabled={!confirmEnabled}
            >
              <Text style={[styles.save, !confirmEnabled && styles.disabled]}>
                Save
              </Text>
            </TouchableOpacity>
          </View>
          {children}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const makeStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    overlay: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: colors.background,
      zIndex: 100,
    },
    fill: { flex: 1 },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingVertical: 12,
      backgroundColor: colors.surface,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.border,
    },
    headerButton: {
      width: 44,
      height: 44,
      justifyContent: 'center',
      alignItems: 'center',
    },
    save: { fontSize: 15, fontWeight: '700', color: colors.primary },
    disabled: { color: colors.textSecondary },
    title: { fontSize: 17, fontWeight: '700', color: colors.textPrimary },
  });
