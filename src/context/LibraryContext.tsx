import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Library,
  deleteFromDisk,
  loadLibrary,
  saveLibrary,
} from '../services/LibraryRepository';
import { Bookmark, DeletedFile, LibraryFile } from '../types';
import { dayKey, formatDay } from '../utils/formatDate';
import { createId } from '../utils/id';

interface LibraryContextType extends Library {
  addFile: (file: LibraryFile) => void;
  updateFile: (id: string, patch: Partial<LibraryFile>) => void;
  /** Records the reading position (0–1) and marks the file as just opened. */
  updateProgress: (id: string, progress: number) => void;
  markOpened: (id: string) => void;
  addBookmark: (
    id: string,
    bookmark: Pick<Bookmark, 'label' | 'progress'>,
  ) => void;
  removeBookmark: (fileId: string, bookmarkId: string) => void;
  /** Moves a file to the trash. Its contents stay on disk. */
  softDeleteFile: (file: LibraryFile) => void;
  restoreFile: (file: DeletedFile) => void;
  /** Permanently deletes a trashed file, contents included. */
  permanentDeleteFile: (file: DeletedFile) => Promise<void>;
  emptyTrash: () => Promise<void>;
}

const LibraryContext = createContext<LibraryContextType>(null!);

const EMPTY_LIBRARY: Library = {
  files: [],
  deletedFiles: [],
  readingDays: [],
};

export function LibraryProvider({ children }: { children: React.ReactNode }) {
  const [library, setLibrary] = useState(EMPTY_LIBRARY);
  const latest = useRef(library);
  const loaded = useRef(false);

  /** Every change goes through here: memory and storage move together, in order. */
  const commit = useCallback((change: (current: Library) => Library) => {
    latest.current = change(latest.current);
    setLibrary(latest.current);
    saveLibrary(latest.current);
  }, []);

  useEffect(() => {
    loadLibrary().then(stored => {
      // Fast Refresh runs this effect again, when it is all in memory already.
      if (loaded.current) return;
      loaded.current = true;
      if (latest.current === EMPTY_LIBRARY) {
        // Don't write back what was just read: if the read failed, that would
        // replace the user's library with an empty one.
        latest.current = stored;
        setLibrary(stored);
        return;
      }
      commit(current => ({
        files: [...current.files, ...stored.files],
        deletedFiles: [...current.deletedFiles, ...stored.deletedFiles],
        readingDays: [
          ...new Set([...stored.readingDays, ...current.readingDays]),
        ],
      }));
    });
  }, [commit]);

  const actions = useMemo(() => {
    const editFile = (id: string, edit: (file: LibraryFile) => LibraryFile) =>
      commit(current => ({
        ...current,
        files: current.files.map(file => (file.id === id ? edit(file) : file)),
      }));

    const updateFile = (id: string, patch: Partial<LibraryFile>) =>
      editFile(id, file => ({ ...file, ...patch }));

    const now = () => new Date().toISOString();

    const read = (id: string, patch: Partial<LibraryFile>) => {
      const today = dayKey(new Date());
      commit(current => ({
        ...current,
        files: current.files.map(file =>
          file.id === id ? { ...file, ...patch, lastOpenedAt: now() } : file,
        ),
        readingDays: current.readingDays.includes(today)
          ? current.readingDays
          : [...current.readingDays, today],
      }));
    };

    return {
      updateFile,
      addFile: (file: LibraryFile) =>
        commit(current => ({ ...current, files: [file, ...current.files] })),
      updateProgress: (id: string, progress: number) => read(id, { progress }),
      markOpened: (id: string) => read(id, {}),
      addBookmark: (
        id: string,
        bookmark: Pick<Bookmark, 'label' | 'progress'>,
      ) =>
        editFile(id, file => ({
          ...file,
          bookmarks: [
            { ...bookmark, id: createId(), createdAt: now() },
            ...file.bookmarks,
          ],
        })),
      removeBookmark: (fileId: string, bookmarkId: string) =>
        editFile(fileId, file => ({
          ...file,
          bookmarks: file.bookmarks.filter(({ id }) => id !== bookmarkId),
        })),
      softDeleteFile: (file: LibraryFile) =>
        commit(current => ({
          ...current,
          files: current.files.filter(({ id }) => id !== file.id),
          deletedFiles: [
            { ...file, deletedAt: formatDay(now()) },
            ...current.deletedFiles,
          ],
        })),
      restoreFile: ({ deletedAt: _deletedAt, ...file }: DeletedFile) =>
        commit(current => ({
          ...current,
          files: [file, ...current.files],
          deletedFiles: current.deletedFiles.filter(({ id }) => id !== file.id),
        })),
      permanentDeleteFile: async (file: DeletedFile) => {
        commit(current => ({
          ...current,
          deletedFiles: current.deletedFiles.filter(({ id }) => id !== file.id),
        }));
        await deleteFromDisk([file]);
      },
      emptyTrash: async () => {
        const trashed = latest.current.deletedFiles;
        commit(current => ({ ...current, deletedFiles: [] }));
        await deleteFromDisk(trashed);
      },
    };
  }, [commit]);

  const value = useMemo(() => ({ ...library, ...actions }), [library, actions]);
  return (
    <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>
  );
}

export function useLibrary() {
  return useContext(LibraryContext);
}
