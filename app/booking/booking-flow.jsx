'use client';

import { useEffect, useMemo, useState } from 'react';
import { apiRequest, getSupabase } from '../lib/supabase';
import Plan from '../plan/plan-tool';

const money = (amount) => `GH₵ ${Number(amount || 0).toLocaleString()}`;
const dateText = (value) => value ? new Date(`${value}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Choose a date';
const titleStatus = (value) => value ? value[0].toUpperCase() + value.slice(1) : '';
function Badge({ children }) { return <span className={`status-pill ${String(children).toLowerCase().replaceAll(' ', '-')}`}>{children}</span>; }
function useSession() {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let alive = true;
    let subscription;
    try {
      const supabase = getSupabase();
      supabase.auth.getSession().then(({ data }) => { if (alive) { setUser(data.session?.user || null); setReady(true); } }).catch(() => { if (alive) setReady(true); });
      ({ data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => { if (alive) setUser(session?.user || null); }));
    } catch { setReady(true); }
    return () => { alive = false; subscription?.unsubscribe(); };
  }, []);
  return { user, ready };
}
function AuthForm({ admin = false, onDone }) {
  const [mode, setMode] = useState('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault(); setBusy(true); setNotice('');
    try {
      const auth = getSupabase().auth;
      const result = mode === 'signup'
        ? await auth.signUp({ email: email.trim(), password, options: { data: { full_name: name.trim() }, emailRedirectTo: `${location.origin}/booking` } })
        : await auth.signInWithPassword({ email: email.trim(), password });
      if (result.error) throw result.error;
      if (mode === 'signup' && !result.data.session) setNotice('Check your email to confirm your account, then sign in here.');
      else { setNotice(admin ? 'Signed in. Loading venue workspace…' : `Welcome, ${result.data.user.user_metadata?.full_name || result.data.user.email}.`); onDone?.(); }
    } catch (error) { setNotice(error.message || 'Sign in failed.'); }
    finally { setBusy(false); }
  }
  return <form className="panel form" onSubmit={submit}>
    <p className="eyebrow">{admin ? 'Venue management' : 'Customer account'}</p>
    <h2>{mode === 'signin' ? 'Sign in to ' : 'Create your '}<em>{admin ? 'the workspace.' : 'your account.'}</em></h2>
    {mode === 'signup' && <label>Your name<input autoComplete="name" required value={name} onChange={(e) => setName(e.target.value)} /></label>}
    <label>Email address<input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
    <label>Password<input type="password" autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} minLength="8" required value={password} onChange={(e) => setPassword(e.target.value)} /></label>
    <button className="button button-dark" disabled={busy}>{busy ? 'Please wait…' : mode === 'signin' ? 'Sign in ↗' : 'Create account ↗'}</button>
    {!admin && <button type="button" className="text-button" onClick={() => { setMode(mode === 'signin' ? 'signup' : 'signin'); setNotice(''); }}>{mode === 'signin' ? 'New here? Create an account' : 'Already have an account? Sign in'}</button>}
    {notice && <p className="notice" role="status">{notice}</p>}
  </form>;
}

function mapBooking(row) {
  const amountPaid = row.payments?.reduce((sum, payment) => sum + Number(payment.amount || 0), 0) || 0;
  return { id: row.id, reference: row.reference, customer: row.profiles?.full_name || row.profiles?.email || 'Customer', email: row.profiles?.email || '', type: row.event_type, guests: row.guest_count, date: row.event_date, space: row.spaces?.name || row.spaces?.[0]?.name || 'Venue space', status: titleStatus(row.status), paymentStatus: amountPaid >= Number(row.total_amount || 0) && Number(row.total_amount || 0) > 0 ? 'Paid' : amountPaid ? 'Part paid' : 'Unpaid', total: Number(row.total_amount || 0), paid: amountPaid, blueprint: row.blueprint_notes, created: row.created_at?.slice(0, 10) };
}

export function BookingApp() {
  const { user, ready } = useSession();
  const [spaces, setSpaces] = useState([]), [bookings, setBookings] = useState([]), [tickets, setTickets] = useState([]);
  const [tab, setTab] = useState('overview'), [message, setMessage] = useState(''), [busy, setBusy] = useState(false);
  const [selectedSpace, setSelectedSpace] = useState(''), [selectedDate, setSelectedDate] = useState(''), [eventType, setEventType] = useState('Wedding reception'), [guestCount, setGuestCount] = useState('80'), [blueprint, setBlueprint] = useState('');
  const [suggestion, setSuggestion] = useState(false);
  async function load() {
    try {
      const params = new URLSearchParams(location.search);
      if (params.has('eventType') || params.has('type')) { setEventType(params.get('eventType') || params.get('type')); setGuestCount(params.get('guests') || '80'); setSelectedDate(params.get('date') || ''); setBlueprint(params.get('message') || ''); setTab('book a space'); }
      if (location.hash === '#blueprint') setTab('book a space');
      const spaceResult = await apiRequest('/api/spaces'); setSpaces(spaceResult.spaces || []);
      if (!selectedSpace && spaceResult.spaces?.[0]) setSelectedSpace(spaceResult.spaces[0].id);
      if (user) {
        const [bookingResult, ticketResult] = await Promise.all([apiRequest('/api/bookings'), apiRequest('/api/my/tickets')]);
        setBookings((bookingResult.bookings || []).map(mapBooking)); setTickets(ticketResult.tickets || []);
      } else { setBookings([]); setTickets([]); }
    } catch (error) { setMessage(error.message); }
  }
  useEffect(() => { if (ready) load(); }, [ready, user?.id]);
  async function signOut() { await getSupabase().auth.signOut(); setMessage('You are signed out.'); }
  async function book(event) {
    event.preventDefault(); setBusy(true); setMessage('');
    try {
      const result = await apiRequest('/api/bookings', { method: 'POST', body: JSON.stringify({ spaceId: selectedSpace, eventType, eventDate: selectedDate, guestCount: Number(guestCount), blueprintNotes: blueprint }) });
      setMessage(`Booking request ${result.booking.reference} created. It is awaiting venue approval.`); setTab('overview'); await load();
    } catch (error) { setMessage(error.message); } finally { setBusy(false); }
  }
  async function cancel(id) {
    try { await apiRequest(`/api/bookings/${id}/cancel`, { method: 'PATCH' }); setMessage('Booking cancelled.'); await load(); } catch (error) { setMessage(error.message); }
  }
  async function sendSuggestion(event) {
    event.preventDefault(); const form = new FormData(event.currentTarget);
    try { await apiRequest('/api/event-requests', { method: 'POST', body: JSON.stringify({ bookingId: bookings.find((item) => item.status === 'Confirmed').id, title: form.get('title'), eventDate: form.get('date'), description: form.get('description') }) }); setMessage('Your event suggestion was sent to venue management.'); setSuggestion(false); }
    catch (error) { setMessage(error.message); }
  }
  if (!ready) return <section className="section">Loading account…</section>;
  if (!user) return <section className="portal-columns"><AuthForm /><div className="panel"><p className="eyebrow">Find a space</p><h2>Start a <em>booking.</em></h2><p>Sign in to request a space, follow its status, and keep your tickets together.</p></div></section>;
  const confirmed = bookings.filter((item) => item.status === 'Confirmed');
  return <section className="section booking-app">
    <div className="app-heading"><div><p className="eyebrow">Customer portal</p><h1>Your plans,<br /><em>in one place.</em></h1></div><div className="account-actions"><span>{user.user_metadata?.full_name || user.email}</span><button className="button button-outline" onClick={signOut}>Log out</button></div></div>
    {message && <p className="notice" role="status">{message}</p>}
    <div className="portal-tabs">{['overview', 'book a space', 'tickets'].map((value) => <button className={tab === value ? 'active' : ''} onClick={() => setTab(value)} key={value}>{value}</button>)}</div>
    {tab === 'overview' && <><div className="portal-summary"><div><span>Bookings</span><b>{bookings.length}</b></div><div><span>Confirmed</span><b>{confirmed.length}</b></div><div><span>Payments</span><b>{money(bookings.reduce((sum, item) => sum + item.paid, 0))}</b></div></div><div className="booking-list"><h2>Booking <em>history</em></h2>{bookings.length ? bookings.map((item) => <article className="booking-row" key={item.id}><div><b>{item.type}</b><p>{item.space} · {dateText(item.date)} · {item.guests} guests</p><small>{item.reference}</small>{item.blueprint && <small>Layout: {item.blueprint}</small>}</div><div><Badge>{item.status}</Badge><p>Payment: {item.paymentStatus}</p>{item.total > 0 && <small>{money(item.paid)} paid of {money(item.total)}</small>}</div><div className="row-actions">{['Pending', 'Confirmed'].includes(item.status) && <button className="text-button" onClick={() => cancel(item.id)}>Cancel {item.status === 'Pending' ? 'request' : 'booking'}</button>}</div></article>) : <p>No bookings yet. Choose a space to begin.</p>}</div></>}
    {tab === 'book a space' && <form className="panel form" onSubmit={book}><p className="eyebrow">Availability calendar</p><h2>Choose your <em>space.</em></h2><div className="form-grid"><label>Event type<select value={eventType} onChange={(e) => setEventType(e.target.value)}>{['Wedding reception', 'Birthday celebration', 'Family gathering', 'Conference', 'Other event', 'Baby shower', 'Naming ceremony', 'Engagement', 'Anniversary', 'Corporate event', 'Private gathering'].map((value) => <option key={value}>{value}</option>)}</select></label><label>Space<select value={selectedSpace} onChange={(e) => setSelectedSpace(e.target.value)} required>{spaces.map((space) => <option value={space.id} key={space.id}>{space.name} · up to {space.capacity}</option>)}</select></label><label>Preferred date<input type="date" min={new Date().toISOString().slice(0, 10)} value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} required /></label><label>Guests<input type="number" min="1" value={guestCount} onChange={(e) => setGuestCount(e.target.value)} required /></label></div><div className="space-cards">{spaces.map((space) => <article key={space.id}><b>{space.name}</b><p>{space.description}</p><small>Capacity: {space.capacity}</small></article>)}</div><details className="blueprint-step" id="blueprint"><summary>Optional: plan your event layout</summary><Plan /></details><label>Blueprint notes<textarea value={blueprint} onChange={(e) => setBlueprint(e.target.value)} /></label><p className="muted-copy">A request becomes confirmed only after venue approval. Prices and payment requests are set by management.</p><button className="button button-dark" disabled={busy}>{busy ? 'Sending…' : 'Request this space ↗'}</button></form>}
    {tab === 'tickets' && <><div className="panel"><p className="eyebrow">Your tickets</p><h2>Events you can <em>attend.</em></h2>{tickets.length ? tickets.map((ticket) => <p key={ticket.id}><a href={`/ticket/${ticket.id}`}><b>{ticket.events?.title}</b> · {ticket.ticket_code} ↗</a></p>) : <p>Tickets connected to your account will appear here.</p>}</div>{confirmed.length > 0 && <div className="panel"><h2>Suggest a venue <em>event.</em></h2>{suggestion ? <form className="form form-grid" onSubmit={sendSuggestion}><label>Event title<input name="title" required /></label><label>Date<input name="date" type="date" required /></label><label className="full">Description<textarea name="description" required /></label><button className="button button-dark">Send event suggestion ↗</button></form> : <button className="button button-outline" onClick={() => setSuggestion(true)}>Suggest an event</button>}</div>}</>}
  </section>;
}

export function AdminApp() {
  const { user, ready } = useSession();
  const [data, setData] = useState(null), [tab, setTab] = useState('overview'), [notice, setNotice] = useState('');
  async function load() {
    try { const result = await apiRequest('/api/admin/dashboard'); setData(result); }
    catch (error) { setData(null); setNotice(error.message); }
  }
  useEffect(() => { if (ready && user) load(); else if (ready) setData(null); }, [ready, user?.id]);
  async function signOut() { await getSupabase().auth.signOut(); setData(null); }
  async function updateStatus(id, status) {
    try { await apiRequest(`/api/admin/bookings/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status: status.toLowerCase() }) }); setNotice(`Booking ${id} ${status.toLowerCase()}.`); await load(); }
    catch (error) { setNotice(error.message); }
  }
  async function saveAvailability(event) {
    event.preventDefault(); const form = new FormData(event.currentTarget);
    try { await apiRequest('/api/admin/availability', { method: 'PUT', body: JSON.stringify({ spaceId: form.get('space'), date: form.get('date'), isAvailable: form.get('state') === 'open' }) }); setNotice('Availability saved.'); await load(); }
    catch (error) { setNotice(error.message); }
  }
  async function recordPayment(event) {
    event.preventDefault(); const formElement = event.currentTarget; const form = new FormData(formElement);
    try { await apiRequest('/api/admin/payments', { method: 'POST', body: JSON.stringify({ bookingId: form.get('booking'), amount: Number(form.get('amount')), method: form.get('method'), note: form.get('note') }) }); setNotice('Payment recorded.'); formElement.reset(); await load(); }
    catch (error) { setNotice(error.message); }
  }
  async function createEvent(event) {
    event.preventDefault(); const formElement = event.currentTarget; const form = new FormData(formElement);
    try {
      const ticketTypes = [{ name: 'General entry', price: Number(form.get('price') || 0), capacity: Number(form.get('limit') || 100) }];
      if (Number(form.get('hostLimit')) > 0) ticketTypes.push({ name: 'Hosted entry', price: Number(form.get('hostPrice') || 0), capacity: Number(form.get('hostLimit')) });
      await apiRequest('/api/admin/events', { method: 'POST', body: JSON.stringify({ title: form.get('title'), eventDate: form.get('date'), spaceId: form.get('space'), description: form.get('description'), isPublic: form.get('public') === 'on', ticketTypes }) });
      setNotice('Event created.'); formElement.reset(); setTab('events'); await load();
    } catch (error) { setNotice(error.message); }
  }
  async function reviewRequest(id, status) {
    try { await apiRequest(`/api/admin/event-requests/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }); setNotice(`Event request ${status}.`); await load(); }
    catch (error) { setNotice(error.message); }
  }
  if (!ready) return <section className="section">Loading account…</section>;
  if (!user) return <section className="section admin-login"><h1>Admin <em>sign in.</em></h1><AuthForm admin /></section>;
  if (!data) return <section className="section admin-login"><p className="notice" role="status">{notice || 'Loading venue workspace…'}</p><button className="button button-outline" onClick={signOut}>Log out</button></section>;
  const payments = data.payments || [], spaces = data.spaces || [], events = data.events || [];
  const bookings = (data.bookings || []).map((row) => mapBooking({ ...row, payments: payments.filter((payment) => payment.booking_id === row.id) }));
  const pending = bookings.filter((booking) => booking.status === 'Pending');
  const received = payments.reduce((sum, payment) => sum + Number(payment.amount), 0);
  const outstanding = bookings.filter((booking) => booking.status === 'Confirmed').reduce((sum, booking) => sum + Math.max(0, booking.total - booking.paid), 0);
  const upcoming = bookings.filter((booking) => booking.status === 'Confirmed').length + events.filter((event) => event.is_public).length;
  const tabs = ['overview', 'bookings', 'calendar', 'availability', 'payments', 'events', 'enquiries', 'check-in'];
  return <section className="section admin-app"><div className="app-heading"><div><p className="eyebrow">Venue management</p><h1>Good day,<br /><em>{user.user_metadata?.full_name || 'manager'}.</em></h1></div><button className="button button-outline" onClick={signOut}>Log out</button></div>{notice && <p className="notice" role="status">{notice}</p>}<div className="portal-tabs">{tabs.map((value) => <button className={tab === value ? 'active' : ''} onClick={() => setTab(value)} key={value}>{value}</button>)}</div>
    {tab === 'overview' && <><div className="portal-summary"><div><span>New requests</span><b>{pending.length}</b></div><div><span>Upcoming events</span><b>{upcoming}</b></div><div><span>Received</span><b>{money(received)}</b></div><div><span>Outstanding</span><b>{money(outstanding)}</b></div></div><h2>Latest <em>requests</em></h2><BookingTable rows={pending.slice(0, 4)} onStatus={updateStatus} /></>}
    {tab === 'bookings' && <><h2>Booking <em>requests</em></h2><BookingTable rows={bookings} onStatus={updateStatus} /></>}
    {tab === 'calendar' && <Calendar bookings={bookings} events={events.map((event) => ({ title: event.title, date: event.event_date, space: event.spaces?.name }))} />}
    {tab === 'availability' && <div className="panel"><h2>Manage <em>availability</em></h2><form className="form form-grid" onSubmit={saveAvailability}><label>Space<select name="space">{spaces.map((space) => <option key={space.id} value={space.id}>{space.name}</option>)}</select></label><label>Date<input type="date" name="date" required /></label><label>Set as<select name="state"><option value="closed">Unavailable</option><option value="open">Available</option></select></label><button className="button button-dark">Save date ↗</button></form><p className="muted-copy">Pending and confirmed bookings stay blocked even if marked available.</p></div>}
    {tab === 'payments' && <div className="panel"><h2>Record a <em>payment</em></h2><form className="form form-grid" onSubmit={recordPayment}><label>Booking<select name="booking" required>{bookings.filter((booking) => booking.status === 'Confirmed').map((booking) => <option key={booking.id} value={booking.id}>{booking.reference} · {booking.customer}</option>)}</select></label><label>Amount (GH₵)<input name="amount" type="number" min="0.01" step="0.01" required /></label><label>Method<select name="method"><option>Cash</option><option>Bank transfer</option><option>Mobile money</option><option>Card terminal</option></select></label><label>Note<input name="note" /></label><button className="button button-dark">Record payment ↗</button></form><h3>Payment history</h3>{payments.map((payment) => <p className="payment-row" key={payment.id}><b>{bookings.find((booking) => booking.id === payment.booking_id)?.reference || payment.booking_id}</b> · {money(payment.amount)} · {payment.method} · {dateText(payment.paid_at?.slice(0, 10))}</p>)}</div>}
    {tab === 'events' && <><div className="panel"><h2>Create a venue <em>event</em></h2><form className="form form-grid" onSubmit={createEvent}><label>Event title<input name="title" required /></label><label>Date<input name="date" type="date" required /></label><label>Space<select name="space"><option value="">No space selected</option>{spaces.map((space) => <option key={space.id} value={space.id}>{space.name}</option>)}</select></label><label>General ticket price (GH₵)<input name="price" type="number" min="0" defaultValue="0" /></label><label>General ticket limit<input name="limit" type="number" min="1" defaultValue="100" /></label><label>Hosted ticket price (GH₵)<input name="hostPrice" type="number" min="0" defaultValue="150" /></label><label>Hosted ticket limit<input name="hostLimit" type="number" min="0" defaultValue="20" /></label><label className="full">Description<textarea name="description" required /></label><label><input type="checkbox" name="public" defaultChecked /> Publish event</label><button className="button button-dark">Create event ↗</button></form></div><h2>Customer <em>event requests</em></h2>{(data.eventRequests || []).map((request) => <p className="request-event-row" key={request.id}>{request.profiles?.full_name || request.profiles?.email} · {request.title} · {dateText(request.event_date)} · {titleStatus(request.status)} {request.status === 'pending' && <><button className="text-button" onClick={() => reviewRequest(request.id, 'approved')}>Approve & publish</button><button className="text-button" onClick={() => reviewRequest(request.id, 'rejected')}>Reject</button></>}</p>)}<EventCards events={events.map(eventView)} /></>}
    {tab === 'enquiries' && <div className="booking-list"><h2>Event <em>enquiries</em></h2>{(data.enquiries || []).map((enquiry) => <article className="booking-row" key={enquiry.id}><div><b>{enquiry.customer_name}</b><p>{enquiry.event_type} · {enquiry.guest_count || 'Guest count not supplied'} guests · {dateText(enquiry.event_date)}</p><small>{enquiry.phone} · {enquiry.email}</small>{enquiry.message && <small>{enquiry.message}</small>}</div><div><Badge>{titleStatus(enquiry.status)}</Badge></div></article>)}</div>}
    {tab === 'check-in' && <CheckIn />}
  </section>;
}

function BookingTable({ rows, onStatus }) { return <div className="table-wrap"><table><thead><tr><th>Customer / event</th><th>Space & date</th><th>Status</th><th>Payment</th><th>Action</th></tr></thead><tbody>{rows.map((item) => <tr key={item.id}><td><b>{item.customer}</b><small>{item.type} · {item.guests} guests · {item.reference}</small>{item.blueprint && <small>Layout: {item.blueprint}</small>}</td><td>{item.space}<small>{dateText(item.date)}</small></td><td><Badge>{item.status}</Badge></td><td>{item.paymentStatus}{item.total > 0 && <small>{money(item.paid)} / {money(item.total)}</small>}</td><td>{item.status === 'Pending' && <div className="inline-actions"><button onClick={() => onStatus(item.id, 'Confirmed')}>Approve</button><button onClick={() => onStatus(item.id, 'Rejected')}>Reject</button></div>}</td></tr>)}</tbody></table></div>; }
function Calendar({ bookings, events }) {
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const days = useMemo(() => { const [year, number] = month.split('-').map(Number); const count = new Date(year, number, 0).getDate(); const first = new Date(year, number - 1, 1).getDay(); return [...Array(first).fill(null), ...Array.from({ length: count }, (_, index) => `${month}-${String(index + 1).padStart(2, '0')}`)]; }, [month]);
  function shift(delta) { const date = new Date(`${month}-01T12:00:00`); date.setMonth(date.getMonth() + delta); setMonth(date.toISOString().slice(0, 7)); }
  return <div className="panel"><div className="calendar-head"><button onClick={() => shift(-1)}>←</button><h2>{new Date(`${month}-01T12:00:00`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</h2><button onClick={() => shift(1)}>→</button></div><div className="calendar-grid">{['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => <b key={day}>{day}</b>)}{days.map((day, index) => <div key={day || `blank-${index}`} className={!day ? 'blank' : bookings.some((booking) => booking.date === day && ['Pending', 'Confirmed'].includes(booking.status)) ? 'booked' : ''}>{day && <><strong>{Number(day.slice(-2))}</strong>{bookings.filter((booking) => booking.date === day).map((booking) => <small key={booking.id}>{booking.space} · {booking.status}</small>)}{events.filter((event) => event.date === day).map((event, i) => <small key={`${event.title}-${i}`}>{event.title}</small>)}</>}</div>)}</div></div>;
}
function eventView(event) { return { id: event.id, title: event.title, date: event.event_date, space: event.spaces?.name || 'Venue', description: event.description, public: event.is_public, tickets: event.ticket_types || [] }; }
function EventCards({ events }) { const [copied, setCopied] = useState(''); return <div className="event-demo-grid">{events.map((event) => <article className="panel" key={event.id}><p className="eyebrow">{dateText(event.event_date)} · {event.spaces?.name || 'Venue'} · {event.is_public ? 'Public' : 'Draft'}</p><h3>{event.title}</h3><p>{event.description}</p><div className="inline-actions"><a className="button button-outline" href={`/events/${event.id}`}>Open event page ↗</a>{event.is_public && <button className="button button-outline" onClick={async () => { try { await navigator.clipboard.writeText(`${location.origin}/events/${event.id}`); setCopied(event.id); setTimeout(() => setCopied(''), 1800); } catch {} }}>{copied === event.id ? 'Link copied' : 'Copy share link'}</button>}</div></article>)}</div>; }
function CheckIn() {
  const [code, setCode] = useState(''), [notice, setNotice] = useState(''), [busy, setBusy] = useState(false);
  async function check(event) { event.preventDefault(); setBusy(true); try { const result = await apiRequest('/api/admin/check-in', { method: 'POST', body: JSON.stringify({ ticketCode: code }) }); setNotice(`Entry accepted for ${result.ticket.attendee_name} · ${result.ticket.ticket_code}.`); } catch (error) { setNotice(error.message); } finally { setBusy(false); } }
  return <div className="panel"><h2>Event <em>check-in</em></h2><form className="form" onSubmit={check}><label>Ticket ID<input value={code} onChange={(event) => setCode(event.target.value)} placeholder="MK-TKT-…" required /></label><button className="button button-dark" disabled={busy}>Validate ticket ↗</button></form>{notice && <p className="notice" role="status">{notice}</p>}<p className="muted-copy">Enter a ticket code to validate and mark it used.</p></div>;
}

export function PublicEnquiryForm() {
  const [notice, setNotice] = useState(''), [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault(); const form = event.currentTarget; const fields = new FormData(form); setBusy(true); setNotice('');
    try {
      const result = await apiRequest('/api/enquiries', { method: 'POST', body: JSON.stringify({ name: fields.get('name'), phone: fields.get('phone'), email: fields.get('email'), eventType: fields.get('eventType'), date: fields.get('date'), guests: fields.get('guests'), message: fields.get('message'), consent: fields.get('consent') === 'on' }) });
      setNotice(result.message || 'Enquiry received. This does not confirm a booking.'); form.reset();
    } catch (error) { setNotice(error.message); }
    finally { setBusy(false); }
  }
  return <div className="panel"><form className="form form-grid" onSubmit={submit}><label>Your name<input name="name" autoComplete="name" minLength="2" maxLength="120" required /></label><label>Phone<input name="phone" type="tel" autoComplete="tel" required /></label><label>Email address<input name="email" type="email" autoComplete="email" /></label><label>Event type<select name="eventType" required>{['Wedding or reception', 'Birthday', 'Baby shower', 'Naming ceremony', 'Engagement', 'Anniversary', 'Corporate event', 'Private gathering', 'Other'].map((type) => <option key={type}>{type}</option>)}</select></label><label>Preferred date<input name="date" type="date" /></label><label>Expected guests<input name="guests" type="number" min="1" /></label><label className="full">Tell us about your plans<textarea name="message" maxLength="5000" /></label><label className="full"><input type="checkbox" name="consent" required /> I agree that MunaK Event Centre may use these details to respond to my enquiry.</label><button className="button button-dark" disabled={busy}>{busy ? 'Sending…' : 'Send enquiry ↗'}</button></form>{notice && <p className="notice" role="status">{notice}</p>}</div>;
}

export function EventPublic({ id }) {
  const [event, setEvent] = useState(null), [name, setName] = useState(''), [email, setEmail] = useState(''), [issued, setIssued] = useState(null), [message, setMessage] = useState(''), [busy, setBusy] = useState(false);
  useEffect(() => { apiRequest(`/api/events?id=${encodeURIComponent(id)}`).then((result) => setEvent(result.events?.[0] || false)).catch((error) => { setMessage(error.message); setEvent(false); }); }, [id]);
  async function issue(eventForm) { eventForm.preventDefault(); const form = new FormData(eventForm.currentTarget); setBusy(true); try { const result = await apiRequest(`/api/events/${id}/tickets`, { method: 'POST', body: JSON.stringify({ ticketTypeId: form.get('ticketType'), name, email }) }); setIssued(result.ticket); setMessage('Your ticket is ready. Save the ticket code for entry.'); } catch (error) { setMessage(error.message); } finally { setBusy(false); } }
  if (event === null) return <section className="section">Loading event…</section>;
  if (!event) return <section className="section"><h1>Event not <em>found.</em></h1>{message && <p role="status">{message}</p>}</section>;
  return <section className="section public-event"><p className="eyebrow">MunaK Event Centre · Public event</p><h1>{event.title}</h1><p className="lead">{event.description}</p><div className="panel"><p><b>Date</b> · {dateText(event.event_date)}</p><p><b>Space</b> · {event.spaces?.name || 'Venue'}</p>{event.ticket_types?.map((type) => <p key={type.id}><b>{type.name}</b> · {Number(type.price) ? money(type.price) : 'No charge'} · {type.capacity} tickets</p>)}{issued ? <TicketCard ticket={{ ...issued, events: { title: event.title }, ticket_types: { name: event.ticket_types.find((type) => type.id === issued.ticket_type_id)?.name }, ticket_code: issued.ticket_code }} /> : <form className="form" onSubmit={issue}><h2>Get your <em>ticket.</em></h2><label>Your name<input value={name} onChange={(e) => setName(e.target.value)} required /></label><label>Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label><label>Ticket type<select name="ticketType">{event.ticket_types?.map((type) => <option key={type.id} value={type.id}>{type.name} · {Number(type.price) ? money(type.price) : 'No charge'}</option>)}</select></label><button className="button button-dark" disabled={busy}>{busy ? 'Preparing ticket…' : 'Get ticket ↗'}</button></form>}{message && <p className="notice" role="status">{message}</p>}</div></section>;
}
function TicketCard({ ticket }) { const typeName = ticket.ticket_types?.name || 'Entry'; return <div className="ticket-card"><p className="eyebrow">Your event ticket</p><h2>{ticket.events?.title}</h2><p>{ticket.attendee_name} · {typeName}</p><strong>{ticket.ticket_code}</strong><TicketQR value={ticket.ticket_code} /><a className="button button-outline" href={`/ticket/${ticket.id}`}>Open ticket ↗</a></div>; }
export function TicketPublic({ id }) {
  const [ticket, setTicket] = useState(null), [error, setError] = useState('');
  useEffect(() => { apiRequest(`/api/tickets/${encodeURIComponent(id)}`).then((result) => setTicket(result.ticket)).catch((reason) => { setError(reason.message); setTicket(false); }); }, [id]);
  if (ticket === null) return <section className="section">Loading ticket…</section>;
  if (!ticket) return <section className="section"><h1>Ticket not <em>found.</em></h1><p>{error}</p></section>;
  return <section className="section"><TicketCard ticket={ticket} /><Badge>{ticket.checked_in_at ? 'Checked in' : 'Valid for entry'}</Badge><p><a href={`/events/${ticket.event_id}`}>View event details ↗</a></p></section>;
}
function TicketQR({ value }) { const cells = useMemo(() => { let number = 1; for (const character of value) number = (number * 31 + character.charCodeAt(0)) >>> 0; return Array.from({ length: 225 }, () => { number = (number * 1664525 + 1013904223) >>> 0; return (number & 1) === 1; }); }, [value]); return <svg className="ticket-qr" viewBox="0 0 15 15" role="img" aria-label={`Illustrative QR graphic for ticket ${value}`}>{cells.map((on, index) => on && <rect key={index} x={index % 15} y={Math.floor(index / 15)} width="1" height="1" />)}<text x="7.5" y="14.8" textAnchor="middle" fontSize="1.2">TICKET ID</text></svg>; }
