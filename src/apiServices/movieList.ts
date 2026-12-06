export type SampleMovie = {
  title: string;
  year: number;
  genreIds: number[];
  overview: string;
};

// Small, hand-curated catalogue for the public demo. No API or artwork requests.
export const sampleMovies: SampleMovie[] = [
  { title: 'The Hunger Games', year: 2012, genreIds: [12, 878], overview: 'Katniss volunteers to take her sister’s place in a televised survival contest.' },
  { title: 'The Avengers', year: 2012, genreIds: [28, 878], overview: 'A group of superheroes must learn to work together when Earth comes under attack.' },
  { title: 'Brave', year: 2012, genreIds: [12, 16], overview: 'A Scottish princess challenges tradition and must undo a spell that threatens her family.' },
  { title: 'Life of Pi', year: 2012, genreIds: [12, 18], overview: 'After a shipwreck, a teenager shares a lifeboat with a Bengal tiger.' },
  { title: 'Gravity', year: 2013, genreIds: [18, 878], overview: 'Two astronauts try to survive after debris destroys their shuttle.' },
  { title: 'Frozen', year: 2013, genreIds: [12, 16], overview: 'Anna searches for her sister Elsa after a spell traps their kingdom in winter.' },
  { title: 'The Secret Life of Walter Mitty', year: 2013, genreIds: [12, 35, 18], overview: 'A magazine employee leaves his daydreams behind to track down a missing photograph.' },
  { title: 'Interstellar', year: 2014, genreIds: [12, 18, 878], overview: 'A former pilot leaves his family to help search for a new home for humanity.' },
  { title: 'The Lego Movie', year: 2014, genreIds: [12, 16, 35], overview: 'An ordinary construction worker joins a group trying to stop an all-powerful ruler.' },
  { title: 'Guardians of the Galaxy', year: 2014, genreIds: [28, 12, 878], overview: 'A mismatched group of fugitives teams up to keep a powerful object out of the wrong hands.' },
];

export const sampleYears = Array.from(new Set(sampleMovies.map(movie => movie.year)));
