import React, { useEffect, useId, useState } from 'react';
import type { TmdbLike } from './tmdbLikes';

const categories = [
  ['flatrate', 'Stream with subscription'], ['free', 'Watch free'], ['ads', 'Free with ads'],
  ['rent', 'Rent'], ['buy', 'Buy'],
] as const;
type Category = typeof categories[number][0];
type Availability = { providers: Partial<Record<Category, string[]>>; link: string | null };

function ProviderOptions({ endpoint, film }: { endpoint: string; film: TmdbLike }) {
  const [data, setData] = useState<Availability | null>(null);
  const [availabilityMode, setAvailabilityMode] = useState<'checking' | 'external' | 'error' | 'ready'>(endpoint ? 'checking' : 'external');
  const searchUrl = new URL('https://www.justwatch.com/in/search');
  searchUrl.searchParams.set('q', film.title);
  useEffect(() => {
    if (!endpoint) return;
    const controller = new AbortController();
    const url = new URL(endpoint);
    url.pathname = url.pathname.replace(/\/$/, '') + '/' + film.id + '/providers';
    url.search = 'region=IN';
    fetch(url.href, { signal: controller.signal, credentials: 'omit' })
      .then(response => {
        if (response.status === 404) return null;
        if (!response.ok) throw new Error('Unavailable');
        return response.json();
      })
      .then((result: Availability | null) => {
        if (controller.signal.aborted) return;
        if (!result) { setAvailabilityMode('external'); return; }
        if (!result.providers || typeof result.providers !== 'object') throw new Error('Unavailable');
        setData(result);
        setAvailabilityMode('ready');
      })
      .catch(() => { if (!controller.signal.aborted) setAvailabilityMode('error'); });
    return () => controller.abort();
  }, [endpoint, film.id]);

  const groups = categories.filter(([key]) => Array.isArray(data?.providers[key]) && !!data?.providers[key]?.length);
  return <div className="provider-panel">
    <p className="eyebrow">AVAILABILITY IN INDIA</p>
    {availabilityMode === 'checking' && <p role="status">Checking availability…</p>}
    {availabilityMode === 'external' && <p>See which services stream, rent, or sell this title.</p>}
    {availabilityMode === 'error' && <p role="status">Check JustWatch for current streaming, rental, and purchase options.</p>}
    {data && (groups.length ? (
      <dl className="provider-groups">
        {groups.map(([key, label]) => <React.Fragment key={key}>
          <dt>{label}</dt><dd>{data.providers[key]?.join(', ')}</dd>
        </React.Fragment>)}
      </dl>
    ) : <p role="status">No providers are listed for India. Availability can change.</p>)}
    {data?.link && <a href={data.link}>View provider links on TMDB</a>}
    <a href={searchUrl.href}>Check on JustWatch</a>
    <small>Availability data by JustWatch.</small>
  </div>;
}

export function WatchProviders({ endpoint, film }: { endpoint: string; film: TmdbLike }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return <div className="movie-providers">
    <button type="button" className="tab" aria-expanded={open} aria-controls={id}
      onClick={() => setOpen(value => !value)}>
      Where to watch<span className="visually-hidden"> {film.title}</span>
    </button>
    <div id={id} hidden={!open}>{open && <ProviderOptions endpoint={endpoint} film={film} />}</div>
  </div>;
}
