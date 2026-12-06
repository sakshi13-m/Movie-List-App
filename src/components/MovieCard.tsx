import React from 'react';
import type { SampleMovie } from '../apiServices/movieList';
import { genres } from '../apiServices/genreList';
import './MovieCard.scss';

export const MovieCard = ({ item }: { item: SampleMovie }) => {
  const labels = genres.filter(genre => item.genreIds.includes(genre.id)).map(genre => genre.name);
  return (
    <article className="sample-movie-card">
      <span className="sample-movie-genres">{labels.join(' · ')}</span>
      <h3>{item.title}</h3>
      <p>{item.overview}</p>
    </article>
  );
};
