import React from 'react';
import './TabPanel.scss';

type Props = {
  genres: { id: number; name: string }[];
  selectedGenres: number[];
  toggleGenre: (id: number) => void;
};

export const TabPanel = ({ genres, selectedGenres, toggleGenre }: Props) => (
  <div className="tab-panel" role="group" aria-label="Filter movies by genre">
    {[{ id: 0, name: 'All' }, ...genres].map(({ id, name }) => {
      const selected = id === 0 ? selectedGenres.length === 0 : selectedGenres.includes(id);
      return (
        <button key={id} type="button" className={selected ? 'tab selected-tab' : 'tab'}
          aria-pressed={selected} onClick={() => toggleGenre(id)}>
          {name}
        </button>
      );
    })}
  </div>
);
