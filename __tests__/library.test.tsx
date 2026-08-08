import React, { Fragment, StrictMode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, create } from 'react-test-renderer';
import { LibraryProvider, useLibrary } from '../src/context/LibraryContext';
import { StorageKeys } from '../src/services/StorageKeys';
import { LibraryFile } from '../src/types';
import { files as disk, flush } from './helpers/speech';

const DOCS = '/docs/OrganicReader/documents';

const makeFile = (
  id: string,
  uri = `file://${DOCS}/${id}.txt`,
): LibraryFile => ({
  id,
  name: id,
  type: 'TXT',
  dateAdded: '#1', // as early versions stored it
  progress: 0,
  bookmarks: [],
  uri,
});

let library: ReturnType<typeof useLibrary>;
function Probe() {
  library = useLibrary();
  return null;
}

async function mount(stored: LibraryFile[], { strict = false } = {}) {
  const Wrapper = strict ? StrictMode : Fragment;
  await AsyncStorage.setItem(StorageKeys.LIBRARY, JSON.stringify(stored));
  for (const { id } of stored) disk.set(`${DOCS}/${id}.txt`, id);
  await act(async () => {
    create(
      <Wrapper>
        <LibraryProvider>
          <Probe />
        </LibraryProvider>
      </Wrapper>,
    );
  });
  await flush();
}

const saved = async (key: string) =>
  JSON.parse((await AsyncStorage.getItem(key)) ?? 'null');
const ids = (list: LibraryFile[]) => list.map(({ id }) => id);

beforeEach(async () => {
  disk.clear();
  await AsyncStorage.clear();
});

it('re-anchors documents after the app data directory moves', async () => {
  await mount([makeFile('a', 'file:///old-container/documents/a.txt')]);
  expect(library.files[0].uri).toBe(`file://${DOCS}/a.txt`);
});

it('never saves over the library when reading it fails', async () => {
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
  (AsyncStorage.getItem as jest.Mock).mockRejectedValueOnce(new Error('busy'));
  await mount([makeFile('a')]);
  expect(library.files).toEqual([]);
  expect(await saved(StorageKeys.LIBRARY)).toHaveLength(1);
  warn.mockRestore();
});

// Fast Refresh and StrictMode both run the loading effect a second time.
it('does not duplicate the library when it is loaded twice', async () => {
  await mount([makeFile('a'), makeFile('b')], { strict: true });
  await act(async () => library.markOpened('a'));
  expect(ids(library.files)).toEqual(['a', 'b']);
  expect(ids(await saved(StorageKeys.LIBRARY))).toEqual(['a', 'b']);
});

it('repairs a library that was saved with duplicates', async () => {
  await mount(['a', 'b', 'a', 'b'].map(id => makeFile(id)));
  expect(ids(library.files)).toEqual(['a', 'b']);
});

it('applies changes made in the same tick, in memory and in storage', async () => {
  await mount([makeFile('a'), makeFile('b'), makeFile('c')]);
  await act(async () => {
    library.updateProgress('c', 0.5);
    library.softDeleteFile(library.files[0]);
    library.softDeleteFile(library.files[1]);
  });
  expect(ids(library.files)).toEqual(['c']);
  expect(library.files[0].progress).toBe(0.5);
  expect(ids(library.deletedFiles)).toEqual(['b', 'a']);
  expect(ids(await saved(StorageKeys.LIBRARY))).toEqual(['c']);
  expect(ids(await saved(StorageKeys.DELETED_LIBRARY))).toEqual(['b', 'a']);
});

it('keeps trashed contents until they are permanently deleted', async () => {
  await mount([makeFile('a'), makeFile('b')]);
  await act(async () => library.files.forEach(library.softDeleteFile));
  expect(disk.size).toBe(2);

  const trashedA = library.deletedFiles.find(({ id }) => id === 'a')!;
  await act(async () => library.restoreFile(trashedA));
  expect(library.files[0]).not.toHaveProperty('deletedAt');

  await act(() => library.emptyTrash());
  expect([...disk.keys()]).toEqual([`${DOCS}/a.txt`]);
  expect(library.deletedFiles).toEqual([]);
});

it('drops dates that early versions stored as numbers', async () => {
  await mount([makeFile('a')]);
  expect(library.files[0].dateAdded).toBeUndefined();
});

it('counts a day of reading once, and keeps it when the file is reopened later', async () => {
  jest.useFakeTimers({
    now: new Date(2026, 0, 5, 12),
    doNotFake: ['nextTick'],
  });
  await mount([makeFile('a')]);
  await act(async () => {
    library.markOpened('a');
    library.updateProgress('a', 0.1);
  });
  jest.setSystemTime(new Date(2026, 0, 6, 12));
  await act(async () => library.markOpened('a'));
  expect(library.readingDays).toEqual(['2026-01-05', '2026-01-06']);
  expect(await saved(StorageKeys.READING_DAYS)).toEqual(library.readingDays);
  jest.useRealTimers();
});

it('adds and removes bookmarks', async () => {
  await mount([makeFile('a')]);
  await act(async () =>
    library.addBookmark('a', { label: '5%', progress: 0.05 }),
  );
  const [bookmark] = library.files[0].bookmarks;
  expect(bookmark).toMatchObject({ label: '5%', progress: 0.05 });
  await act(async () => library.removeBookmark('a', bookmark.id));
  expect(library.files[0].bookmarks).toEqual([]);
});
