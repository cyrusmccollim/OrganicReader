import React, { useState } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Delete01Icon, RotateLeft01Icon } from 'hugeicons-react-native';
import { Dialog } from '../components/Dialog';
import { ScreenHeader } from '../components/ScreenHeader';
import { useLibrary } from '../context/LibraryContext';
import { Theme } from '../theme';
import { useThemedStyles } from '../ThemeContext';
import { DeletedFile } from '../types';

interface Props {
  onBack: () => void;
}

export function DeletedFilesScreen({ onBack }: Props) {
  const { theme, styles } = useThemedStyles(makeStyles);
  const { colors } = theme;
  const { deletedFiles, restoreFile, permanentDeleteFile, emptyTrash } =
    useLibrary();
  const [confirmingEmpty, setConfirmingEmpty] = useState(false);
  const count = deletedFiles.length;

  const renderFile = ({ item }: { item: DeletedFile }) => (
    <View style={styles.fileItem}>
      <View style={styles.fileThumbnail}>
        <Text style={styles.thumbnailEmoji}>{item.thumbnail}</Text>
      </View>
      <View style={styles.fileInfo}>
        <Text style={styles.fileName} numberOfLines={1}>
          {item.name}
        </Text>
        <View style={styles.fileMeta}>
          <View style={styles.typeBadge}>
            <Text style={styles.typeText}>{item.type}</Text>
          </View>
          <Text style={styles.deletedDate}>Deleted {item.deletedAt}</Text>
        </View>
      </View>
      <View style={styles.actions}>
        <TouchableOpacity
          accessibilityLabel={`Restore ${item.name}`}
          style={[styles.actionBtn, styles.restore]}
          onPress={() => restoreFile(item)}
          hitSlop={6}
        >
          <RotateLeft01Icon size={18} color={colors.primary} />
        </TouchableOpacity>
        <TouchableOpacity
          accessibilityLabel={`Permanently delete ${item.name}`}
          style={[styles.actionBtn, styles.delete]}
          onPress={() => permanentDeleteFile(item)}
          hitSlop={6}
        >
          <Delete01Icon size={18} color={colors.danger} />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <ScreenHeader
          title="Deleted Files"
          onBack={onBack}
          action={
            count > 0 && (
              <TouchableOpacity
                onPress={() => setConfirmingEmpty(true)}
                hitSlop={8}
              >
                <Text style={styles.emptyTrashBtn}>Empty</Text>
              </TouchableOpacity>
            )
          }
        />
      </View>

      {count === 0 ? (
        <View style={styles.emptyState}>
          <Delete01Icon size={52} color={colors.textSecondary} />
          <Text style={styles.emptyTitle}>No Deleted Files</Text>
          <Text style={styles.emptySubtext}>
            Files you delete from your library will appear here for recovery.
          </Text>
        </View>
      ) : (
        <>
          <Text style={styles.hintText}>
            Deleted files are kept until you permanently remove them or empty
            the trash.
          </Text>
          <FlatList
            data={deletedFiles}
            keyExtractor={file => file.id}
            renderItem={renderFile}
            contentContainerStyle={styles.listContent}
            ItemSeparatorComponent={Divider}
          />
        </>
      )}

      <Dialog
        visible={confirmingEmpty}
        dangerIcon={Delete01Icon}
        title="Empty Trash?"
        message={`All ${count} file${
          count === 1 ? '' : 's'
        } will be permanently deleted and cannot be recovered.`}
        confirmLabel="Empty Trash"
        onConfirm={() => {
          setConfirmingEmpty(false);
          emptyTrash();
        }}
        onClose={() => setConfirmingEmpty(false)}
      />
    </View>
  );
}

function Divider() {
  const { styles } = useThemedStyles(makeStyles);
  return <View style={styles.divider} />;
}

function makeStyles(theme: Theme) {
  const { colors, spacing, borderRadius } = theme;
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.darkBg },
    header: { paddingHorizontal: spacing.lg },
    restore: { backgroundColor: `${colors.primary}18` },
    delete: { backgroundColor: `${colors.danger}18` },
    emptyTrashBtn: { fontSize: 14, fontWeight: '600', color: colors.danger },
    hintText: {
      fontSize: 12,
      color: colors.textSecondary,
      paddingHorizontal: spacing.lg,
      marginBottom: spacing.md,
      lineHeight: 18,
    },
    listContent: {
      paddingHorizontal: spacing.lg,
      paddingBottom: spacing.xl,
    },
    fileItem: {
      flexDirection: 'row',
      paddingVertical: spacing.md,
      alignItems: 'center',
    },
    fileThumbnail: {
      width: 48,
      height: 48,
      borderRadius: borderRadius.sm,
      backgroundColor: colors.surface,
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: spacing.md,
      opacity: 0.7,
    },
    thumbnailEmoji: { fontSize: 24 },
    fileInfo: { flex: 1, gap: 4 },
    fileName: { fontSize: 14, fontWeight: '600', color: colors.textSecondary },
    fileMeta: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    typeBadge: {
      paddingHorizontal: 6,
      paddingVertical: 2,
      borderRadius: 4,
      backgroundColor: colors.surface,
    },
    typeText: { fontSize: 10, fontWeight: '700', color: colors.textSecondary },
    deletedDate: { fontSize: 11, color: colors.textSecondary },
    actions: { flexDirection: 'row', gap: 8 },
    actionBtn: {
      width: 36,
      height: 36,
      borderRadius: 18,
      justifyContent: 'center',
      alignItems: 'center',
    },
    divider: {
      height: StyleSheet.hairlineWidth,
      marginLeft: 48 + spacing.md,
      backgroundColor: colors.border,
    },
    emptyState: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: spacing.xxl,
      gap: spacing.md,
    },
    emptyTitle: {
      fontSize: 18,
      fontWeight: '700',
      color: colors.textSecondary,
    },
    emptySubtext: {
      fontSize: 14,
      color: colors.textSecondary,
      textAlign: 'center',
      lineHeight: 21,
    },
  });
}
