/** Fetches web pages and picks out the readable article text. */
import { decodeEntities, htmlToText } from '../utils/markup';

export interface WebArticle {
  title: string;
  content: string;
}

/** Likely article containers, most specific first. */
const CONTAINER_PATTERNS = [
  /<article[^>]*>[\s\S]*?<\/article>/gi,
  /<main[^>]*>[\s\S]*?<\/main>/gi,
  /<div[^>]*class="[^"]*content[^"]*"[^>]*>[\s\S]*?<\/div>/gi,
  /<div[^>]*class="[^"]*article[^"]*"[^>]*>[\s\S]*?<\/div>/gi,
  /<div[^>]*class="[^"]*post[^"]*"[^>]*>[\s\S]*?<\/div>/gi,
  /<div[^>]*id="[^"]*content[^"]*"[^>]*>[\s\S]*?<\/div>/gi,
  /<div[^>]*id="[^"]*article[^"]*"[^>]*>[\s\S]*?<\/div>/gi,
];

const MIN_CONTAINER_HTML = 200;
const MIN_ARTICLE_TEXT = 100;
const MIN_READABLE_TEXT = 50;

function findContainer(html: string): string | null {
  for (const pattern of CONTAINER_PATTERNS) {
    const longest = (html.match(pattern) ?? []).reduce(
      (best, match) => (match.length > best.length ? match : best),
      '',
    );
    if (longest.length > MIN_CONTAINER_HTML) return longest;
  }
  return null;
}

function extractTitle(html: string): string {
  const title = /<title[^>]*>([^<]+)<\/title>/i.exec(html)?.[1] ?? '';
  // Drop a trailing site name, as in "Headline - Example News".
  const headline = decodeEntities(title.trim()).replace(
    /\s+[-|]\s+[^-|]+$/,
    '',
  );
  return headline.trim() || 'Web Article';
}

export function extractArticle(html: string): WebArticle {
  const container =
    findContainer(html) ??
    (html.match(/<p[^>]*>[\s\S]*?<\/p>/gi) ?? []).join('');

  let content = htmlToText(container);
  if (content.length < MIN_ARTICLE_TEXT) {
    const body = /<body[^>]*>([\s\S]*?)<\/body>/i.exec(html);
    if (body) content = htmlToText(body[1]);
  }
  return { title: extractTitle(html), content };
}

export async function extractWebContent(url: string): Promise<WebArticle> {
  if (!/^https?:\/\/./i.test(url)) {
    throw new Error('URL must start with http:// or https://');
  }

  const response = await fetch(url, {
    headers: {
      // Many sites serve a stripped or blocked page to unknown clients.
      'User-Agent':
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.5',
    },
  });
  if (!response.ok) {
    throw new Error(
      `Failed to fetch: ${response.status} ${response.statusText}`,
    );
  }
  const contentType = response.headers.get('content-type') ?? '';
  if (!/text\/html|application\/xhtml\+xml/.test(contentType)) {
    throw new Error('URL does not point to a web page');
  }

  const article = extractArticle(await response.text());
  if (article.content.length < MIN_READABLE_TEXT) {
    throw new Error('Could not extract readable content from this page');
  }
  return article;
}
