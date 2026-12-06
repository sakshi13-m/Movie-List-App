import React from 'react';
import { MovieCard } from './components/MovieCard';
import { sampleMovies, sampleYears } from './apiServices/movieList';
import './Movies.scss';

export const Movies = ({ selectedGenres }: { selectedGenres: number[] }) => {
  const movies = sampleMovies.filter(movie =>
    selectedGenres.length === 0 || selectedGenres.some(id => movie.genreIds.includes(id))
  );

  return (
    <div className="list-div">
      {sampleYears.map(year => {
        const moviesForYear = movies.filter(movie => movie.year === year);
        return moviesForYear.length > 0 ? (
          <section className="year-div" key={year} aria-labelledby={`year-${year}`}>
            <h2 id={`year-${year}`}>{year}</h2>
            {moviesForYear.map(movie => <MovieCard key={movie.title} item={movie} />)}
          </section>
        ) : null;
      })}
    </div>
  );
};
