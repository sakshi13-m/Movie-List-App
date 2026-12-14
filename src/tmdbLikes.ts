export type TmdbLike = { id: number; title: string; year: number | null };
export const TMDB_LIKES_KEY = 'movieflix.tmdb-likes.v1';

export function loadTmdbLikes(): TmdbLike[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(TMDB_LIKES_KEY) ?? '[]');
    if (!Array.isArray(parsed)) return [];
    const films = new Map<number, TmdbLike>();
    for (const item of parsed) {
      if (!item || !Number.isSafeInteger(item.id) || item.id <= 0 || typeof item.title !== 'string' || !item.title.trim()) continue;
      films.set(item.id, { id: item.id, title: item.title, year: Number.isInteger(item.year) ? item.year : null });
    }
    return Array.from(films.values());
  } catch {
    return [];
  }
}

export function saveTmdbLikes(likes: TmdbLike[]): void {
  try {
    if (likes.length) window.localStorage.setItem(TMDB_LIKES_KEY, JSON.stringify(likes));
    else window.localStorage.removeItem(TMDB_LIKES_KEY);
  } catch { /* Browsing still works if storage is unavailable. */ }
}
