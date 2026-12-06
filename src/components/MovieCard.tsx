import React from 'react';
import type { SampleMovie } from '../apiServices/movieList';
import { genres } from '../apiServices/genreList';
import './MovieCard.scss';

export const MovieCard = ({ item, reason, liked, toggleLike }: { item: SampleMovie; reason?: string; liked: boolean; toggleLike: () => void }) => {
  const labels = genres.filter(genre => item.genreIds.includes(genre.id)).map(genre => genre.name);
  return (
    <article className="sample-movie-card">
      <span className="sample-movie-genres">{labels.join(' · ')}</span>
      <h3>{item.title}</h3>
      <p>{item.overview}</p>
      {reason && <p className="pick-reason">{reason}</p>}
      <button className={liked ? 'tab selected-tab like-button' : 'tab like-button'} type="button"
        aria-label={`Like ${item.title}`} aria-pressed={liked} onClick={toggleLike}>
        <span aria-hidden="true">{liked ? '♥ Liked' : '♡ Like'}</span>
      </button>
    </article>
  );
};
