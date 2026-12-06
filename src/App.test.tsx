import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import App from './App';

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
  expect(screen.getByRole('status')).toHaveTextContent('1 of 10 titles');
  expect(screen.getByRole('heading', { name: 'Interstellar' })).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Animation' }));
  expect(screen.getByRole('heading', { name: 'No matching films' })).toBeInTheDocument();
  expect(screen.getByRole('status')).toHaveTextContent('0 of 10 titles');

  fireEvent.click(screen.getByRole('button', { name: 'Clear search and filters' }));
  expect(search).toHaveValue('');
  expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByRole('status')).toHaveTextContent('10 of 10 titles');
});
