import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import {
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TextStyle,
  View,
} from 'react-native';
import { FONT_FAMILIES, READER_PALETTES } from '../config/readerSettings';
import { useReaderSettings } from '../context/ReaderSettingsContext';
import { TextSearch } from '../hooks/useTextSearch';
import { Script } from '../services/tts/script';
import { useTheme } from '../ThemeContext';
import { SpokenText } from './SpokenText';

interface Props {
  text: string;
  /** Sentences of `text`. Ignored while it still belongs to another document. */
  script: Script;
  activeSentence: number | null;
  onSentenceTap: (index: number) => void;
  /** While set, matches are shown instead of sentences. */
  search: TextSearch | null;
  /** Scroll position to restore on opening, as a fraction of the document. */
  initialProgress: number;
}

export const TextViewer = React.memo(function TextViewer({
  text,
  script,
  activeSentence,
  onSentenceTap,
  search,
  initialProgress,
}: Props) {
  const { theme } = useTheme();
  const { appearance, player } = useReaderSettings();
  const palette = READER_PALETTES[appearance.theme];
  const { fontSize, fontStyle } = appearance;

  const scrollRef = useRef<ScrollView>(null);
  const contentRef = useRef<View>(null);
  const viewportHeight = useRef(0);
  const contentHeight = useRef(0);
  const restored = useRef(initialProgress === 0);

  const textStyle = useMemo<TextStyle>(
    () => ({
      fontSize,
      lineHeight: fontSize * 1.65,
      color: palette.colors.textPrimary,
      fontFamily: FONT_FAMILIES[fontStyle],
    }),
    [fontSize, fontStyle, palette],
  );
  const highlightStyle = useMemo<TextStyle>(
    () => ({
      backgroundColor: palette.highlight ?? `${theme.colors.primary}55`,
      borderRadius: 3,
    }),
    [palette, theme],
  );

  const restorePosition = () => {
    if (restored.current || viewportHeight.current === 0) return;
    restored.current = true;
    const range = contentHeight.current - viewportHeight.current;
    scrollRef.current?.scrollTo({
      y: Math.max(0, initialProgress * range),
      animated: false,
    });
  };

  const scrollToLine = useCallback(
    (line: View) => {
      if (!player.autoScroll || !contentRef.current) return;
      line.measureLayout(contentRef.current, (_x, y) =>
        scrollRef.current?.scrollTo({
          y: Math.max(0, y - viewportHeight.current * 0.4),
          animated: true,
        }),
      );
    },
    [player.autoScroll],
  );

  // Matches live inside one big Text, so their position can only be estimated.
  const matchStart = search?.matches[search.current]?.start;
  useEffect(() => {
    if (matchStart === undefined) return;
    const y =
      (matchStart / text.length) * contentHeight.current -
      viewportHeight.current / 2;
    scrollRef.current?.scrollTo({ y: Math.max(0, y), animated: true });
  }, [matchStart, text]);

  const isSpoken = script.text === text && script.sentences.length > 0;

  return (
    <ScrollView
      ref={scrollRef}
      style={{ backgroundColor: palette.colors.background }}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      onLayout={e => {
        viewportHeight.current = e.nativeEvent.layout.height;
      }}
      onContentSizeChange={(_width, height) => {
        contentHeight.current = height;
        restorePosition();
      }}
    >
      <View ref={contentRef} collapsable={false}>
        {search ? (
          <SearchedText text={text} search={search} style={textStyle} />
        ) : isSpoken ? (
          <SpokenText
            script={script}
            activeSentence={activeSentence}
            style={textStyle}
            highlightStyle={highlightStyle}
            onSentenceTap={onSentenceTap}
            onActiveLine={scrollToLine}
          />
        ) : (
          <Text style={textStyle}>{text}</Text>
        )}
      </View>
    </ScrollView>
  );
});

function SearchedText({
  text,
  search: { matches, current },
  style,
}: {
  text: string;
  search: TextSearch;
  style: StyleProp<TextStyle>;
}) {
  return (
    <Text style={style}>
      {matches.map(({ start, end }, i) => (
        <React.Fragment key={start}>
          {text.slice(matches[i - 1]?.end ?? 0, start)}
          <Text style={i === current ? styles.currentMatch : styles.match}>
            {text.slice(start, end)}
          </Text>
        </React.Fragment>
      ))}
      {text.slice(matches[matches.length - 1]?.end ?? 0)}
    </Text>
  );
}

const styles = StyleSheet.create({
  content: { padding: 24, paddingBottom: 48 },
  match: { backgroundColor: 'rgba(255,235,59,0.45)', borderRadius: 2 },
  currentMatch: {
    backgroundColor: 'rgba(255,153,0,0.75)',
    color: '#000',
    borderRadius: 2,
  },
});
