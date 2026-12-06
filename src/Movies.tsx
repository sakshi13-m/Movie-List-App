import React from 'react';
import { MovieCard } from './components/MovieCard';
import { sampleYears } from './apiServices/movieList';
import type { SampleMovie } from './apiServices/movieList';
import { movieKey } from './recommendations';
import './Movies.scss';

export const Movies = ({ movies, likes, toggleLike }: { movies: SampleMovie[]; likes: string[]; toggleLike: (key: string) => void }) => (
  <div className="list-div">
    {sampleYears.map(year => {
      const moviesForYear = movies.filter(movie => movie.year === year);
      return moviesForYear.length > 0 ? (
        <section className="year-div" key={year} aria-labelledby={`year-${year}`}>
          <div className="year-heading"><h2 id={`year-${year}`}>{year}</h2><span>{moviesForYear.length} {moviesForYear.length === 1 ? 'film' : 'films'}</span></div>
          <div className="film-grid">{moviesForYear.map(movie => <MovieCard key={movieKey(movie)} item={movie} liked={likes.includes(movieKey(movie))} toggleLike={() => toggleLike(movieKey(movie))} />)}</div>
        </section>
      ) : null;
    })}
  </div>
);
