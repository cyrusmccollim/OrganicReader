import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { loadThumbnail, peekThumbnail } from '../services/thumbnails';
import { Theme } from '../theme';
import { useThemedStyles } from '../ThemeContext';
import { LibraryFile } from '../types';

/** The width of a cover relative to its height. Pages are fitted inside. */
const COVER_RATIO = 0.77;

interface Props {
  file: Pick<LibraryFile, 'name' | 'type' | 'uri'>;
  height: number;
  /** Stands smaller pages at the bottom left, instead of centering them. */
  onShelf?: boolean;
}

/** The first page of a document, or its initial when that can't be drawn. */
export function DocumentCover({ file, height, onShelf }: Props) {
  const { styles } = useThemedStyles(makeStyles);
  const { uri, type } = file;
  const [thumbnail, setThumbnail] = useState(() => peekThumbnail(file));

  useEffect(() => {
    let isCurrent = true;
    loadThumbnail({ uri, type }).then(loaded => {
      if (isCurrent) setThumbnail(loaded);
    });
    return () => {
      isCurrent = false;
    };
  }, [uri, type]);

  const width = Math.round(height * COVER_RATIO);
  const page = thumbnail && {
    width: Math.min(width, height * thumbnail.aspectRatio),
    height: Math.min(height, width / thumbnail.aspectRatio),
  };

  return (
    <View style={[styles.slot, onShelf && styles.shelf, { width, height }]}>
      {thumbnail && page ? (
        <Image
          source={{ uri: thumbnail.uri }}
          resizeMethod="resize"
          style={[styles.page, page]}
        />
      ) : (
        <View style={[styles.blank, { width, height }]}>
          {thumbnail === null && (
            <Text style={[styles.initial, { fontSize: height * 0.36 }]}>
              {file.name.trim().charAt(0).toUpperCase()}
            </Text>
          )}
        </View>
      )}
    </View>
  );
}

const makeStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    slot: { justifyContent: 'center', alignItems: 'center' },
    shelf: { justifyContent: 'flex-end', alignItems: 'flex-start' },
    page: {
      borderRadius: 3,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border,
      backgroundColor: '#ffffff',
    },
    blank: {
      borderRadius: 3,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: `${colors.primary}26`,
    },
    initial: { fontWeight: '700', color: colors.primary },
  });
