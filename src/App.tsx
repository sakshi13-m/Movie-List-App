import React, { useRef, useState } from 'react';
import './App.scss';
import { genres } from './apiServices/genreList';
import { sampleMovies, sampleYears } from './apiServices/movieList';
import { Movies } from './Movies';
import { TabPanel } from './components/TabPanel';

function App() {
  const [selectedGenres, setSelectedGenres] = useState<number[]>([]);
  const [query, setQuery] = useState('');
  const [year, setYear] = useState('');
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
        </div>
        <div className="film-ticket" aria-hidden="true">
          <span>ADMIT ONE</span><strong>{sampleMovies.length}</strong><span>THE SAMPLE COLLECTION</span>
        </div>
      </header>
      <section className="browse-controls" aria-labelledby="browse-title">
        <div className="browse-bar">
          <div><p className="eyebrow">THE COLLECTION</p><h2 id="browse-title">Find a film</h2></div>
          <div className="movie-fields">
          <div className="movie-search">
            <label htmlFor="movie-search">Search by title</label>
            <input ref={searchRef} id="movie-search" type="search" placeholder="Try Interstellar" value={query} onChange={event => setQuery(event.target.value)} />
          </div>
          <div className="movie-year">
            <label htmlFor="movie-year">Release year</label>
            <select id="movie-year" value={year} onChange={event => setYear(event.target.value)}>
              <option value="">All years</option>
              {sampleYears.map(item => <option key={item} value={item}>{item}</option>)}
            </select>
          </div>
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
        <Movies movies={matches} />
      )}
      <footer className="movie-footer">MovieFlix · A sample catalogue, not a streaming service.</footer>
    </main>
  );
}

export default App;
