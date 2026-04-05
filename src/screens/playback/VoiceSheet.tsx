import React, { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Tick01Icon, VoiceIcon } from 'hugeicons-react-native';
import { BottomSheet } from '../../components/BottomSheet';
import { SearchField } from '../../components/SearchField';
import {
  ALL_MODELS,
  LANGUAGES,
  TTSModelEntry,
  modelKey,
} from '../../config/ttsModels';
import { useTTS } from '../../context/TTSContext';
import { Theme } from '../../theme';
import { useThemedStyles } from '../../ThemeContext';
import { VoiceAvatar } from './VoiceAvatar';

const ALL_LANGUAGES = 'All';

function filterVoices(language: string, search: string): TTSModelEntry[] {
  const query = search.trim().toLowerCase();
  return ALL_MODELS.filter(
    voice =>
      (language === ALL_LANGUAGES || voice.language === language) &&
      [voice.voiceLabel, voice.language, voice.langCode].some(field =>
        field.toLowerCase().includes(query),
      ),
  );
}

interface Props {
  visible: boolean;
  onClose: () => void;
}

export function VoiceSheet({ visible, onClose }: Props) {
  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Voices"
      maxHeight="92%"
      swipeArea="handle"
    >
      <VoicePicker onDone={onClose} />
    </BottomSheet>
  );
}

function VoicePicker({ onDone }: { onDone: () => void }) {
  const { theme, styles } = useThemedStyles(makeStyles);
  const { activeModelEntry: activeVoice, downloadedModels: downloadedVoices, setVoice } = useTTS();
  const [search, setSearch] = useState('');
  const [language, setLanguage] = useState(
    activeVoice?.language ?? ALL_LANGUAGES,
  );
  const voices = filterVoices(language, search);

  return (
    <>
      <SearchField
        style={styles.search}
        placeholder="Search by name, language, or region…"
        value={search}
        onChange={setSearch}
      />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.tabs}
        contentContainerStyle={styles.tabsContent}
      >
        {[ALL_LANGUAGES, ...LANGUAGES].map(option => {
          const isSelected = option === language;
          return (
            <TouchableOpacity
              key={option}
              style={[styles.tab, isSelected && styles.tabSelected]}
              onPress={() => setLanguage(option)}
              activeOpacity={0.7}
            >
              <Text
                style={[styles.tabText, isSelected && styles.tabTextSelected]}
              >
                {option}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <ScrollView showsVerticalScrollIndicator={false}>
        {voices.length === 0 ? (
          <View style={styles.empty}>
            <VoiceIcon size={36} color={theme.colors.textSecondary} />
            <Text style={styles.emptyText}>No voices found</Text>
          </View>
        ) : (
          <View style={styles.card}>
            {voices.map((voice, i) => (
              <VoiceRow
                key={modelKey(voice)}
                voice={voice}
                showLanguage={language === ALL_LANGUAGES}
                isFirst={i === 0}
                isActive={voice === activeVoice}
                isDownloaded={downloadedVoices.includes(voice)}
                onPress={() => {
                  setVoice(voice);
                  onDone();
                }}
              />
            ))}
          </View>
        )}
      </ScrollView>
    </>
  );
}

interface VoiceRowProps {
  voice: TTSModelEntry;
  showLanguage: boolean;
  isFirst: boolean;
  isActive: boolean;
  isDownloaded: boolean;
  onPress: () => void;
}

function VoiceRow({
  voice,
  showLanguage,
  isFirst,
  isActive,
  isDownloaded,
  onPress,
}: VoiceRowProps) {
  const { theme, styles } = useThemedStyles(makeStyles);
  const { colors } = theme;

  let borderColor = colors.border;
  if (isActive) borderColor = colors.primary;
  else if (isDownloaded) borderColor = `${colors.primary}60`;

  return (
    <TouchableOpacity
      style={[
        styles.voice,
        !isFirst && styles.voiceSeparated,
        isActive && styles.voiceActive,
      ]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <VoiceAvatar voiceLabel={voice.voiceLabel} borderColor={borderColor} />
      <View style={styles.voiceInfo}>
        <Text style={[styles.voiceName, isActive && styles.accent]}>
          {voice.voiceLabel.replace(/\s*\([^)]+\)/g, '')}
        </Text>
        <Text style={styles.voiceDetails}>
          {showLanguage && `${voice.language} · `}
          {voice.langCode.toUpperCase()}
          {isActive ? (
            <Text style={styles.accent}> · Playing</Text>
          ) : (
            isDownloaded && <Text style={styles.accent}> · Downloaded</Text>
          )}
        </Text>
      </View>
      {isActive ? (
        <Tick01Icon size={18} color={colors.primary} />
      ) : (
        isDownloaded && <View style={styles.downloadedDot} />
      )}
    </TouchableOpacity>
  );
}

const makeStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    search: { backgroundColor: colors.darkerBg, marginBottom: 8 },
    tabs: { flexGrow: 0, flexShrink: 0, minHeight: 42, marginBottom: 12 },
    tabsContent: { gap: 8, padding: 4, alignItems: 'center' },
    tab: {
      paddingHorizontal: 14,
      paddingVertical: 7,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.darkerBg,
    },
    tabSelected: {
      borderColor: colors.primary,
      backgroundColor: `${colors.primary}22`,
    },
    tabText: { fontSize: 13, fontWeight: '600', color: colors.textSecondary },
    tabTextSelected: { fontWeight: '700', color: colors.primary },
    empty: { alignItems: 'center', paddingVertical: 40, gap: 10 },
    emptyText: { fontSize: 14, fontWeight: '600', color: colors.textSecondary },
    card: {
      borderRadius: 16,
      overflow: 'hidden',
      marginBottom: 24,
      backgroundColor: colors.darkerBg,
    },
    voice: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      padding: 14,
    },
    voiceSeparated: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border,
    },
    voiceActive: { backgroundColor: `${colors.primary}18` },
    voiceInfo: { flex: 1 },
    voiceName: { fontSize: 15, fontWeight: '700', color: colors.textPrimary },
    voiceDetails: { fontSize: 12, color: colors.textSecondary },
    accent: { color: colors.primary },
    downloadedDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: `${colors.primary}80`,
    },
  });
