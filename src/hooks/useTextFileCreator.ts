import { useLibrary } from '../context/LibraryContext';
import * as LibraryRepository from '../services/LibraryRepository';
import { createId } from '../utils/id';
import { LibraryFile } from '../types';

export function useTextFileCreator() {
  const { addFile, files } = useLibrary();

  const createTextFile = async (title: string, content: string): Promise<LibraryFile> => {
    const uri = await LibraryRepository.importText(content);

    const file: LibraryFile = {
      id: createId(),
      name: title,
      type: 'TXT',
      thumbnail: '📃',
      dateAdded: `#${files.length + 1}`,
      progress: 0,
      bookmarks: [],
      uri,
    };

    addFile(file);
    return file;
  };

  return { createTextFile };
}
