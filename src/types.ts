export interface ViewerHandle {
  search: (query: string) => void;
  searchNext: () => void;
  searchPrev: () => void;
  clearSearch: () => void;
}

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
  thumbnail: string;
  dateAdded: string;
  lastOpenedAt?: string; // ISO string
  progress: number;
  bookmarks: Bookmark[];
  uri?: string;
}

export interface DeletedFile extends LibraryFile {
  deletedAt: string;
}
