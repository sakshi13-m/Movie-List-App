import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import App from './App';
import { TMDB_LIKES_KEY, WATCHLIST_KEY } from './tmdbLikes';

const endpoint = 'https://worker.example/api/movies';
const film = { id: 12, title: 'TMDB test film', year: 2014, overview: 'Synopsis', poster: null, genreIds: [53], language: 'en', rating: 8.2, votes: 94 };
const success = (movies = [film], page = 1, pages = 1) => ({
  ok: true, json: async () => ({ movies, page, pages }),
});

const originalFetch = global.fetch;
beforeEach(() => {
  window.localStorage.clear();
  global.fetch = jest.fn().mockResolvedValue(success());
});
afterEach(() => { global.fetch = originalFetch; });

test('opens live TMDB on the homepage without a catalogue picker', async () => {
  render(<App tmdbUrl={endpoint} />);
  expect(screen.getByRole('heading', { name: 'MovieFlix' })).toBeInTheDocument();
  expect(await screen.findByRole('heading', { name: film.title })).toBeInTheDocument();
  expect(screen.queryByRole('group', { name: 'Catalogue source' })).not.toBeInTheDocument();
  expect(screen.queryByRole('region', { name: 'For you' })).not.toBeInTheDocument();
  expect(global.fetch).toHaveBeenCalledWith(endpoint + '?page=1', expect.objectContaining({ credentials: 'omit' }));
});

test('combines title search with release year and can clear both', async () => {
  render(<App tmdbUrl={endpoint} />);
  await screen.findByRole('heading', { name: film.title });
  const search = screen.getByRole('searchbox', { name: 'Search by title' });
  const year = screen.getByRole('combobox', { name: 'Release year' });
  fireEvent.change(search, { target: { value: '  interstellar  ' } });
  fireEvent.change(year, { target: { value: '2014' } });
  fireEvent.click(screen.getByRole('button', { name: 'Apply filters' }));
  await screen.findByRole('heading', { name: film.title });
  expect(global.fetch).toHaveBeenLastCalledWith(endpoint + '?query=interstellar&year=2014&page=1', expect.any(Object));
  fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
  await screen.findByRole('heading', { name: film.title });
  expect(search).toHaveValue('');
  expect(year).toHaveValue('');
  expect(global.fetch).toHaveBeenLastCalledWith(endpoint + '?page=1', expect.any(Object));
});

