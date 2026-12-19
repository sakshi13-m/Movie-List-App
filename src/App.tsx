import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import './App.scss';
import './Movies.scss';
import './components/MovieCard.scss';
import './components/TabPanel.scss';
import { TmdbBrowse, TmdbCredit } from './TmdbBrowse';
import { loadTmdbLikes, saveTmdbLikes } from './tmdbLikes';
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
  const [tmdbLikes, setTmdbLikes] = useState(loadTmdbLikes);
  useEffect(() => saveTmdbLikes(tmdbLikes), [tmdbLikes]);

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
          <p>Find your next film. Browse live movies by genre, release year, language or TMDB rating, or search for a title.</p>
          <a ref={browseLink} className="hero-picks-link" href="#browse-title">Browse movies ↓</a>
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
        <TmdbBrowse endpoint={endpoint} likedIds={tmdbLikes.map(film => film.id)} toggleLike={toggleTmdbLike} />
      ) : (
        <section className="no-results" aria-labelledby="browse-title">
          <h2 id="browse-title" tabIndex={-1}>Movie catalogue unavailable</h2>
          <p>The live catalogue isn’t configured. Check back later. Any liked films are still saved in this browser.</p>
        </section>
      )}
      <TmdbCredit />
    </main>
  );
}

export default App;
