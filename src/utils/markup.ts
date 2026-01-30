/** Turning HTML/XML into readable plain text. Shared by the EPUB, DOCX and web importers. */

const NAMED_ENTITIES: Record<string, string> = {
  nbsp: ' ',
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  mdash: '--',
  ndash: '–',
  hellip: '…',
  rsquo: "'",
  lsquo: "'",
  rdquo: '"',
  ldquo: '"',
};

const MAX_CODE_POINT = 0x10ffff;

function decodeCodePoint(codePoint: number): string {
  return codePoint > MAX_CODE_POINT
    ? '\uFFFD'
    : String.fromCodePoint(codePoint);
}

/** Decodes in a single pass, so escaped markup like `&amp;lt;` is not decoded twice. */
export function decodeEntities(text: string): string {
  return text.replace(
    /&(?:#x([0-9a-f]+)|#(\d+)|([a-z]+));/gi,
    (entity, hex?: string, decimal?: string, name?: string) => {
      if (hex) return decodeCodePoint(parseInt(hex, 16));
      if (decimal) return decodeCodePoint(parseInt(decimal, 10));
      return NAMED_ENTITIES[name!] ?? entity;
    },
  );
}

export function normalizeLineEndings(text: string): string {
  return text.replace(/\r\n?/g, '\n');
}

/** Collapses runs of spaces, strips them around newlines, and caps gaps at one blank line. */
export function tidyWhitespace(text: string): string {
  return text
    .replace(/[ \t]+/g, ' ')
    .replace(/ ?\n ?/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function htmlToText(html: string): string {
  const text = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style|head)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
    // Source newlines are insignificant in HTML; only block tags break lines.
    .replace(/\s+/g, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|h[1-6]|li|blockquote)>/gi, '\n\n')
    .replace(/<\/(div|section|article|tr)>/gi, '\n')
    .replace(/<\/t[dh]>/gi, ' ')
    .replace(/<[^>]+>/g, '');

  return tidyWhitespace(decodeEntities(text));
}
