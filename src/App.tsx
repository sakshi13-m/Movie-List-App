import React, { useState } from 'react';
import './App.scss';
import { genres } from './apiServices/genreList';
import { sampleMovies } from './apiServices/movieList';
import { Movies } from './Movies';
import { TabPanel } from './components/TabPanel';

function App() {
  const [selectedGenres, setSelectedGenres] = useState<number[]>([]);
  const [query, setQuery] = useState('');
  const term = query.trim().toLowerCase();
  const matches = sampleMovies.filter(movie => movie.title.toLowerCase().includes(term) &&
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
    setSelectedGenres([]);
  }

  return (
    <main className="App">
      <header className="film-hero">
        <div className="hero-copy">
          <p className="eyebrow">DEMO CATALOGUE <span aria-hidden="true">/</span> VOL. 01</p>
          <h1 aria-label="MovieFlix">Movie<span>Flix</span></h1>
          <p>Ten films from 2012–2014, from animated adventures to deep-space dramas. Browse the collection by title or genre.</p>
        </div>
        <div className="film-ticket" aria-hidden="true">
          <span>ADMIT ONE</span><strong>12 / 14</strong><span>THE SAMPLE COLLECTION</span>
        </div>
      </header>
      <section className="browse-controls" aria-labelledby="browse-title">
        <div className="browse-bar">
          <div><p className="eyebrow">THE COLLECTION</p><h2 id="browse-title">Find a film</h2></div>
          <div className="movie-search">
            <label htmlFor="movie-search">Search by title</label>
            <input id="movie-search" type="search" placeholder="Try Interstellar" value={query} onChange={event => setQuery(event.target.value)} />
          </div>
        </div>
        <TabPanel genres={genres} selectedGenres={selectedGenres} toggleGenre={toggleGenre} />
        <p className="result-count" role="status">{matches.length} of {sampleMovies.length} titles</p>
      </section>
      {matches.length === 0 ? (
        <section className="no-results" aria-labelledby="empty-title">
          <h2 id="empty-title">No matching films</h2>
          <p>Try a different title or clear the filters to see the full collection.</p>
          <button className="tab selected-tab" type="button" onClick={reset}>Clear search and filters</button>
        </section>
      ) : (
        <Movies movies={matches} />
      )}
      <footer className="movie-footer">MovieFlix · A sample catalogue, not a streaming service.</footer>
    </main>
  );
}

export default App;
