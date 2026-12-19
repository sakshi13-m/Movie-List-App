import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handle } from './index.mjs';

const origin = 'https://sakshi13-m.github.io';
const env = { ALLOWED_ORIGINS: origin, TMDB_READ_TOKEN: 'fixture-token-not-a-secret' };
const req = (query, from = origin) => new Request('https://worker.example/api/movies?' + query, { headers: { Origin: from } });

test('search combines title and year; sends the token only upstream', async () => {
  const res = await handle(req('query=Interstellar&year=2014'), env, (address, options) => {
    const url = new URL(address);
    assert.equal(url.origin, 'https://api.themoviedb.org');
    assert.equal(url.pathname, '/3/search/movie');
    assert.equal(url.searchParams.get('primary_release_year'), '2014');
    assert.equal(url.searchParams.get('query'), 'Interstellar');
    assert.equal(options.headers.Authorization, 'Bearer ' + env.TMDB_READ_TOKEN);
    return Response.json({ total_pages: 1, results: [{ id: 1, title: 'Film', release_date: '2014-11-01', poster_path: '/abc.jpg' }] });
  });
  const body = await res.json();
  assert.equal(body.movies[0].year, 2014);
  assert.equal(body.movies[0].poster, 'https://image.tmdb.org/t/p/w342/abc.jpg');
  assert(!JSON.stringify(body).includes(env.TMDB_READ_TOKEN));
  assert.equal(res.headers.get('Access-Control-Allow-Origin'), origin);
});

test('discover supports genre and original language', async () => {
  const res = await handle(req('genre=53&language=hi'), env, address => {
    const url = new URL(address);
    assert.equal(url.pathname, '/3/discover/movie');
    assert.equal(url.searchParams.get('with_genres'), '53');
    assert.equal(url.searchParams.get('with_original_language'), 'hi');
    assert.equal(url.searchParams.get('include_adult'), 'false');
    return Response.json({ total_pages: 0, results: [] });
  });
  assert.equal(res.status, 200);
});

test('rejects unknown origins or unsupported inputs without an upstream call', async () => {
  const never = () => assert.fail('unexpected upstream call');
  assert.equal((await handle(req('year=2014', 'https://other.example'), env, never)).status, 403);
  assert.equal((await handle(req('year=abc'), env, never)).status, 400);
  assert.equal((await handle(req('query=Film&genre=53'), env, never)).status, 400);
  assert.equal((await handle(req('page=1'), { ALLOWED_ORIGINS: origin }, never)).status, 503);
});

test('upstream errors are reduced to a public-safe message', async () => {
  const result = await handle(req(''), env, () => new Response('not for the browser', { status: 401 }));
  assert.equal(result.status, 502);
  assert.equal((await result.json()).error, 'Movie data is temporarily unavailable');
});

test('filters the whole discover catalogue by genre, rating and vote count', async () => {
  const res = await handle(req('genre=53&minRating=7&page=2'), env, address => {
    const url = new URL(address);
    assert.equal(url.pathname, '/3/discover/movie');
    assert.equal(url.searchParams.get('with_genres'), '53');
    assert.equal(url.searchParams.get('vote_average.gte'), '7');
    assert.equal(url.searchParams.get('vote_count.gte'), '50');
    assert.equal(url.searchParams.get('page'), '2');
    return Response.json({ total_pages: 4, results: [{ id: 1, title: 'Film', vote_average: 7.6, vote_count: 70 }] });
  });
  const result = await res.json();
  assert.equal(result.movies[0].rating, 7.6);
  assert.equal(result.movies[0].votes, 70);
  assert.equal(result.page, 2);
  assert.equal((await handle(req('minRating=12'), env, () => assert.fail('unexpected upstream call'))).status, 400);
});

const providerRequest = (suffix = 'region=IN', from = origin) =>
  new Request('https://worker.example/api/movies/157336/providers?' + suffix, { headers: { Origin: from } });

test('watch provider route returns only India, grouped by purchase type', async () => {
  const link = 'https://www.themoviedb.org/movie/157336-interstellar/watch?locale=IN';
  const response = await handle(providerRequest(), env, async (url, init) => {
    assert.equal(url, 'https://api.themoviedb.org/3/movie/157336/watch/providers');
    assert.equal(init.redirect, 'manual');
    return Response.json({ results: {
      IN: { link, flatrate: [{ provider_name: 'One' }, { provider_name: ' One ' }], rent: [{ provider_name: 'Two' }], buy: [{ provider_name: 'Three' }] },
      US: { flatrate: [{ provider_name: 'US only' }] },
    } });
  });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { providers: { flatrate: ['One'], rent: ['Two'], buy: ['Three'] }, link });
});

test('watch provider route handles unlisted titles and drops unsafe links', async () => {
  const missing = await handle(providerRequest(), env, async () => Response.json({ results: {} }));
  assert.deepEqual(await missing.json(), { providers: {}, link: null });
  const unsafe = await handle(providerRequest(), env, async () => Response.json({ results: { IN: { link: 'https://example.net/movie/157336/watch' } } }));
  assert.deepEqual(await unsafe.json(), { providers: {}, link: null });
});

test('watch provider route validates region, origin and upstream responses', async () => {
  const noUpstream = () => assert.fail('Invalid request must not reach TMDB');
  assert.equal((await handle(providerRequest('region=US'), env, noUpstream)).status, 400);
  assert.equal((await handle(providerRequest('region=IN&region=IN'), env, noUpstream)).status, 400);
  assert.equal((await handle(providerRequest('region=IN', 'https://example.net'), env, noUpstream)).status, 403);
  assert.equal((await handle(providerRequest(), env, async () => new Response(null, { status: 302 }))).status, 502);
});
