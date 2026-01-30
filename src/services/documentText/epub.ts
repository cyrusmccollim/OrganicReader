import { decodeEntities, htmlToText } from '../../utils/markup';
import { Archive } from './archive';

const CONTAINER_PATH = 'META-INF/container.xml';

function getAttribute(tag: string, name: string): string {
  const match = new RegExp(`\\s${name}="([^"]*)"`, 'i').exec(tag);
  return match ? decodeEntities(match[1]) : '';
}

function readRequired(archive: Archive, path: string): string {
  const text = archive.readText(path);
  if (text === null) throw new Error(`Invalid EPUB: ${path} not found`);
  return text;
}

/** True for chapters; false for navigation documents, stylesheets, images, etc. */
function isChapter(id: string, href: string, mediaType: string): boolean {
  const isHtml = mediaType.includes('html') || /\.x?html?$/i.test(href);
  const isNavigation =
    /nav|ncx/i.test(id) || /nav\./i.test(href) || mediaType.includes('ncx');
  return isHtml && !isNavigation;
}

/** Chapter hrefs in reading order, relative to the package file. */
function readSpine(packageXml: string): string[] {
  const hrefById = new Map<string, string>();
  for (const [item] of packageXml.matchAll(/<item\s[^>]*>/gi)) {
    const id = getAttribute(item, 'id');
    const href = getAttribute(item, 'href');
    const mediaType = getAttribute(item, 'media-type').toLowerCase();
    if (id && href && isChapter(id, href, mediaType)) hrefById.set(id, href);
  }

  return [...packageXml.matchAll(/<itemref\s[^>]*>/gi)]
    .map(([itemref]) => hrefById.get(getAttribute(itemref, 'idref')))
    .filter((href): href is string => href !== undefined);
}

function safeDecodeUri(href: string): string {
  try {
    return decodeURIComponent(href);
  } catch {
    return href;
  }
}

/** Real-world EPUBs disagree on percent-encoding and on what hrefs are relative to. */
function readChapter(
  archive: Archive,
  directory: string,
  href: string,
): string | null {
  const decoded = safeDecodeUri(href);
  for (const path of [directory + href, directory + decoded, href, decoded]) {
    const html = archive.readText(path);
    if (html !== null) return html;
  }
  return null;
}

export function extractEpubText(archive: Archive): string {
  const container = readRequired(archive, CONTAINER_PATH);
  const packagePath = /full-path="([^"]+)"/i.exec(container)?.[1];
  if (!packagePath) {
    throw new Error('Invalid EPUB: package path not found in container.xml');
  }

  const directory = packagePath.slice(0, packagePath.lastIndexOf('/') + 1);
  const spine = readSpine(readRequired(archive, packagePath));
  if (spine.length === 0) {
    throw new Error('No readable content found in EPUB spine');
  }

  return spine
    .map(href => htmlToText(readChapter(archive, directory, href) ?? ''))
    .filter(text => text !== '')
    .join('\n\n');
}
