import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { BottomSheet } from '../../components/BottomSheet';
import { PLAYBACK_SPEED } from '../../config/readerSettings';
import { useReaderSettings } from '../../context/ReaderSettingsContext';
import { useTrackGesture } from '../../hooks/useTrackGesture';
import { Theme } from '../../theme';
import { useThemedStyles } from '../../ThemeContext';
import { clamp } from '../../utils/clamp';

const { min, max } = PLAYBACK_SPEED;
const BUTTON_STEP = 0.05;
const DRAG_STEP = 0.1;

export function snapSpeed(speed: number, step: number): number {
  const snapped = min + Math.round((speed - min) / step) * step;
  return clamp(Math.round(snapped * 100) / 100, min, max);
}

interface Props {
  visible: boolean;
  onClose: () => void;
}

export function SpeedSheet({ visible, onClose }: Props) {
  return (
    <BottomSheet visible={visible} onClose={onClose} title="Playback Speed">
      <SpeedSlider />
    </BottomSheet>
  );
}

function SpeedSlider() {
  const { styles } = useThemedStyles(makeStyles);
  const { player, updatePlayer } = useReaderSettings();
  const speed = player.playbackSpeed;

  const setSpeed = (next: number, step: number) =>
    updatePlayer({ playbackSpeed: snapSpeed(next, step) });

  const trackProps = useTrackGesture({
    onDrag: fraction => setSpeed(min + fraction * (max - min), DRAG_STEP),
  });
  const position = `${((speed - min) / (max - min)) * 100}%` as const;

  const renderButton = (label: string, delta: number, limit: number) => (
    <TouchableOpacity
      style={styles.button}
      onPress={() => setSpeed(speed + delta, BUTTON_STEP)}
      disabled={speed === limit}
      hitSlop={8}
    >
      <Text
        style={[styles.buttonLabel, speed === limit && styles.buttonDisabled]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );

  return (
    <>
      <Text style={styles.value}>{speed}x</Text>
      <View style={styles.row}>
        {renderButton('−', -BUTTON_STEP, min)}
        <View style={styles.touchArea} {...trackProps}>
          <View style={styles.track}>
            <View style={[styles.fill, { width: position }]} />
          </View>
          <View style={[styles.thumb, { left: position }]} />
        </View>
        {renderButton('+', BUTTON_STEP, max)}
      </View>
      <View style={styles.range}>
        <Text style={styles.rangeLabel}>{min}x</Text>
        <Text style={styles.rangeLabel}>{max}x</Text>
      </View>
    </>
  );
}

const makeStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    value: {
      fontSize: 48,
      fontWeight: '700',
      letterSpacing: -1,
      textAlign: 'center',
      marginBottom: 8,
      color: colors.textPrimary,
    },
    row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    button: {
      width: 44,
      height: 44,
      borderRadius: 22,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.recessed,
      justifyContent: 'center',
      alignItems: 'center',
    },
    buttonLabel: {
      fontSize: 24,
      lineHeight: 26,
      fontWeight: '700',
      color: colors.textPrimary,
    },
    buttonDisabled: { color: colors.textSecondary },
    touchArea: { flex: 1, height: 48, justifyContent: 'center' },
    track: {
      height: 6,
      borderRadius: 3,
      overflow: 'hidden',
      backgroundColor: colors.recessed,
    },
    fill: { height: 6, borderRadius: 3, backgroundColor: colors.primary },
    thumb: {
      position: 'absolute',
      top: 11,
      width: 26,
      height: 26,
      marginLeft: -13,
      borderRadius: 13,
      backgroundColor: colors.primary,
      shadowColor: colors.primary,
      shadowOpacity: 0.45,
      shadowRadius: 6,
      elevation: 4,
    },
    range: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: 8,
      marginBottom: 16,
      paddingHorizontal: 56,
    },
    rangeLabel: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.textSecondary,
    },
  });
