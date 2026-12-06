import type { SampleMovie } from './apiServices/movieList';

export const LIKES_KEY = 'movieflix.likes.v1';
export const movieKey = (movie: SampleMovie) => `${movie.year}:${movie.title}`;

export function loadLikes(movies: SampleMovie[]): string[] {
  try {
    const saved: unknown = JSON.parse(window.localStorage.getItem(LIKES_KEY) ?? '[]');
    if (!Array.isArray(saved)) return [];
    const known = new Set(movies.map(movieKey));
    return Array.from(new Set(saved.filter((key): key is string => typeof key === 'string' && known.has(key))));
  } catch { return []; }
}

export function saveLikes(likes: string[]) {
  try {
    if (likes.length) window.localStorage.setItem(LIKES_KEY, JSON.stringify(likes));
    else window.localStorage.removeItem(LIKES_KEY);
  } catch { /* The feature still works in memory when storage is unavailable. */ }
}

export function recommend(movies: SampleMovie[], likes: string[], limit = 3) {
  const liked = new Set(likes);
  const seeds = movies.filter(movie => liked.has(movieKey(movie)));
  return movies.filter(movie => !liked.has(movieKey(movie))).map(movie => {
    const overlaps = seeds.map(seed => {
      const shared = movie.genreIds.filter(id => seed.genreIds.includes(id));
      const score = shared.length / new Set([...movie.genreIds, ...seed.genreIds]).size;
      return { seed, shared, score };
    }).sort((a, b) => b.score - a.score || b.shared.length - a.shared.length);
    const best = overlaps[0];
    const score = best ? best.score + overlaps.slice(1).reduce((sum, item) => sum + item.score, 0) * .15 / Math.max(1, seeds.length - 1) : 0;
    return { movie, best, score };
  }).filter(pick => pick.score > 0)
    .sort((a, b) => b.score - a.score || b.movie.year - a.movie.year || a.movie.title.localeCompare(b.movie.title))
    .slice(0, limit);
}
