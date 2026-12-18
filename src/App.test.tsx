import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import App from './App';
import { LIKES_KEY } from './recommendations';

beforeEach(() => window.localStorage.clear());

test('shows a labeled demo and movies grouped by year', () => {
  render(<App />);
  expect(screen.getByRole('heading', { name: 'MovieFlix' })).toBeInTheDocument();
  expect(screen.getByText(/demo catalogue/i)).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: '2012' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: '2014' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Interstellar' })).toBeInTheDocument();
});

test('filters by genre and resets to all titles', () => {
  render(<App />);
  const animation = screen.getByRole('button', { name: 'Animation' });
  fireEvent.click(animation);
  expect(animation).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByRole('heading', { name: 'Brave' })).toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: 'Interstellar' })).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'All' }));
  expect(screen.getByRole('heading', { name: 'Interstellar' })).toBeInTheDocument();
});

test('combines a case-insensitive title search with genre filters and clears both', () => {
  render(<App />);
  const search = screen.getByRole('searchbox', { name: 'Search by title' });
  fireEvent.change(search, { target: { value: '  interstellar  ' } });
  expect(screen.getByRole('status')).toHaveTextContent('1 of 60 titles');
  expect(screen.getByRole('heading', { name: 'Interstellar' })).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Animation' }));
  expect(screen.getByRole('heading', { name: 'No matching films' })).toBeInTheDocument();
  expect(screen.getByRole('status')).toHaveTextContent('0 of 60 titles');

  fireEvent.click(screen.getByRole('button', { name: 'Clear search and filters' }));
  expect(search).toHaveValue('');
  expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByRole('status')).toHaveTextContent('60 of 60 titles');
});

test('filters by year and keeps the search and clear controls in sync', () => {
  render(<App />);
  const year = screen.getByRole('combobox', { name: 'Release year' });
  fireEvent.change(year, { target: { value: '2024' } });
  expect(screen.getByRole('heading', { name: 'Laapataa Ladies' })).toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: 'Interstellar' })).not.toBeInTheDocument();
  expect(screen.getByRole('status')).toHaveTextContent('2 of 60 titles');
  fireEvent.click(screen.getByRole('button', { name: 'Clear search and filters' }));
  expect(year).toHaveValue('');
  expect(screen.getByRole('status')).toHaveTextContent('60 of 60 titles');
});

