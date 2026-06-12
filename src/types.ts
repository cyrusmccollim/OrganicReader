export type DocumentType = 'PDF' | 'DOCX' | 'TXT' | 'EPUB';

export interface Bookmark {
  id: string;
  progress: number;
  label: string;
  createdAt: string;
}

export interface LibraryFile {
  id: string;
  name: string;
  type: DocumentType;
  dateAdded?: string; // ISO string; unknown for files from early versions
  lastOpenedAt?: string; // ISO string
  progress: number;
  bookmarks: Bookmark[];
  uri?: string;
}

export interface DeletedFile extends LibraryFile {
  deletedAt: string; // as displayed
}