test('shows a retry instead of switching catalogues when TMDB is down', async () => {
  (global.fetch as jest.Mock).mockRejectedValueOnce(new Error('offline'));
  render(<App tmdbUrl={endpoint} />);
  expect(await screen.findByRole('heading', { name: 'TMDB couldn’t load' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Browse offline' })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(await screen.findByRole('heading', { name: film.title })).toBeInTheDocument();
  expect(global.fetch).toHaveBeenCalledTimes(2);
});

test('paginates live results while keeping the applied filters', async () => {
  (global.fetch as jest.Mock)
    .mockResolvedValueOnce(success())
    .mockResolvedValueOnce(success([film], 1, 2))
    .mockResolvedValueOnce(success([{ ...film, title: 'Second page film' }], 2, 2));
  render(<App tmdbUrl={endpoint} />);
  await screen.findByRole('heading', { name: film.title });
  fireEvent.change(screen.getByRole('combobox', { name: 'Original language' }), { target: { value: 'en' } });
  fireEvent.click(screen.getByRole('button', { name: 'Apply filters' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Next page' }));
  expect(await screen.findByRole('heading', { name: 'Second page film' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Your results' })).toHaveFocus();
  expect(global.fetch).toHaveBeenLastCalledWith(endpoint + '?language=en&page=2', expect.any(Object));
});

test('combines the TMDB genre and rating filters and labels the score', async () => {
  const previous = global.fetch;
  const fixture = { movies: [{ id: 12, title: 'Thriller fixture', year: 2014, overview: 'Synopsis', poster: null, genreIds: [53], language: 'en', rating: 8.2, votes: 94 }], page: 1, pages: 1 };
  const request = jest.fn().mockResolvedValue({ ok: true, json: async () => fixture });
  global.fetch = request;
  try {
    render(<App tmdbUrl="https://worker.example/api/movies" />);
    expect(await screen.findByText('TMDB 8.2/10 · 94 votes')).toBeInTheDocument();
    fireEvent.change(screen.getByRole('combobox', { name: 'Genre' }), { target: { value: '53' } });
    fireEvent.change(screen.getByRole('combobox', { name: 'Minimum TMDB rating' }), { target: { value: '8' } });
    fireEvent.click(screen.getByRole('button', { name: 'Apply filters' }));
    expect(await screen.findByText('TMDB 8.2/10 · 94 votes')).toBeInTheDocument();
    const url = new URL(request.mock.calls[1][0]);
    expect(url.searchParams.get('genre')).toBe('53');
    expect(url.searchParams.get('minRating')).toBe('8');
  } finally { global.fetch = previous; }
});

test('keeps TMDB likes across searches and reloads, without changing legacy storage', async () => {
  window.localStorage.setItem('movieflix.likes.v1', JSON.stringify(['2014:Interstellar']));
  const previous = global.fetch;
  const movie = { id: 12, title: 'Interstellar', year: 2014, overview: '', poster: null, genreIds: [], language: 'en' };
  global.fetch = jest.fn()
    .mockResolvedValueOnce({ ok: true, json: async () => ({ movies: [movie], page: 1, pages: 1 }) })
    .mockResolvedValueOnce({ ok: true, json: async () => ({ movies: [{ ...movie, id: 13, title: 'Another TMDB Film' }], page: 1, pages: 1 }) })
    .mockResolvedValueOnce({ ok: true, json: async () => ({ movies: [movie], page: 1, pages: 1 }) });
  try {
    const { unmount } = render(<App tmdbUrl="https://worker.example/api/movies" />);
    const like = await screen.findByRole('button', { name: 'Like Interstellar (2014)' });
    expect(like).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(like);
    expect(like).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('link', { name: 'Liked TMDB films (1)' })).toHaveAttribute('href', '#liked-tmdb');
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search by title' }), { target: { value: 'Another' } });
    fireEvent.click(screen.getByRole('button', { name: 'Apply filters' }));
    expect(await screen.findByRole('heading', { name: 'Another TMDB Film' })).toBeInTheDocument();
    const remove = { name: 'Remove TMDB like for Interstellar (2014)' };
    expect(screen.getByRole('button', remove)).toBeInTheDocument();
    unmount();

    render(<App tmdbUrl="https://worker.example/api/movies" />);
    expect(await screen.findByRole('button', { name: 'Like Interstellar (2014)' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', remove));
    expect(screen.getByRole('button', { name: 'Like Interstellar (2014)' })).toHaveAttribute('aria-pressed', 'false');
    expect(window.localStorage.getItem('movieflix.likes.v1')).toContain('2014:Interstellar');
  } finally { global.fetch = previous; }
});

test('the old shared TMDB URL still works, and an invalid endpoint does not fetch', async () => {
  const fetchBefore = global.fetch;
  const urlBefore = window.location.href;
  global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => ({ movies: [], page: 1, pages: 1 }) });
  try {
    window.history.replaceState(null, '', '?view=tmdb#browse-title');
    const { unmount } = render(<App tmdbUrl="https://worker.example/api/movies" />);
    expect(await screen.findByText('No matching films')).toBeInTheDocument();
    expect(window.location.search).toBe('?view=tmdb');
    expect(window.location.hash).toBe('#browse-title');
    unmount();
    render(<App tmdbUrl="invalid" />);
    expect(screen.getByRole('heading', { name: 'Movie catalogue unavailable' })).toBeInTheDocument();
    expect(global.fetch).toHaveBeenCalledTimes(1);
  } finally {
    global.fetch = fetchBefore;
    window.history.replaceState(null, '', urlBefore);
  }
});

test('moves focus to the nearest remaining saved-film control, then Browse movies', async () => {
  window.localStorage.setItem(TMDB_LIKES_KEY, JSON.stringify([
    { id: 1, title: 'One', year: null },
    { id: 2, title: 'Two', year: null },
    { id: 3, title: 'Three', year: null },
  ]));
  render(<App tmdbUrl="https://worker.example/api/movies" />);
  await screen.findByRole('heading', { name: film.title });
  const one = screen.getByRole('button', { name: 'Remove TMDB like for One' });
  const two = screen.getByRole('button', { name: 'Remove TMDB like for Two' });
  const three = screen.getByRole('button', { name: 'Remove TMDB like for Three' });
  two.focus();
  fireEvent.click(two);
  expect(three).toHaveFocus();
  fireEvent.click(three);
  expect(one).toHaveFocus();
  fireEvent.click(one);
  expect(screen.getByRole('link', { name: /Browse movies/ })).toHaveFocus();
});

test('keeps existing TMDB likes visible when the endpoint is not configured', () => {
  window.localStorage.setItem(TMDB_LIKES_KEY, JSON.stringify([{ id: 1, title: 'Saved film', year: 2014 }]));
  render(<App tmdbUrl="" />);
  expect(screen.getByRole('heading', { name: 'Movie catalogue unavailable' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Remove TMDB like for Saved film (2014)' })).toBeInTheDocument();
  expect(global.fetch).not.toHaveBeenCalled();
});

test('applies a quick pick immediately and keeps the form and results in sync', async () => {
  render(<App tmdbUrl={endpoint} />);
  await screen.findByRole('heading', { name: film.title });
  const group = screen.getByRole('group', { name: 'Quick picks' });
  const thriller = within(group).getByRole('button', { name: /8\+ Thrillers/ });
  const search = screen.getByRole('searchbox', { name: 'Search by title' });
  fireEvent.change(search, { target: { value: 'old search' } });
  fireEvent.click(thriller);
  await screen.findByRole('heading', { name: film.title });
  expect(global.fetch).toHaveBeenLastCalledWith(endpoint + '?genre=53&minRating=8&page=1', expect.any(Object));
  expect(thriller).toHaveAttribute('aria-pressed', 'true');
  expect(search).toHaveValue('');
  expect(screen.getByRole('combobox', { name: 'Genre' })).toHaveValue('53');
  expect(screen.getByRole('combobox', { name: 'Minimum TMDB rating' })).toHaveValue('8');
  expect(screen.getByRole('list', { name: 'Applied filters' })).toHaveTextContent('Thriller');
  expect(screen.getByRole('list', { name: 'Applied filters' })).toHaveTextContent('TMDB 8+');
  const korean = within(group).getByRole('button', { name: /Korean Cinema/ });
  fireEvent.click(korean);
  await screen.findByRole('heading', { name: film.title });
  expect(global.fetch).toHaveBeenLastCalledWith(endpoint + '?language=ko&page=1', expect.any(Object));
  expect(thriller).toHaveAttribute('aria-pressed', 'false');
  expect(korean).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByRole('combobox', { name: 'Minimum TMDB rating' })).toHaveValue('');
});

test('lets viewers return to popular movies from an empty filtered result', async () => {
  (global.fetch as jest.Mock).mockResolvedValueOnce(success()).mockResolvedValueOnce(success([]));
  render(<App tmdbUrl={endpoint} />);
  await screen.findByRole('heading', { name: film.title });
  fireEvent.click(screen.getByRole('button', { name: /Hindi Cinema/ }));
  fireEvent.click(await screen.findByRole('button', { name: 'Show popular movies' }));
  await screen.findByRole('heading', { name: film.title });
  expect(screen.getByRole('heading', { name: 'Popular movies' })).toHaveFocus();
  expect(screen.queryByRole('list', { name: 'Applied filters' })).not.toBeInTheDocument();
});

test('puts long descriptions behind a native disclosure without hiding favorites', async () => {
  render(<App tmdbUrl={endpoint} />);
  await screen.findByRole('heading', { name: film.title });
  const card = screen.getByRole('article');
  const summary = within(card).getByText('Synopsis', { selector: 'summary' });
  const disclosure = summary.closest('details');
  expect(disclosure).not.toHaveAttribute('open');
  fireEvent.click(summary);
  expect(disclosure).toHaveAttribute('open');
  expect(within(card).getByRole('button', { name: 'Like TMDB test film (2014)' })).toBeVisible();
});

test('persists a separate watchlist and restores focus when a saved movie is removed', async () => {
  const { unmount } = render(<App tmdbUrl={endpoint} />);
  const add = await screen.findByRole('button', { name: 'Watchlist for TMDB test film (2014)' });
  fireEvent.click(add);
  expect(add).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByRole('button', { name: 'Like TMDB test film (2014)' })).toHaveAttribute('aria-pressed', 'false');
  expect(window.localStorage.getItem(TMDB_LIKES_KEY)).toBeNull();
  expect(window.localStorage.getItem(WATCHLIST_KEY)).toContain('TMDB test film');
  unmount();
  render(<App tmdbUrl={endpoint} />);
  await screen.findByRole('button', { name: 'Watchlist for TMDB test film (2014)' });
  expect(screen.getByRole('link', { name: 'Watchlist (1)' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Remove TMDB test film from watchlist' }));
  expect(screen.getByRole('heading', { name: 'Your watchlist' })).toHaveFocus();
  expect(window.localStorage.getItem(WATCHLIST_KEY)).toBeNull();
});

test('loads India provider groups only when a movie’s availability is opened', async () => {
  const link = 'https://www.themoviedb.org/movie/12/watch?locale=IN';
  (global.fetch as jest.Mock).mockResolvedValueOnce(success()).mockResolvedValueOnce({
    ok: true, json: async () => ({ providers: { flatrate: ['Streaming service'], rent: ['Rental service'] }, link }),
  });
  render(<App tmdbUrl={endpoint} />);
  const button = await screen.findByRole('button', { name: 'Where to watch TMDB test film' });
  expect(global.fetch).toHaveBeenCalledTimes(1);
  fireEvent.click(button);
  expect(await screen.findByText('Streaming service')).toBeInTheDocument();
  expect(screen.getByText('Rent')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'View provider links on TMDB' })).toHaveAttribute('href', link);
  expect(global.fetch).toHaveBeenLastCalledWith(endpoint + '/12/providers?region=IN', expect.objectContaining({ credentials: 'omit' }));
});

test('still offers India JustWatch lookup without the deployed provider endpoint', async () => {
  (global.fetch as jest.Mock).mockResolvedValueOnce(success()).mockResolvedValueOnce({ ok: false, status: 404 });
  render(<App tmdbUrl={endpoint} />);
  fireEvent.click(await screen.findByRole('button', { name: 'Where to watch TMDB test film' }));
  expect(await screen.findByText('See which services stream, rent, or sell this title.')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Check on JustWatch' })).toHaveAttribute('href', 'https://www.justwatch.com/in/search?q=TMDB+test+film');
});
