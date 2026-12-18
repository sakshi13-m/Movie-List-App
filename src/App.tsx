import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import './App.scss';
import { genres } from './apiServices/genreList';
import { sampleMovies, sampleYears } from './apiServices/movieList';
import { MovieCard } from './components/MovieCard';
import { loadLikes, movieKey, recommend, saveLikes } from './recommendations';
import { YearField } from './components/YearField';
import { TmdbBrowse } from './TmdbBrowse';
import { loadTmdbLikes, saveTmdbLikes } from './tmdbLikes';
import type { TmdbLike } from './tmdbLikes';
import { Movies } from './Movies';
import { TabPanel } from './components/TabPanel';

function App({ tmdbUrl = process.env.REACT_APP_TMDB_PROXY_URL }: { tmdbUrl?: string } = {}) {
  let endpoint: string | undefined;
  if (tmdbUrl) {
    try {
      const url = new URL(tmdbUrl);
      if (url.protocol === 'https:' || (process.env.NODE_ENV !== 'production' && url.protocol === 'http:' && url.hostname === 'localhost')) endpoint = url.href;
    } catch { /* Invalid deployment configuration leaves the curated collection available. */ }
  }
  const [source, setSource] = useState<'offline' | 'online'>(() =>
    endpoint && new URLSearchParams(window.location.search).get('view') === 'tmdb' ? 'online' : 'offline');
  const savedButtons = useRef(new Map<number, HTMLButtonElement>());
  const exploreButton = useRef<HTMLButtonElement>(null);
  const picksLink = useRef<HTMLAnchorElement>(null);
  const pendingFocus = useRef<{ id?: number } | null>(null);
  const [selectedGenres, setSelectedGenres] = useState<number[]>([]);
  const [query, setQuery] = useState('');
  const [year, setYear] = useState('');
  const [likes, setLikes] = useState(() => loadLikes(sampleMovies));
  const [tmdbLikes, setTmdbLikes] = useState(loadTmdbLikes);
  useEffect(() => saveLikes(likes), [likes]);
  useEffect(() => saveTmdbLikes(tmdbLikes), [tmdbLikes]);

  useLayoutEffect(() => {
    const target = pendingFocus.current;
    if (!target) return;
    pendingFocus.current = null;
    const button = target.id === undefined ? null : savedButtons.current.get(target.id);
    (button ?? exploreButton.current ?? picksLink.current)?.focus();
  }, [tmdbLikes]);

  function removeSavedTmdbLike(film: TmdbLike, index: number) {
    pendingFocus.current = { id: (tmdbLikes[index + 1] ?? tmdbLikes[index - 1])?.id };
    toggleTmdbLike(film);
  }

  function toggleTmdbLike(movie: TmdbLike) {
    const { id, title, year } = movie;
    setTmdbLikes(current => current.some(film => film.id === id)
      ? current.filter(film => film.id !== id) : [...current, { id, title, year }]);
  }
  const picks = recommend(sampleMovies, likes);
  const likedFilms = sampleMovies.filter(movie => likes.includes(movieKey(movie)));

  function toggleLike(key: string) {
    setLikes(current => current.includes(key) ? current.filter(item => item !== key) : [...current, key]);
  }

  const searchRef = useRef<HTMLInputElement>(null);
  const term = query.trim().toLowerCase();
  const matches = sampleMovies.filter(movie => movie.title.toLowerCase().includes(term) &&
    (!year || movie.year === Number(year)) &&
    (selectedGenres.length === 0 || selectedGenres.some(id => movie.genreIds.includes(id))));

  function toggleGenre(id: number) {
    if (id === 0) {
      setSelectedGenres([]);
    } else {
      setSelectedGenres(current => current.includes(id)
        ? current.filter(genre => genre !== id)
        : [...current, id]);
    }
  }

  function reset() {
    setQuery('');
    setYear('');
    setSelectedGenres([]);
    searchRef.current?.focus();
  }

  return (
    <main className="App">
      <header className="film-hero">
        <div className="hero-copy">
          <p className="eyebrow">DEMO CATALOGUE <span aria-hidden="true">/</span> VOL. 01</p>
          <h1 aria-label="MovieFlix">Movie<span>Flix</span></h1>
          <p>{sampleMovies.length} films from {sampleYears[sampleYears.length - 1]}–{sampleYears[0]}, spanning Indian and international cinema. Browse by title, release year or genre.</p>
          <a ref={picksLink} className="hero-picks-link" href="#for-you">Find your next film ↓</a>
        </div>
        <div className="film-ticket" aria-hidden="true">
          <span>ADMIT ONE</span><strong>{sampleMovies.length}</strong><span>THE SAMPLE COLLECTION</span>
        </div>
      </header>
      <section className="for-you" id="for-you" aria-labelledby="picks-title">
        <div className="picks-header">
          <div>
            <p className="eyebrow">BASED ON YOUR TASTE</p>
            <h2 id="picks-title">For you</h2>
            <p>Like films in the curated collection to get genre-based suggestions.</p>
          </div>
          {likedFilms.length > 0 && <button className="tab" type="button" onClick={() => setLikes([])}>Reset likes</button>}
        </div>
        <p className="picks-privacy">Likes are kept in this browser, not sent to a server.</p>
        {likedFilms.length === 0 ? (
          <a className="text-link" href="#browse-title" onClick={() => setSource('offline')}>Browse the collection to like your first film ↓</a>
        ) : (
          <>
            <ul className="liked-films" aria-label="Liked films">
              {likedFilms.map(film => <li key={movieKey(film)}>
                <button className="tab" type="button" aria-label={`Remove like for ${film.title}`} onClick={() => toggleLike(movieKey(film))}>
                  {film.title} <span aria-hidden="true">×</span>
                </button>
              </li>)}
            </ul>
            {picks.length === 0 && <p>No more genre matches. Try liking a different kind of film.</p>}
            <div className="film-grid">
              {picks.map(({ movie, best }) => best && <MovieCard key={movieKey(movie)} item={movie}
                reason={`Because you liked ${best.seed.title} · ${genres.filter(genre => best.shared.includes(genre.id)).map(genre => genre.name).join(', ')}`}
                liked={false} toggleLike={() => toggleLike(movieKey(movie))} />)}
            </div>
          </>
        )}
      </section>
      {tmdbLikes.length > 0 && <section className="for-you" id="liked-tmdb" aria-labelledby="liked-tmdb-title">
        <h2 id="liked-tmdb-title">Liked TMDB films</h2>
        <p className="picks-privacy">Saved in this browser. Curated likes still drive your For you picks.</p>
        <ul className="liked-films" aria-label="Liked TMDB films">
          {tmdbLikes.map((film, index) => <li key={film.id}>
            <button className="tab" type="button" aria-label={`Remove TMDB like for ${film.title}${film.year ? ` (${film.year})` : ''}`} ref={button => { if (button) savedButtons.current.set(film.id, button); else savedButtons.current.delete(film.id); }} onClick={() => removeSavedTmdbLike(film, index)}>
              {film.title}{film.year ? ` (${film.year})` : ''} <span aria-hidden="true">×</span>
            </button>
          </li>)}
        </ul>
      </section>}
      {endpoint && <div className="catalogue-switch" role="group" aria-label="Catalogue source">
        <button className={source === 'offline' ? 'tab selected-tab' : 'tab'} type="button" aria-pressed={source === 'offline'} onClick={() => setSource('offline')}>Curated collection</button>
        <button ref={exploreButton} className={source === 'online' ? 'tab selected-tab' : 'tab'} type="button" aria-pressed={source === 'online'} onClick={() => setSource('online')}>Explore TMDB</button>
      </div>}
      {source === 'online' && endpoint ? <TmdbBrowse endpoint={endpoint} onOffline={() => setSource('offline')} likedIds={tmdbLikes.map(film => film.id)} toggleLike={toggleTmdbLike} /> : <>
      <section className="browse-controls" aria-labelledby="browse-title">
        <div className="browse-bar">
          <div><p className="eyebrow">THE COLLECTION</p><h2 id="browse-title">Find a film</h2></div>
          <div className="movie-fields">
            <div className="movie-field">
              <label htmlFor="movie-search">Search by title</label>
              <input ref={searchRef} id="movie-search" type="search" placeholder="Try Interstellar" value={query} onChange={event => setQuery(event.target.value)} />
            </div>
            <YearField id="movie-year" value={year} years={sampleYears} onChange={setYear} />
          </div>
        </div>
        <TabPanel genres={genres} selectedGenres={selectedGenres} toggleGenre={toggleGenre} />
        <div className="filter-summary">
          <p className="result-count" role="status">{matches.length} of {sampleMovies.length} titles</p>
          {matches.length > 0 && (query || year || selectedGenres.length > 0) && (
            <button className="tab clear-filters" type="button" onClick={reset}>Clear search and filters</button>
          )}
        </div>
      </section>
      {matches.length === 0 ? (
        <section className="no-results" aria-labelledby="empty-title">
          <h2 id="empty-title">No matching films</h2>
          <p>Try a different title or clear the filters to see the full collection.</p>
          <button className="tab selected-tab" type="button" onClick={reset}>Clear search and filters</button>
        </section>
      ) : (
        <Movies movies={matches} likes={likes} toggleLike={toggleLike} />
      )}
      <footer className="movie-footer">MovieFlix · A sample catalogue, not a streaming service.</footer>
      </> }
    </main>
  );
}

export default App;
