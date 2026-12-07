import assert from 'node:assert/strict';
const origin = 'https://sakshi13-m.github.io';
const value = process.env.TMDB_PROXY_URL ?? '';
assert.ok(/^https:\/\/[^/?#@\s]+\/api\/movies$/.test(value), 'Set TMDB_PROXY_URL to the public HTTPS Worker URL ending in /api/movies.');
const url = new URL(value);
assert.equal(url.protocol, 'https:');
assert.equal(url.pathname, '/api/movies');
assert.ok(!url.username && !url.password && !url.search && !url.hash, 'Use the public Worker URL only.');
url.search = new URLSearchParams({ genre: '53', minRating: '8' }).toString();
const response = await fetch(url, { headers: { Origin: origin }, signal: AbortSignal.timeout(15000), redirect: 'error' });
assert.equal(response.status, 200, 'The Worker should return live results.');
assert.equal(response.headers.get('access-control-allow-origin'), origin);
const { movies } = await response.json();
assert.ok(Array.isArray(movies) && movies.length, 'Expected at least one thriller rated 8 or higher.');
for (const movie of movies) {
  assert.ok(movie.genreIds.includes(53) && movie.rating >= 8 && movie.votes >= 50, 'Movie failed the requested filters.');
}
console.log('Live TMDB check passed: ' + movies.length + ' thrillers rated 8+ with at least 50 votes.');
