import { useCallback, useEffect, useState } from 'react';
import { loadDocumentText } from '../services/documentText';
import { LibraryFile } from '../types';

export type DocumentText =
  | { kind: 'loading' }
  | { kind: 'ready'; text: string }
  | { kind: 'error'; message: string };

/** Loads a document's text once. `setText` replaces it after an edit. */
export function useDocumentText(file: LibraryFile) {
  const [document, setDocument] = useState<DocumentText>({ kind: 'loading' });

  useEffect(() => {
    let current = true;
    loadDocumentText(file)
      .then<DocumentText, DocumentText>(
        text => ({ kind: 'ready', text }),
        e => ({
          kind: 'error',
          message: e instanceof Error ? e.message : String(e),
        }),
      )
      .then(result => {
        if (current) setDocument(result);
      });
    return () => {
      current = false;
    };
  }, [file]);

  const setText = useCallback(
    (text: string) => setDocument({ kind: 'ready', text }),
    [],
  );

  return { document, setText };
}
