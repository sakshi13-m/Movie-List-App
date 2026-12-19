import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import './App.scss';
import './Movies.scss';
import './components/MovieCard.scss';
import './components/TabPanel.scss';
import { TmdbBrowse, TmdbCredit } from './TmdbBrowse';
import { loadTmdbLikes, saveTmdbLikes, loadWatchlist, saveWatchlist } from './tmdbLikes';
import { WatchProviders } from './WatchProviders';
import type { TmdbLike } from './tmdbLikes';

function App({ tmdbUrl = process.env.REACT_APP_TMDB_PROXY_URL }: { tmdbUrl?: string } = {}) {
  let endpoint: string | undefined;
  if (tmdbUrl) {
    try {
      const url = new URL(tmdbUrl);
      if (url.protocol === 'https:' || (process.env.NODE_ENV !== 'production' && url.protocol === 'http:' && url.hostname === 'localhost')) endpoint = url.href;
    } catch { /* Invalid configuration is reported without making a network request. */ }
  }
  const savedButtons = useRef(new Map<number, HTMLButtonElement>());
  const browseLink = useRef<HTMLAnchorElement>(null);
  const pendingFocus = useRef<{ id?: number } | null>(null);
  const watchlistHeading = useRef<HTMLHeadingElement>(null);
  const watchlistButtons = useRef(new Map<number, HTMLButtonElement>());
  const pendingWatchlistFocus = useRef<{ id?: number } | null>(null);
  const [watchlist, setWatchlist] = useState(loadWatchlist);
  const [tmdbLikes, setTmdbLikes] = useState(loadTmdbLikes);
  useEffect(() => saveTmdbLikes(tmdbLikes), [tmdbLikes]);
  useEffect(() => saveWatchlist(watchlist), [watchlist]);

  useLayoutEffect(() => {
    const target = pendingWatchlistFocus.current;
    if (!target) return;
    pendingWatchlistFocus.current = null;
    const next = target.id === undefined ? null : watchlistButtons.current.get(target.id);
    (next ?? watchlistHeading.current)?.focus();
  }, [watchlist]);

  function toggleWatchlist({ id, title, year }: TmdbLike) {
    setWatchlist(current => current.some(movie => movie.id === id)
      ? current.filter(movie => movie.id !== id) : [...current, { id, title, year }]);
  }

  useLayoutEffect(() => {
    const target = pendingFocus.current;
    if (!target) return;
    pendingFocus.current = null;
    const button = target.id === undefined ? null : savedButtons.current.get(target.id);
    (button ?? browseLink.current)?.focus();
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
  return (
    <main className="App">
      <header className="film-hero">
        <div className="hero-copy">
          <p className="eyebrow">MOVIE DISCOVERY <span aria-hidden="true">/</span> POWERED BY TMDB</p>
          <h1 aria-label="MovieFlix">Movie<span>Flix</span></h1>
          <p>Start with what you’re in the mood for, or search for a title you already have in mind.</p>
          <div className="hero-movie-links">
            <a ref={browseLink} className="hero-picks-link" href="#browse-title">Browse movies ↓</a>
            <a className="hero-picks-link" href="#watchlist-title">Watchlist ({watchlist.length})</a>
          </div>
        </div>
        <div className="film-ticket" aria-hidden="true">
          <span>ADMIT ONE</span><strong>TMDB</strong><span>THE LIVE CATALOGUE</span>
        </div>
      </header>
      {tmdbLikes.length > 0 && <section className="for-you" id="liked-tmdb" aria-labelledby="liked-tmdb-title">
        <h2 id="liked-tmdb-title">Liked TMDB films</h2>
        <p className="picks-privacy">Saved in this browser, without an account.</p>
        <ul className="liked-films" aria-label="Liked TMDB films">
          {tmdbLikes.map((film, index) => <li key={film.id}>
            <button className="tab" type="button" aria-label={`Remove TMDB like for ${film.title}${film.year ? ` (${film.year})` : ''}`} ref={button => { if (button) savedButtons.current.set(film.id, button); else savedButtons.current.delete(film.id); }} onClick={() => removeSavedTmdbLike(film, index)}>
              {film.title}{film.year ? ` (${film.year})` : ''} <span aria-hidden="true">×</span>
            </button>
          </li>)}
        </ul>
      </section>}
      {endpoint ? (
        <TmdbBrowse endpoint={endpoint} likedIds={tmdbLikes.map(film => film.id)} toggleLike={toggleTmdbLike}
          watchlistIds={watchlist.map(film => film.id)} toggleWatchlist={toggleWatchlist} />
      ) : (
        <section className="no-results" aria-labelledby="browse-title">
          <h2 id="browse-title" tabIndex={-1}>Movie catalogue unavailable</h2>
          <p>The live catalogue isn’t configured. Check back later. Any liked films are still saved in this browser.</p>
        </section>
      )}
      <section className="for-you" aria-labelledby="watchlist-title">
        <p className="eyebrow">WATCH LATER</p>
        <h2 id="watchlist-title" ref={watchlistHeading} tabIndex={-1}>Your watchlist</h2>
        <p className="picks-privacy">Saved in this browser, separately from your likes.</p>
        {watchlist.length === 0 ? <p>Save a movie from the catalogue to find it here later.</p> : (
          <ul className="watchlist-movies">
            {watchlist.map((film, index) => <li key={film.id}>
              <div className="watchlist-film">
                <h3>{film.title}{film.year ? ` (${film.year})` : ''}</h3>
                <button className="tab" type="button" aria-label={`Remove ${film.title} from watchlist`}
                  ref={button => { if (button) watchlistButtons.current.set(film.id, button); else watchlistButtons.current.delete(film.id); }}
                  onClick={() => {
                    pendingWatchlistFocus.current = { id: (watchlist[index + 1] ?? watchlist[index - 1])?.id };
                    toggleWatchlist(film);
                  }}>Remove</button>
              </div>
              <WatchProviders endpoint={endpoint ?? ''} film={film} />
            </li>)}
          </ul>
        )}
      </section>
      <TmdbCredit />
    </main>
  );
}

export default App;
