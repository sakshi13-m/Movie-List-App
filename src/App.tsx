import React, { useState } from 'react';
import './App.scss';
import { genres } from './apiServices/genreList';
import { Movies } from './Movies';
import { TabPanel } from './components/TabPanel';

function App() {
  const [selectedGenres, setSelectedGenres] = useState<number[]>([]);

  function toggleGenre(id: number) {
    if (id === 0) {
      setSelectedGenres([]);
    } else {
      setSelectedGenres(current => current.includes(id)
        ? current.filter(genre => genre !== id)
        : [...current, id]);
    }
  }

  return (
    <main className="App">
      <h1>MovieFlix</h1>
      <p>Demo catalogue · Browse 2012–2014 and filter by genre.</p>
      <TabPanel genres={genres} selectedGenres={selectedGenres} toggleGenre={toggleGenre} />
      <Movies selectedGenres={selectedGenres} />
    </main>
  );
}

export default App;