test('creates explained genre picks, remembers likes, and clears them', () => {
  const { unmount } = render(<App />);
  const panel = screen.getByRole('region', { name: 'For you' });
  expect(within(panel).getByText(/like your first film/i)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Like Interstellar' }));
  const picks = within(panel).getAllByRole('article');
  expect(picks).toHaveLength(3);
  expect(within(picks[0]).getByText(/because you liked Interstellar/i)).toBeInTheDocument();
  expect(within(panel).queryByRole('heading', { name: 'Interstellar' })).not.toBeInTheDocument();
  expect(window.localStorage.getItem(LIKES_KEY)).toContain('2014:Interstellar');
  unmount();
  render(<App />);
  expect(screen.getByRole('button', { name: 'Like Interstellar' })).toHaveAttribute('aria-pressed', 'true');
  fireEvent.click(screen.getByRole('button', { name: 'Reset likes' }));
  expect(screen.getByText(/like your first film/i)).toBeInTheDocument();
  expect(window.localStorage.getItem(LIKES_KEY)).toBeNull();
});

test('ignores malformed stored preferences', () => {
  window.localStorage.setItem(LIKES_KEY, '{broken');
  render(<App />);
  expect(screen.getByText(/like your first film/i)).toBeInTheDocument();
});

test('TMDB mode sends the selected year and falls back if a request fails', async () => {
  const previous = global.fetch;
  const fixture = { movies: [{ id: 12, title: 'TMDB test film', year: 2014, overview: 'Synopsis', poster: null, genreIds: [], language: 'en' }], page: 1, pages: 1 };
  const request = jest.fn()
    .mockResolvedValueOnce({ ok: true, json: async () => fixture })
    .mockResolvedValueOnce({ ok: true, json: async () => fixture })
    .mockRejectedValueOnce(new Error('offline'));
  global.fetch = request;
  try {
    render(<App tmdbUrl="https://worker.example/api/movies" />);
    fireEvent.click(screen.getByRole('button', { name: 'Explore TMDB' }));
    expect(await screen.findByRole('heading', { name: 'TMDB test film' })).toBeInTheDocument();
    fireEvent.change(screen.getByRole('combobox', { name: 'Release year' }), { target: { value: '2014' } });
    fireEvent.click(screen.getByRole('button', { name: 'Apply filters' }));
    expect(await screen.findByRole('heading', { name: 'TMDB test film' })).toBeInTheDocument();
    expect(new URL(request.mock.calls[1][0]).searchParams.get('year')).toBe('2014');
    fireEvent.click(screen.getByRole('button', { name: 'Apply filters' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Browse offline' }));
    expect(screen.getByRole('heading', { name: 'Interstellar' })).toBeInTheDocument();
  } finally { global.fetch = previous; }
});

test('combines the TMDB genre and rating filters and labels the score', async () => {
  const previous = global.fetch;
  const fixture = { movies: [{ id: 12, title: 'Thriller fixture', year: 2014, overview: 'Synopsis', poster: null, genreIds: [53], language: 'en', rating: 8.2, votes: 94 }], page: 1, pages: 1 };
  const request = jest.fn().mockResolvedValue({ ok: true, json: async () => fixture });
  global.fetch = request;
  try {
    render(<App tmdbUrl="https://worker.example/api/movies" />);
    fireEvent.click(screen.getByRole('button', { name: 'Explore TMDB' }));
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

test('keeps TMDB likes across searches and reloads, independent of curated likes', async () => {
  const previous = global.fetch;
  const movie = { id: 12, title: 'Interstellar', year: 2014, overview: '', poster: null, genreIds: [], language: 'en' };
  global.fetch = jest.fn()
    .mockResolvedValueOnce({ ok: true, json: async () => ({ movies: [movie], page: 1, pages: 1 }) })
    .mockResolvedValueOnce({ ok: true, json: async () => ({ movies: [{ ...movie, id: 13, title: 'Another TMDB Film' }], page: 1, pages: 1 }) })
    .mockResolvedValueOnce({ ok: true, json: async () => ({ movies: [movie], page: 1, pages: 1 }) });
  try {
    const { unmount } = render(<App tmdbUrl="https://worker.example/api/movies" />);
    fireEvent.click(screen.getByRole('button', { name: 'Like Interstellar' }));
    fireEvent.click(screen.getByRole('button', { name: 'Explore TMDB' }));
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
    expect(screen.getByRole('button', { name: 'Like Interstellar' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Explore TMDB' }));
    expect(await screen.findByRole('button', { name: 'Like Interstellar (2014)' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', remove));
    expect(screen.getByRole('button', { name: 'Like Interstellar (2014)' })).toHaveAttribute('aria-pressed', 'false');
    expect(window.localStorage.getItem(LIKES_KEY)).toContain('2014:Interstellar');
  } finally { global.fetch = previous; }
});

test('a shared TMDB URL opens online only when the endpoint is valid', async () => {
  const fetchBefore = global.fetch;
  const urlBefore = window.location.href;
  global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => ({ movies: [], page: 1, pages: 1 }) });
  try {
    window.history.replaceState(null, '', '?view=tmdb#browse-title');
    const { unmount } = render(<App tmdbUrl="https://worker.example/api/movies" />);
    expect(screen.getByRole('button', { name: 'Explore TMDB' })).toHaveAttribute('aria-pressed', 'true');
    expect(await screen.findByText('No matching films')).toBeInTheDocument();
    expect(window.location.search).toBe('?view=tmdb');
    expect(window.location.hash).toBe('#browse-title');
    unmount();
    render(<App tmdbUrl="invalid" />);
    expect(screen.getByRole('heading', { name: 'Find a film' })).toBeInTheDocument();
    expect(global.fetch).toHaveBeenCalledTimes(1);
  } finally {
    global.fetch = fetchBefore;
    window.history.replaceState(null, '', urlBefore);
  }
});

test('moves focus to the nearest remaining saved-film control, then Explore TMDB', () => {
  window.localStorage.setItem('movieflix.tmdb-likes.v1', JSON.stringify([
    { id: 1, title: 'One', year: null },
    { id: 2, title: 'Two', year: null },
    { id: 3, title: 'Three', year: null },
  ]));
  render(<App tmdbUrl="https://worker.example/api/movies" />);
  const one = screen.getByRole('button', { name: 'Remove TMDB like for One' });
  const two = screen.getByRole('button', { name: 'Remove TMDB like for Two' });
  const three = screen.getByRole('button', { name: 'Remove TMDB like for Three' });
  two.focus();
  fireEvent.click(two);
  expect(three).toHaveFocus();
  fireEvent.click(three);
  expect(one).toHaveFocus();
  fireEvent.click(one);
  expect(screen.getByRole('button', { name: 'Explore TMDB' })).toHaveFocus();
});
