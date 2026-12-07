import React from 'react';

export const YEAR_MIN = 1888;
export const YEAR_MAX = new Date().getFullYear() + 1;
export const onlineYears = Array.from({ length: YEAR_MAX - YEAR_MIN + 1 }, (_, i) => YEAR_MAX - i);

export function YearField({ id, value, years, onChange }: {
  id: string; value: string; years: readonly number[]; onChange: (year: string) => void;
}) {
  return (
    <div className="movie-field movie-year">
      <label htmlFor={id}>Release year</label>
      <div className="select-wrap">
        <select id={id} value={value} onChange={event => onChange(event.target.value)}>
          <option value="">All years</option>
          {years.map(year => <option key={year} value={year}>{year}</option>)}
        </select>
      </div>
    </div>
  );
}
