import React, { useState } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { ArrowTurnBackwardIcon, Delete01Icon } from 'hugeicons-react-native';
import { Dialog } from '../components/Dialog';
import { DocumentRow } from '../components/DocumentRow';
import { ScreenHeader } from '../components/ScreenHeader';
import { useLibrary } from '../context/LibraryContext';
import { Theme } from '../theme';
import { useThemedStyles } from '../ThemeContext';
import { DeletedFile } from '../types';
import { plural } from '../utils/plural';

interface Props {
  onBack: () => void;
}

export function DeletedFilesScreen({ onBack }: Props) {
  const { theme, styles } = useThemedStyles(makeStyles);
  const { colors } = theme;
  const { deletedFiles, restoreFile, permanentDeleteFile, emptyTrash } =
    useLibrary();
  /** What the open dialog is about to delete. */
  const [confirming, setConfirming] = useState<DeletedFile | 'all' | null>(
    null,
  );

  const confirmDelete = () => {
    if (confirming === 'all') emptyTrash();
    else if (confirming) permanentDeleteFile(confirming);
    setConfirming(null);
  };

  return (
    <View style={styles.container}>
      <ScreenHeader
        title="Deleted files"
        onBack={onBack}
        action={
          deletedFiles.length > 0 && (
            <TouchableOpacity onPress={() => setConfirming('all')} hitSlop={8}>
              <Text style={styles.deleteAll}>Delete all</Text>
            </TouchableOpacity>
          )
        }
      />

      <FlatList
        data={deletedFiles}
        keyExtractor={file => file.id}
        ListHeaderComponent={
          <Text style={styles.hint}>
            {deletedFiles.length > 0
              ? 'Files stay here until you delete them for good.'
              : 'Nothing here. Files you delete from your library can be restored from this screen.'}
          </Text>
        }
        renderItem={({ item }) => (
          <DocumentRow file={item} detail={`Deleted ${item.deletedAt}`}>
            <TouchableOpacity
              accessibilityLabel={`Restore ${item.name}`}
              style={styles.action}
              onPress={() => restoreFile(item)}
            >
              <ArrowTurnBackwardIcon size={20} color={colors.primary} />
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityLabel={`Permanently delete ${item.name}`}
              style={styles.action}
              onPress={() => setConfirming(item)}
            >
              <Delete01Icon size={20} color={colors.danger} />
            </TouchableOpacity>
          </DocumentRow>
        )}
      />

      <Dialog
        visible={confirming !== null}
        destructive
        title={
          confirming === 'all'
            ? `Delete ${plural(deletedFiles.length, 'file')}?`
            : `Delete “${confirming?.name}”?`
        }
        message="This can’t be undone."
        confirmLabel="Delete"
        onConfirm={confirmDelete}
        onClose={() => setConfirming(null)}
      />
    </View>
  );
}

const makeStyles = ({ colors, spacing }: Theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      paddingHorizontal: spacing.lg,
      backgroundColor: colors.background,
    },
    deleteAll: { fontSize: 15, fontWeight: '600', color: colors.danger },
    hint: {
      fontSize: 13,
      lineHeight: 19,
      marginVertical: spacing.sm,
      color: colors.textSecondary,
    },
    action: {
      width: 40,
      height: 44,
      justifyContent: 'center',
      alignItems: 'center',
    },
  });
