/* Build-time glossary loader: reads every src/content/books/<book>/glossary.yaml
   and provides lookup for <Term> and the book TOC glossary section. */
import yaml from 'js-yaml';

export interface GlossaryEntry {
  term: string;
  definition: string;
  see?: string;
}

const rawGlossaries = import.meta.glob('/src/content/books/*/glossary.yaml', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

const BY_BOOK: Record<string, GlossaryEntry[]> = {};
const FLAT_MAP: Record<string, string> = {};

for (const [filePath, raw] of Object.entries(rawGlossaries)) {
  const match = filePath.match(/\/books\/([^/]+)\/glossary\.yaml$/);
  if (!match || !raw.trim()) continue;
  const bookId = match[1];
  const parsed = yaml.load(raw);
  const entries: GlossaryEntry[] = [];

  if (Array.isArray(parsed)) {
    for (const item of parsed) {
      if (item && typeof item === 'object' && 'term' in item && 'definition' in item) {
        const term = String((item as { term: unknown }).term).trim();
        const definition = String((item as { definition: unknown }).definition).trim();
        const see = 'see' in item && (item as { see?: unknown }).see ? String((item as { see?: unknown }).see) : undefined;
        if (term && definition) {
          entries.push({ term, definition, see });
          FLAT_MAP[term.toLowerCase()] = definition;
        }
      }
    }
  } else if (parsed && typeof parsed === 'object') {
    for (const [term, def] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof def === 'string' && def.trim()) {
        entries.push({ term: term.trim(), definition: def.trim() });
        FLAT_MAP[term.trim().toLowerCase()] = def.trim();
      }
    }
  }

  BY_BOOK[bookId] = entries;
}

export function getBookGlossary(bookId: string): GlossaryEntry[] {
  return BY_BOOK[bookId] ?? [];
}

export function lookupTerm(
  key: string,
  extra?: Record<string, string>,
  bookId?: string,
): string | undefined {
  const k = key.trim().toLowerCase();
  if (extra) {
    for (const [ek, ev] of Object.entries(extra)) {
      if (ek.toLowerCase() === k) return ev;
    }
  }
  if (bookId && BY_BOOK[bookId]) {
    const hit = BY_BOOK[bookId].find((e) => e.term.toLowerCase() === k);
    if (hit) return hit.definition;
  }
  return FLAT_MAP[k];
}
