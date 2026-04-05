import React from 'react';
import { Image, StyleSheet, View } from 'react-native';

// 2400×808 sheet of silhouettes: 6 columns by 2 rows.
const SPRITE = require('../../assets/set-grey-silhouette-avatars.png');
const COLUMNS = 6;
const ROWS = 2;
const SIZE = 48;
const CELL_HEIGHT = SIZE * (404 / 400);

const MALE_CELLS = [0, 2, 4, 7, 9, 11];
const FEMALE_CELLS = [1, 3, 5, 6, 8, 10];

const FEMALE_NAMES = new Set(
  (
    'amanda elise priya olivia luna mei sophie clara alba jenny cori lada ' +
    'olena mirka lili anna berta femke lotte gosia irina natia linh sita ' +
    'paola eva kerstin'
  ).split(' '),
);

/** Picks a silhouette that is always the same for a given voice. */
export function avatarCell(voiceLabel: string): number {
  const firstName = voiceLabel.split(/[\s(]/)[0].toLowerCase();
  const cells = FEMALE_NAMES.has(firstName) ? FEMALE_CELLS : MALE_CELLS;
  let hash = 0;
  for (let i = 0; i < voiceLabel.length; i++) {
    // eslint-disable-next-line no-bitwise
    hash = (Math.imul(31, hash) + voiceLabel.charCodeAt(i)) | 0;
  }
  return cells[Math.abs(hash) % cells.length];
}

interface Props {
  voiceLabel: string;
  borderColor: string;
}

export function VoiceAvatar({ voiceLabel, borderColor }: Props) {
  const cell = avatarCell(voiceLabel);
  const left = -(cell % COLUMNS) * SIZE;
  const top = -Math.floor(cell / COLUMNS) * CELL_HEIGHT;
  return (
    <View style={[styles.frame, { borderColor }]}>
      <Image source={SPRITE} style={[styles.sprite, { left, top }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    borderWidth: 1,
    overflow: 'hidden',
  },
  sprite: {
    position: 'absolute',
    width: SIZE * COLUMNS,
    height: CELL_HEIGHT * ROWS,
  },
});
