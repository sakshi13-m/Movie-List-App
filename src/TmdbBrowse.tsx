import React, { useEffect, useState } from 'react';
import { genres } from './apiServices/genreList';
import type { TmdbLike } from './tmdbLikes';
import { onlineYears, YearField } from './components/YearField';

const languages = [['hi','Hindi'], ['en','English'], ['ml','Malayalam'], ['ta','Tamil'], ['te','Telugu'], ['ko','Korean'], ['ja','Japanese'], ['fr','French']];
const logo = 'https://www.themoviedb.org/assets/v4/logos/v2/blue_short-8e7b30f73a4020692ccca9c88bafe5dcb6f8a62a4c6bc55cd9ba82bb2cd95f6c.svg';
type Movie = { id: number; title: string; year: number | null; overview: string; poster: string | null; genreIds: number[]; language: string; rating: number | null; votes: number; };
type Result = { movies: Movie[]; page: number; pages: number };
type Filters = { query: string; year: string; genre: string; language: string; minRating: string; page: number };
const initial: Filters = { query: '', year: '', genre: '', language: '', minRating: '', page: 1 };

export function TmdbBrowse({ endpoint, onOffline, likedIds, toggleLike }: { endpoint: string; onOffline: () => void; likedIds: number[]; toggleLike: (movie: TmdbLike) => void }) {
  const [draft, setDraft] = useState(initial);
  const [filters, setFilters] = useState(initial);
  const [result, setResult] = useState<Result | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const searching = !!draft.query.trim();

  useEffect(() => {
    const controller = new AbortController();
    const url = new URL(endpoint);
    Object.entries(filters).forEach(([key, value]) => { if (value) url.searchParams.set(key, String(value)); });
    setStatus('loading');
    setResult(null);
    fetch(url.toString(), { signal: controller.signal, credentials: 'omit' })
      .then(response => { if (!response.ok) throw new Error('Catalogue unavailable'); return response.json(); })
      .then((data: Result) => {
        if (controller.signal.aborted) return;
        if (!data || !Array.isArray(data.movies)) throw new Error('Unexpected catalogue response');
        setResult(data);
        setStatus('ready');
      }).catch(() => { if (!controller.signal.aborted) setStatus('error'); });
    return () => controller.abort();
  }, [endpoint, filters]);

  function apply() {
    setFilters({ ...draft, query: draft.query.trim(), genre: searching ? '' : draft.genre, language: searching ? '' : draft.language, minRating: searching ? '' : draft.minRating, page: 1 });
  }

  return (
    <>
      <section className="browse-controls" aria-labelledby="browse-title">
        <p className="eyebrow">ONLINE CATALOGUE</p>
        <h2 id="browse-title">Find a film on TMDB</h2>
        {likedIds.length > 0 && <a className="hero-picks-link" href="#liked-tmdb">Liked TMDB films ({likedIds.length})</a>}
        <form onSubmit={event => { event.preventDefault(); apply(); }}>
          <div className="tmdb-fields">
            <div className="movie-field"><label htmlFor="tmdb-search">Search by title</label>
              <input id="tmdb-search" type="search" maxLength={100} placeholder="Try Interstellar" value={draft.query}
                onChange={event => setDraft({ ...draft, query: event.target.value })} />
            </div>
            <YearField id="tmdb-year" value={draft.year} years={onlineYears} onChange={year => setDraft({ ...draft, year })} />
          </div>
          <div className="tmdb-fields tmdb-extra" hidden={searching}>
            <div className="movie-field"><label htmlFor="tmdb-genre">Genre</label>
              <div className="select-wrap"><select id="tmdb-genre" value={draft.genre}
                onChange={event => setDraft({ ...draft, genre: event.target.value })}>
                <option value="">All genres</option>
                {genres.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
              </select></div>
            </div>
            <div className="movie-field"><label htmlFor="tmdb-rating">Minimum TMDB rating</label>
              <div className="select-wrap"><select id="tmdb-rating" value={draft.minRating}
                onChange={event => setDraft({ ...draft, minRating: event.target.value })}>
                <option value="">Any rating</option>
                {[6, 7, 8, 9].map(score => <option key={score} value={score}>{score}+ / 10</option>)}
              </select></div>
            </div>
            <div className="movie-field"><label htmlFor="tmdb-language">Original language</label>
              <div className="select-wrap"><select id="tmdb-language" value={draft.language}
                onChange={event => setDraft({ ...draft, language: event.target.value })}>
                <option value="">All languages</option>
                {languages.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
              </select></div>
            </div>
          </div>
          {searching && <p className="tmdb-hint">Title search can combine with release year. Clear the title to browse by genre, rating or language.</p>}
          {!searching && draft.minRating && <p className="tmdb-hint">Rated results need at least 50 TMDB votes.</p>}
          <div className="tmdb-actions">
            <button type="submit" className="tab selected-tab">Apply filters</button>
            <button type="button" className="tab" onClick={() => { setDraft(initial); setFilters({ ...initial }); }}>Clear filters</button>
          </div>
        </form>
      </section>
      <section className="tmdb-results" aria-label="TMDB results" aria-busy={status === 'loading'}>
        {status === 'loading' && <p role="status">Loading movies…</p>}
        {status === 'error' && <div className="no-results"><h2>TMDB couldn’t load</h2>
          <p>You can retry or browse the offline collection instead.</p><div className="tmdb-actions">
            <button className="tab" type="button" onClick={() => setFilters({ ...filters })}>Try again</button>
            <button className="tab" type="button" onClick={onOffline}>Browse offline</button>
          </div></div>}
        {status === 'ready' && result && (
          <>
            <p role="status">{result.movies.length ? `Page ${result.page} of ${result.pages}` : 'No matching films'}</p>
            <div className="film-grid">{result.movies.map(movie => (
              <article className="sample-movie-card tmdb-card" key={movie.id}>
                {movie.poster && <img className="tmdb-poster" alt="" loading="lazy" decoding="async" width="342" height="513" src={movie.poster} />}
                <span className="sample-movie-genres">{[movie.year, movie.language.toUpperCase(), ...genres.filter(g => movie.genreIds.includes(g.id)).map(g => g.name)].filter(Boolean).join(' · ')}</span>
                <h3>{movie.title}</h3>
                {typeof movie.rating === 'number' && <p className="tmdb-rating">TMDB {movie.rating.toFixed(1)}/10 · {movie.votes.toLocaleString()} {movie.votes === 1 ? 'vote' : 'votes'}</p>}
                <p>{movie.overview || 'No synopsis available.'}</p>
                <button className={likedIds.includes(movie.id) ? 'tab selected-tab like-button' : 'tab like-button'} type="button"
                  aria-label={`Like ${movie.title}${movie.year ? ` (${movie.year})` : ''}`} aria-pressed={likedIds.includes(movie.id)}
                  onClick={() => toggleLike(movie)}>
                  <span aria-hidden="true">{likedIds.includes(movie.id) ? '♥ Liked' : '♡ Like'}</span>
                </button>
              </article>
            ))}</div>
            {result.pages > 1 && <nav className="tmdb-actions" aria-label="Movie results pages">
              <button type="button" className="tab" disabled={result.page <= 1} onClick={() => setFilters({ ...filters, page: result.page - 1 })}>Previous page</button>
              <button type="button" className="tab" disabled={result.page >= result.pages} onClick={() => setFilters({ ...filters, page: result.page + 1 })}>Next page</button>
            </nav>}
          </>
        )}
      </section>
      <footer className="movie-footer tmdb-credit" aria-label="TMDB credits">
        <a href="https://www.themoviedb.org"><img src={logo} alt="TMDB" width="78" /></a>
        <span>This product uses the TMDB API but is not endorsed or certified by TMDB.</span>
      </footer>
    </>
  );
}
