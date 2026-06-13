import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { useReaderSettings } from '../../context/ReaderSettingsContext';
import { useTTS } from '../../context/TTSContext';
import { useTrackGesture } from '../../hooks/useTrackGesture';
import { sentenceSpan } from '../../services/tts/script';
import { Theme } from '../../theme';
import { useThemedStyles } from '../../ThemeContext';
import { formatDuration } from '../../utils/formatDate';

interface Props {
  /** Shown until something is played. */
  savedProgress: number;
  onSeek: (fraction: number) => void;
}

/**
 * Reading position in the document. Audio only reports where it is within a
 * sentence, so the bar is placed at each sentence and glides to the next.
 */
export function ScrubBar({ savedProgress, onSeek }: Props) {
  const { styles } = useThemedStyles(makeStyles);
  const { status, script, cursor, totalMs } = useTTS();
  const speed = useReaderSettings().player.playbackSpeed;
  const isPlaying = status.kind === 'playing';

  const bar = useRef(new Animated.Value(savedProgress)).current;
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const restingPosition = cursor ? null : savedProgress;
  useEffect(() => {
    if (restingPosition !== null) bar.setValue(restingPosition);
  }, [bar, restingPosition]);

  useEffect(() => {
    if (!cursor) return;
    const { start, end } = sentenceSpan(script, cursor.index);
    const spoken = cursor.durationMs
      ? cursor.positionMs / cursor.durationMs
      : 0;
    bar.setValue(start + (end - start) * spoken);
  }, [bar, cursor, script]);

  // Runs after the effect above, so it continues from wherever the bar is.
  // That also covers resuming, and changing speed, in the middle of a sentence.
  useEffect(() => {
    if (!isPlaying || !cursor?.durationMs) return;
    const { start, end } = sentenceSpan(script, cursor.index);
    const { durationMs } = cursor;
    bar.stopAnimation(value => {
      Animated.timing(bar, {
        toValue: end,
        duration: Math.max(
          0,
          (durationMs * (end - value)) / (end - start) / speed,
        ),
        easing: Easing.linear,
        useNativeDriver: false,
      }).start();
    });
    return () => bar.stopAnimation();
  }, [bar, cursor, script, isPlaying, speed]);

  useEffect(() => {
    // Fires every frame, but only re-renders when the displayed second changes.
    const id = bar.addListener(({ value }) =>
      setElapsedSeconds(Math.floor((value * totalMs) / 1000)),
    );
    return () => bar.removeListener(id);
  }, [bar, totalMs]);

  const trackProps = useTrackGesture({
    onDrag: fraction => bar.setValue(fraction),
    onRelease: onSeek,
  });
  const position = bar.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  // Durations are only known once something has been spoken.
  const hasDuration = totalMs > 0;

  return (
    <View style={styles.row}>
      <Text style={styles.time}>
        {hasDuration
          ? formatDuration(elapsedSeconds)
          : `${Math.round(savedProgress * 100)}%`}
      </Text>
      <View style={styles.touchArea} {...trackProps}>
        <View style={styles.track}>
          <Animated.View style={[styles.fill, { width: position }]} />
        </View>
        <Animated.View style={[styles.thumb, { left: position }]} />
      </View>
      {hasDuration && (
        <Text style={[styles.time, styles.total]}>
          {formatDuration(Math.floor(totalMs / 1000))}
        </Text>
      )}
    </View>
  );
}

const makeStyles = ({ colors, spacing }: Theme) =>
  StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    time: {
      fontSize: 13,
      minWidth: 36,
      fontVariant: ['tabular-nums'],
      color: colors.textSecondary,
    },
    total: { textAlign: 'right' },
    touchArea: { flex: 1, height: 24, justifyContent: 'center' },
    track: {
      height: 4,
      borderRadius: 2,
      overflow: 'hidden',
      backgroundColor: colors.border,
    },
    fill: { height: 4, borderRadius: 2, backgroundColor: colors.primary },
    thumb: {
      position: 'absolute',
      top: 5,
      width: 14,
      height: 14,
      marginLeft: -7,
      borderRadius: 7,
      backgroundColor: colors.primary,
    },
  });
