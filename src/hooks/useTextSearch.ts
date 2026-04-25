import { useMemo, useState } from 'react';

export interface TextMatch {
  start: number;
  end: number;
}

export interface TextSearch {
  matches: TextMatch[];
  /** Index into `matches` of the one to show. */
  current: number;
}

/** Case-insensitive, non-overlapping matches. A blank query matches nothing. */
export function findMatches(text: string, query: string): TextMatch[] {
  if (!query.trim()) return [];
  const literal = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return [...text.matchAll(new RegExp(literal, 'gi'))].map(match => ({
    start: match.index,
    end: match.index + match[0].length,
  }));
}

export function useTextSearch(text: string) {
  const [query, setQueryState] = useState('');
  const [current, setCurrent] = useState(0);
  const matches = useMemo(() => findMatches(text, query), [text, query]);
  const search = useMemo<TextSearch>(
    () => ({ matches, current }),
    [matches, current],
  );

  const setQuery = (next: string) => {
    setQueryState(next);
    setCurrent(0);
  };

  /** Moves to the next (1) or previous (-1) match, wrapping around. */
  const step = (direction: 1 | -1) => {
    if (matches.length === 0) return;
    setCurrent(i => (i + direction + matches.length) % matches.length);
  };

  return { query, setQuery, search, step };
}
