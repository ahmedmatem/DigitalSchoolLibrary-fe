export interface EpubChapter { title: string; html: string }
export interface EpubBook { title: string; chapters: EpubChapter[] }

const escape = (value: string) => value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]!));

/** Only API-sanitized XHTML is rendered, inside an opaque-origin, scriptless sandbox. */
export function chapterDocument(chapter: EpubChapter, fontSize: number): string {
  const size = Math.max(80, Math.min(180, fontSize));
  return `<!doctype html><html lang="bg"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'none'; connect-src 'none'; img-src data:; style-src 'unsafe-inline'; font-src 'none'; media-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'">
<meta name="referrer" content="no-referrer"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(chapter.title)}</title><style>
*{box-sizing:border-box}html{font-size:${size}%;color:#1a222d;background:#fff}body{margin:0 auto;padding:24px;max-width:70ch;font-family:Georgia,'Times New Roman',serif;line-height:1.75;overflow-wrap:anywhere}img{max-width:100%;height:auto}pre{white-space:pre-wrap}table{max-width:100%;display:block;overflow:auto}h1,h2,h3{line-height:1.3}p{margin:1em 0}@media(max-width:480px){body{padding:16px}}
</style></head><body>${chapter.html}</body></html>`;
}

export function isReadableBook(value: unknown): value is EpubBook {
  if (!value || typeof value !== 'object') return false;
  const book = value as EpubBook;
  return typeof book.title === 'string' && Array.isArray(book.chapters) && book.chapters.length > 0 && book.chapters.length <= 256 &&
    book.chapters.every(c => c && typeof c.title === 'string' && typeof c.html === 'string') &&
    book.chapters.reduce((sum, chapter) => sum + chapter.html.length, 0) <= 16 * 1024 * 1024;
}
