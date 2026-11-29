/* Helpers for working with Qriosity books & chapters collections. */

export type ShelfId = 'vision' | 'engineering' | 'chess';

export interface ShelfMeta {
  id: ShelfId;
  title: string;
  subtitle: string;
  badge?: string;
}

export const SHELVES: ShelfMeta[] = [
  {
    id: 'vision',
    title: 'Vision',
    badge: 'VisionLab',
    subtitle: 'From light on silicon to classical image processing, deep learning, 3D geometry, and edge deployment.',
  },
  {
    id: 'engineering',
    title: 'Engineering',
    subtitle: 'Physical intuition from first principles — hydrostatics, aerodynamics, and structures you can push and test.',
  },
  {
    id: 'chess',
    title: 'Chess',
    subtitle: 'Geometry, pawn structures, and exact endgame logic — learn ideas instead of memorizing lines.',
  },
];

/** Extract the book id from a chapters collection entry id ("book-id/chapters/01-slug"). */
export function chapterBookId(entryId: string): string {
  return entryId.split('/')[0] ?? '';
}

/**
 * Derive the public route slug from a chapter entry id by stripping the folder prefix
 * and leading two-digit order ("naval-architecture/chapters/01-why-things-float" -> "why-things-float").
 */
export function chapterSlug(entryId: string): string {
  const base = (entryId.split('/').pop() ?? entryId).replace(/\.mdx?$/, '');
  return base.replace(/^\d+-/, '');
}

/** Build the chapter route path ("/<book>/<slug>"). */
export function chapterHref(entryId: string): string {
  return `/${chapterBookId(entryId)}/${chapterSlug(entryId)}`;
}
