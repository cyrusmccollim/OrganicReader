import React from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  GoBackward10SecIcon,
  GoForward10SecIcon,
  PauseIcon,
  PlayIcon,
  VoiceIcon,
} from 'hugeicons-react-native';
import { useReaderSettings } from '../../context/ReaderSettingsContext';
import { useTTS } from '../../context/TTSContext';
import { Theme } from '../../theme';
import { useThemedStyles } from '../../ThemeContext';
import { ScrubBar } from './ScrubBar';

interface Props {
  /** Where to start when nothing has been played yet. */
  savedProgress: number;
  onSeek: (fraction: number) => void;
  onPlay: () => void;
  onOpenVoices: () => void;
  onOpenSpeed: () => void;
}

export function PlayerPanel({
  savedProgress,
  onSeek,
  onPlay,
  onOpenVoices,
  onOpenSpeed,
}: Props) {
  const { theme, styles } = useThemedStyles(makeStyles);
  const { colors } = theme;
  const { player } = useReaderSettings();
  const { status, play, pause, jumpSeconds } = useTTS();

  const isPlaying = status.kind === 'playing';
  const isBusy = status.kind === 'loading' || status.kind === 'buffering';

  const togglePlayback = () => {
    if (isPlaying) {
      pause();
    } else {
      play(savedProgress);
      onPlay();
    }
  };

  return (
    <View style={styles.panel}>
      <ScrubBar savedProgress={savedProgress} onSeek={onSeek} />
      <View style={styles.controls}>
        <TouchableOpacity
          accessibilityLabel="Voices"
          style={[styles.sideButton, styles.outlined]}
          onPress={onOpenVoices}
          activeOpacity={0.8}
        >
          <VoiceIcon size={20} color={colors.textSecondary} />
        </TouchableOpacity>
        <TouchableOpacity
          accessibilityLabel="Back 10 seconds"
          style={styles.sideButton}
          onPress={() => jumpSeconds(-10)}
          hitSlop={8}
        >
          <GoBackward10SecIcon size={36} color={colors.textPrimary} />
        </TouchableOpacity>
        <TouchableOpacity
          accessibilityLabel={isPlaying ? 'Pause' : 'Play'}
          style={styles.playButton}
          onPress={togglePlayback}
          activeOpacity={0.85}
        >
          {isBusy ? (
            <ActivityIndicator size="small" color={colors.onPrimary} />
          ) : isPlaying ? (
            <PauseIcon size={28} color={colors.onPrimary} />
          ) : (
            <PlayIcon size={28} color={colors.onPrimary} />
          )}
        </TouchableOpacity>
        <TouchableOpacity
          accessibilityLabel="Forward 10 seconds"
          style={styles.sideButton}
          onPress={() => jumpSeconds(10)}
          hitSlop={8}
        >
          <GoForward10SecIcon size={36} color={colors.textPrimary} />
        </TouchableOpacity>
        <TouchableOpacity
          accessibilityLabel="Playback speed"
          style={[styles.sideButton, styles.outlined]}
          onPress={onOpenSpeed}
          activeOpacity={0.8}
        >
          <Text style={styles.speed}>{player.playbackSpeed}x</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const makeStyles = ({ colors, spacing }: Theme) =>
  StyleSheet.create({
    panel: {
      gap: 4,
      paddingTop: 10,
      paddingBottom: 32,
      paddingHorizontal: spacing.lg,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border,
    },
    controls: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    sideButton: {
      width: 50,
      height: 50,
      borderRadius: 25,
      justifyContent: 'center',
      alignItems: 'center',
    },
    outlined: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    playButton: {
      width: 68,
      height: 68,
      borderRadius: 34,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: colors.primary,
      shadowColor: colors.primary,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.4,
      shadowRadius: 10,
      elevation: 8,
    },
    speed: { fontSize: 13, fontWeight: '700', color: colors.textPrimary },
  });
