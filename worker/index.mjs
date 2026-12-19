const ALLOWED_PARAMS = new Set(['query', 'year', 'genre', 'language', 'minRating', 'page']);
const LANGUAGES = new Set(['hi', 'en', 'ml', 'ta', 'te', 'ko', 'ja', 'fr']);

export async function handle(request, env, upstream = fetch) {
  const url = new URL(request.url);
  const providerRoute = url.pathname.match(/^\/api\/movies\/([1-9]\d{0,9})\/providers$/);
  if (url.pathname !== '/api/movies' && !providerRoute) return new Response('Not found', { status: 404 });
  const origin = request.headers.get('Origin');
  const allowed = (env.ALLOWED_ORIGINS ?? '').split(',').map(value => value.trim());
  if (!origin || !allowed.includes(origin)) return new Response('Forbidden', { status: 403 });
  const headers = { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' };
  const json = (body, status = 200) => Response.json(body, { status, headers });
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...headers, 'Access-Control-Allow-Methods': 'GET, OPTIONS' } });
  if (request.method !== 'GET') return json({ error: 'Method not allowed' }, 405);

  const input = url.searchParams;
  if (providerRoute) {
    if (input.get('region') !== 'IN' || Array.from(input.keys()).length !== 1
        || Number(providerRoute[1]) > 2147483647) return json({ error: 'Invalid provider request' }, 400);
    if (!env.TMDB_READ_TOKEN) return json({ error: 'Catalogue not configured' }, 503);
    return watchProviders(providerRoute[1], env, upstream, json);
  }
  const query = (input.get('query') ?? '').trim();
  const year = input.get('year') ?? '';
  const genre = input.get('genre') ?? '';
  const language = input.get('language') ?? '';
  const minRating = input.get('minRating') ?? '';
  const page = input.get('page') ?? '1';
  if (Array.from(input.keys()).some(key => !ALLOWED_PARAMS.has(key) || input.getAll(key).length > 1) ||
      query.length > 100 || (query && (genre || language || minRating)) || (minRating && !/^[6-9]$/.test(minRating)) ||
      (year && (!/^\d{4}$/.test(year) || Number(year) < 1888 || Number(year) > new Date().getFullYear() + 1)) ||
      (genre && !/^[1-9]\d{0,4}$/.test(genre)) || (language && !LANGUAGES.has(language)) ||
      (!/^[1-9]\d{0,2}$/.test(page) || Number(page) > 500)) {
    return json({ error: 'Invalid movie filters' }, 400);
  }
  if (!env.TMDB_READ_TOKEN) return json({ error: 'Catalogue not configured' }, 503);

  const target = new URL(query ? 'https://api.themoviedb.org/3/search/movie' : 'https://api.themoviedb.org/3/discover/movie');
  target.searchParams.set('include_adult', 'false');
  target.searchParams.set('language', 'en-US');
  target.searchParams.set('page', page);
  if (year) target.searchParams.set('primary_release_year', year);
  if (query) target.searchParams.set('query', query);
  else {
    target.searchParams.set('sort_by', 'popularity.desc');
    target.searchParams.set('include_video', 'false');
    if (genre) target.searchParams.set('with_genres', genre);
    if (language) target.searchParams.set('with_original_language', language);
    if (minRating) {
      target.searchParams.set('vote_average.gte', minRating);
      target.searchParams.set('vote_count.gte', '50');
    }
  }

  try {
    const response = await upstream(target.toString(), {
      headers: { Authorization: `Bearer ${env.TMDB_READ_TOKEN}`, Accept: 'application/json' },
      // Do not forward bearer credentials; non-2xx responses are rejected below.
      redirect: 'manual',
      signal: AbortSignal.timeout(7000),
    });
    if (!response.ok) return json({ error: 'Movie data is temporarily unavailable' }, response.status === 429 ? 429 : 502);
    const data = await response.json();
    if (!Array.isArray(data.results)) return json({ error: 'Unexpected movie data' }, 502);
    const movies = data.results.filter(movie => Number.isInteger(movie?.id) && typeof movie.title === 'string' && movie.adult !== true).slice(0, 20).map(movie => ({
      id: movie.id,
      title: movie.title.slice(0, 300),
      year: /^\d{4}-/.test(movie.release_date ?? '') ? Number(movie.release_date.slice(0, 4)) : null,
      overview: typeof movie.overview === 'string' ? movie.overview.slice(0, 2000) : '',
      poster: /^\/[a-zA-Z0-9]+\.jpg$/.test(movie.poster_path ?? '') ? `https://image.tmdb.org/t/p/w342${movie.poster_path}` : null,
      genreIds: Array.isArray(movie.genre_ids) ? movie.genre_ids.filter(Number.isInteger).slice(0, 20) : [],
      rating: Number.isFinite(movie.vote_average) && movie.vote_average >= 0 && movie.vote_average <= 10 &&
        Number.isSafeInteger(movie.vote_count) && movie.vote_count > 0 ? movie.vote_average : null,
      votes: Number.isSafeInteger(movie.vote_count) && movie.vote_count > 0 ? movie.vote_count : 0,
      language: /^[a-z]{2}$/.test(movie.original_language ?? '') ? movie.original_language : '',
    }));
    return json({ movies, page: Number(page), pages: Math.min(500, Number(data.total_pages) || 0) });
  } catch {
    return json({ error: 'Movie data is temporarily unavailable' }, 502);
  }
}

async function watchProviders(movieId, env, upstream, json) {
  try {
    const response = await upstream(`https://api.themoviedb.org/3/movie/${movieId}/watch/providers`, {
      headers: { Authorization: `Bearer ${env.TMDB_READ_TOKEN}`, Accept: 'application/json' },
      redirect: 'manual',
      signal: AbortSignal.timeout(7000),
    });
    if (!response.ok) return json({ error: 'Availability is temporarily unavailable' }, response.status === 429 ? 429 : 502);
    const data = await response.json();
    if (!data?.results || typeof data.results !== 'object' || Array.isArray(data.results)) {
      return json({ error: 'Unexpected availability data' }, 502);
    }
    const india = data.results.IN;
    const providers = {};
    for (const type of ['flatrate', 'free', 'ads', 'rent', 'buy']) {
      const entries = india?.[type];
      if (!Array.isArray(entries)) continue;
      const names = entries.slice(0, 25)
        .map(provider => typeof provider?.provider_name === 'string' ? provider.provider_name.trim().slice(0, 100) : '')
        .filter(Boolean);
      if (names.length) providers[type] = Array.from(new Set(names));
    }
    let link = null;
    if (typeof india?.link === 'string') {
      try {
        const target = new URL(india.link);
        const titlePath = new RegExp('^/movie/' + movieId + '(?:-[^/]+)?/watch/? { fetch: (request, env) => handle(request, env) };
);
        if (target.origin === 'https://www.themoviedb.org' && !target.username && !target.password
            && titlePath.test(target.pathname)) link = target.href;
      } catch { /* No external link for malformed provider records. */ }
    }
    return json({ providers, link });
  } catch {
    return json({ error: 'Availability is temporarily unavailable' }, 502);
  }
}

export default { fetch: (request, env) => handle(request, env) };
