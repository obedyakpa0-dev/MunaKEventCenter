'use client';

import { useEffect, useState } from 'react';
import { apiRequest } from '../lib/supabase';

export default function EventsPreview() {
  const [events, setEvents] = useState(null);
  useEffect(() => {
    let active = true;
    apiRequest('/api/events').then((result) => { if (active) setEvents(result.events || []); }).catch(() => { if (active) setEvents([]); });
    return () => { active = false; };
  }, []);
  return <section className="events section section-soft" data-reveal><div className="section-head"><div><p className="eyebrow"><span /> Events hosted</p><h2>Gather for <em>what matters.</em></h2></div><p>Published events and ticket details from MunaK Event Centre.</p></div><div className="event-cards">{events === null ? <p>Loading events…</p> : events.length ? events.map((event) => <a href={`/events/${event.id}`} className="event-card" key={event.id}><span>{new Date(`${event.event_date}T12:00:00`).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }).toUpperCase()} · {event.spaces?.name || 'MUNAK'}</span><b>{event.title}</b><span className="card-arrow">↗</span></a>) : <p>No public events announced yet. Check back soon or <a href="/booking">ask the venue about your plans ↗</a></p>}</div></section>;
}
