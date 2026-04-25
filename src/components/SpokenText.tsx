import React, { useEffect, useMemo, useRef } from 'react';
import { StyleSheet, Text, TextStyle, View } from 'react-native';
import { Script } from '../services/tts/script';
import { Sentence } from '../services/tts/TextSegmenter';

/** One line of the document: sentences, and the unspoken text around them. */
type Line = (Sentence | string)[];

export function splitIntoLines({ text, sentences }: Script): Line[] {
  const lines: Line[] = [[]];
  const addUnspoken = (unspoken: string) =>
    unspoken.split('\n').forEach((part, i) => {
      if (i > 0) lines.push([]);
      if (part) lines[lines.length - 1].push(part);
    });

  let cursor = 0;
  for (const sentence of sentences) {
    addUnspoken(text.slice(cursor, sentence.charStart));
    lines[lines.length - 1].push(sentence);
    cursor = sentence.charEnd;
  }
  addUnspoken(text.slice(cursor));
  return lines;
}

interface SharedProps {
  style: TextStyle;
  highlightStyle: TextStyle;
  onSentenceTap: (index: number) => void;
  /** Called with a line's view when it starts being spoken. */
  onActiveLine: (line: View) => void;
}

interface Props extends SharedProps {
  script: Script;
  activeSentence: number | null;
}

export function SpokenText({ script, activeSentence, ...shared }: Props) {
  const lines = useMemo(() => splitIntoLines(script), [script]);
  return lines.map((line, i) => {
    const isActive = line.some(
      part => typeof part !== 'string' && part.index === activeSentence,
    );
    return (
      <SpokenLine
        key={i}
        line={line}
        activeSentence={isActive ? activeSentence : null}
        dimmed={activeSentence !== null}
        {...shared}
      />
    );
  });
}

interface LineProps extends SharedProps {
  line: Line;
  /** Null unless the sentence is in this line, so other lines don't re-render. */
  activeSentence: number | null;
  dimmed: boolean;
}

const SpokenLine = React.memo(function SpokenLine({
  line,
  activeSentence,
  dimmed,
  style,
  highlightStyle,
  onSentenceTap,
  onActiveLine,
}: LineProps) {
  const ref = useRef<View>(null);

  useEffect(() => {
    if (activeSentence !== null && ref.current) onActiveLine(ref.current);
  }, [activeSentence, onActiveLine]);

  if (line.length === 0) {
    return <View style={{ height: (style.fontSize ?? 0) * 0.8 }} />;
  }

  return (
    <View ref={ref} collapsable={false}>
      <Text style={style}>
        {line.map((part, i) =>
          typeof part === 'string' ? (
            part
          ) : (
            <Text
              key={i}
              suppressHighlighting
              onPress={() => onSentenceTap(part.index)}
              style={
                part.index === activeSentence
                  ? highlightStyle
                  : dimmed && styles.dimmed
              }
            >
              {part.text.replace(/\n/g, ' ')}
            </Text>
          ),
        )}
      </Text>
    </View>
  );
});

const styles = StyleSheet.create({ dimmed: { opacity: 0.65 } });
