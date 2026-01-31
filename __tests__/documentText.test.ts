import { strToU8, zipSync } from 'fflate';
import { openArchive } from '../src/services/documentText/archive';
import { extractDocxText } from '../src/services/documentText/docx';
import { extractEpubText } from '../src/services/documentText/epub';
import { reflowPdfText } from '../src/services/documentText/pdf';
import { extractArticle } from '../src/services/WebExtractor';
import { decodeEntities, htmlToText } from '../src/utils/markup';

const archive = (entries: Record<string, string>) =>
  openArchive(
    zipSync(
      Object.fromEntries(
        Object.entries(entries).map(([name, text]) => [name, strToU8(text)]),
      ),
    ),
  );

describe('markup', () => {
  it('decodes named, decimal and hex entities', () => {
    expect(decodeEntities('a &amp; b &#233; &#x1F600; &unknown;')).toBe(
      'a & b é 😀 &unknown;',
    );
  });

  it('does not decode twice', () => {
    expect(decodeEntities('&amp;lt;b&amp;gt;')).toBe('&lt;b&gt;');
  });

  it('keeps words intact across inline tags and source line breaks', () => {
    expect(htmlToText('<p><b>O</b>nce upon\n a <i>time</i>.</p>')).toBe(
      'Once upon a time.',
    );
  });

  it('separates blocks and drops scripts, styles and comments', () => {
    const html =
      '<style>p{}</style><header>Top</header><script>x()</script>' +
      '<h1>Title</h1><!-- no --><p>One<br/>Two</p><p>Three</p>';
    expect(htmlToText(html)).toBe('TopTitle\n\nOne\nTwo\n\nThree');
  });
});

describe('PDF reflow', () => {
  it('joins wrapped lines and keeps headings, paragraphs and lists apart', () => {
    const text =
      'Chapter One\r\nThis line is wrapped by the\r\nlayout engine.\r\nNext one.\r\n- item a\r\n- item b';
    expect(reflowPdfText(text)).toBe(
      'Chapter One\n\nThis line is wrapped by the layout engine.\n\nNext one.\n\n- item a\n\n- item b',
    );
  });
});

describe('DOCX', () => {
  it('extracts paragraphs, breaks and tabs', () => {
    const xml =
      '<w:p><w:r><w:t>Caf\u00e9 &amp; bar</w:t><w:tab/><w:t>open</w:t></w:r></w:p>' +
      '<w:p><w:t>Two</w:t><w:br/><w:t>lines</w:t></w:p>';
    expect(extractDocxText(archive({ 'word/document.xml': xml }))).toBe(
      'Café & bar open\n\nTwo\nlines',
    );
  });

  it('rejects other zips', () => {
    expect(() => extractDocxText(archive({ a: 'b' }))).toThrow('Invalid DOCX');
  });
});

describe('EPUB', () => {
  const book = {
    'META-INF/container.xml': '<rootfile full-path="OEBPS/book.opf"/>',
    'OEBPS/book.opf':
      '<item id="c2" href="two.xhtml" media-type="application/xhtml+xml"/>' +
      '<item id="c1" href="chapter%201.xhtml" media-type="application/xhtml+xml"/>' +
      '<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml"/>' +
      '<itemref idref="nav"/><itemref idref="c1"/><itemref idref="c2"/>',
    'OEBPS/chapter 1.xhtml': '<body><p>First.</p></body>',
    'OEBPS/two.xhtml': '<body><p>Second.</p></body>',
    'OEBPS/nav.xhtml': '<body><p>Contents</p></body>',
  };

  it('reads chapters in spine order, without navigation', () => {
    expect(extractEpubText(archive(book))).toBe('First.\n\nSecond.');
  });

  it('explains what is missing', () => {
    const container = {
      'META-INF/container.xml': book['META-INF/container.xml'],
    };
    expect(() => extractEpubText(archive(container))).toThrow(
      'Invalid EPUB: OEBPS/book.opf not found',
    );
  });
});

describe('web articles', () => {
  const paragraph = `<p>${'Readable text. '.repeat(20)}</p>`;

  it('prefers the article element and strips the site name', () => {
    const { title, content } = extractArticle(
      `<title>Spider-Man returns | Example</title><body><nav>Menu</nav><article>${paragraph}</article></body>`,
    );
    expect(title).toBe('Spider-Man returns');
    expect(content).toMatch(/^Readable text\./);
    expect(content).not.toContain('Menu');
  });

  it('leaves scripts out when falling back to the whole body', () => {
    const { content } = extractArticle(
      '<body><script>var a = 1;</script>Short page</body>',
    );
    expect(content).toBe('Short page');
  });
});
