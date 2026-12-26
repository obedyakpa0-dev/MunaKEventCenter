'use client';

import { useEffect, useState } from 'react';
import { apiRequest } from '../lib/supabase';
import { Feedback, LoadingState } from '../feedback';

export default function EventsPreview() {
  const [events, setEvents] = useState(null);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    setEvents(null); setError('');
    apiRequest('/api/events').then((result) => {
      if (!Array.isArray(result.events)) throw new Error('Event listings returned an invalid response.');
      if (active) setEvents(result.events);
    }).catch((reason) => { if (active) { setEvents([]); setError(reason.message || 'Event listings are temporarily unavailable.'); } });
    return () => { active = false; };
  }, [retry]);
  return <section className="events section section-soft" data-reveal><div className="section-head"><div><p className="eyebrow"><span /> Events hosted</p><h2>Gather for <em>what matters.</em></h2></div><p>Published events and ticket details from MunaK Event Centre.</p></div><div className="event-cards">{events === null ? <LoadingState label="Loading events…" /> : error ? <div className="event-feed-error"><Feedback type="error" message={`Event listings are temporarily unavailable: ${error}`} /><button type="button" className="button button-outline" onClick={() => setRetry((value) => value + 1)}>Retry event listings</button></div> : events.length ? events.map((event) => <a href={`/events/${event.id}`} className="event-card" key={event.id}><span>{new Date(`${event.event_date}T12:00:00`).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }).toUpperCase()} · {event.spaces?.name || 'MUNAK'}</span><b>{event.title}</b><span className="card-arrow">↗</span></a>) : <p>No public events announced yet. Check back soon or <a href="/booking">ask the venue about your plans ↗</a></p>}</div></section>;
}
