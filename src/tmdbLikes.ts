export type TmdbLike = { id: number; title: string; year: number | null };
export const TMDB_LIKES_KEY = 'movieflix.tmdb-likes.v1';

export const WATCHLIST_KEY = 'movieflix.watchlist.v1';

function loadMovies(key: string): TmdbLike[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(key) ?? '[]');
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

function saveMovies(key: string, movies: TmdbLike[]): void {
  try {
    if (movies.length) window.localStorage.setItem(key, JSON.stringify(movies));
    else window.localStorage.removeItem(key);
  } catch { /* Browsing still works if storage is unavailable. */ }
}

export const loadTmdbLikes = () => loadMovies(TMDB_LIKES_KEY);
export const saveTmdbLikes = (likes: TmdbLike[]) => saveMovies(TMDB_LIKES_KEY, likes);
export const loadWatchlist = () => loadMovies(WATCHLIST_KEY);
export const saveWatchlist = (movies: TmdbLike[]) => saveMovies(WATCHLIST_KEY, movies);
