import React, { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { Tick01Icon } from 'hugeicons-react-native';
import { BottomSheet, SHEET_PADDING } from '../../components/BottomSheet';
import { ChipRow } from '../../components/ChipRow';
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
const LANGUAGE_FILTERS = [ALL_LANGUAGES, ...LANGUAGES];

/** On shorter screens, like a phone on its side, fixed filters leave the list no room. */
const MIN_HEIGHT_FOR_FIXED_FILTERS = 480;

/** "Ryan (US)" → ["Ryan", "US"] */
function splitLabel(voiceLabel: string): [name: string, region?: string] {
  const [, name, region] = voiceLabel.match(/^(.*?)\s*(?:\((.+)\))?$/)!;
  return [name, region];
}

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
    <BottomSheet visible={visible} onClose={onClose} title="Voices" fill>
      <VoicePicker onDone={onClose} />
    </BottomSheet>
  );
}

function VoicePicker({ onDone }: { onDone: () => void }) {
  const { styles } = useThemedStyles(makeStyles);
  const { voice: activeVoice, downloadedVoices, setVoice } = useTTS();
  const [search, setSearch] = useState('');
  const [language, setLanguage] = useState(
    activeVoice?.language ?? ALL_LANGUAGES,
  );
  const voices = filterVoices(language, search);

  const { height } = useWindowDimensions();
  const fixedFilters = height >= MIN_HEIGHT_FOR_FIXED_FILTERS;
  const filters = (
    <>
      <SearchField
        style={styles.search}
        placeholder="Name, language or region"
        value={search}
        onChange={setSearch}
      />

      <ChipRow
        options={LANGUAGE_FILTERS}
        selected={language}
        onSelect={setLanguage}
        inset={SHEET_PADDING}
      />
    </>
  );

  return (
    <>
      {fixedFilters && filters}
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {!fixedFilters && filters}
        {voices.length === 0 ? (
          <Text style={styles.empty}>No matching voices.</Text>
        ) : (
          <View style={styles.card}>
            {voices.map((voice, i) => (
              <VoiceRow
                key={modelKey(voice)}
                voice={voice}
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
  isFirst: boolean;
  isActive: boolean;
  isDownloaded: boolean;
  onPress: () => void;
}

function VoiceRow({
  voice,
  isFirst,
  isActive,
  isDownloaded,
  onPress,
}: VoiceRowProps) {
  const { theme, styles } = useThemedStyles(makeStyles);
  const { colors } = theme;

  const [name, region] = splitLabel(voice.voiceLabel);
  const details = [voice.language, region, isDownloaded && 'Downloaded'];

  return (
    <TouchableOpacity
      style={[styles.voice, !isFirst && styles.voiceSeparated]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <VoiceAvatar
        voiceLabel={voice.voiceLabel}
        borderColor={isActive ? colors.primary : colors.border}
      />
      <View style={styles.voiceInfo}>
        <Text style={styles.voiceName}>{name}</Text>
        <Text style={styles.voiceDetails}>
          {details.filter(Boolean).join(' · ')}
        </Text>
      </View>
      {isActive && <Tick01Icon size={22} color={colors.primary} />}
    </TouchableOpacity>
  );
}

const makeStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    search: { backgroundColor: colors.recessed },
    empty: { fontSize: 15, color: colors.textSecondary },
    card: {
      borderRadius: 16,
      overflow: 'hidden',
      marginBottom: 24,
      backgroundColor: colors.recessed,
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
    voiceInfo: { flex: 1 },
    voiceName: { fontSize: 15, fontWeight: '600', color: colors.textPrimary },
    voiceDetails: { fontSize: 13, color: colors.textSecondary },
  });
