'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { apiRequest, getSupabase } from '../lib/supabase';
import Plan from '../plan/plan-tool';
import { ConfirmDialog, Feedback, LoadingState, Spinner } from '../feedback';

const money = (amount) => `GH₵ ${Number(amount || 0).toLocaleString()}`;
const dateText = (value) => value ? new Date(`${value}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Choose a date';
const titleStatus = (value) => value ? value[0].toUpperCase() + value.slice(1) : '';
function Badge({ children }) { return <span className={`status-pill ${String(children).toLowerCase().replaceAll(' ', '-')}`}>{children}</span>; }
function sessionErrorMessage(reason) {
  const message = String(reason?.message || '').toLowerCase();
  if (message.includes('next_public_supabase')) return 'Sign-in is not configured for this site. Please contact the venue.';
  if (message.includes('network') || message.includes('fetch')) return 'The account service could not be reached. Check your connection and try again.';
  return 'Your account session could not be restored. Reload the page or try signing in again.';
}
function useSession() {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    let alive = true;
    let subscription;
    try {
      const supabase = getSupabase();
      supabase.auth.getSession().then(({ data, error: sessionError }) => {
        if (sessionError) throw sessionError;
        if (alive) { setUser(data.session?.user || null); setReady(true); }
      }).catch((reason) => { if (alive) { setError(sessionErrorMessage(reason)); setReady(true); } });
      ({ data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => { if (alive) { setUser(session?.user || null); setError(''); } }));
    } catch (reason) { setError(sessionErrorMessage(reason)); setReady(true); }
    return () => { alive = false; subscription?.unsubscribe(); };
  }, []);
  return { user, ready, error };
}
function authErrorMessage(reason, mode) {
  const message = String(reason?.message || '').toLowerCase();
  if (message.includes('next_public_supabase')) return 'Sign-in is not configured for this site. Please contact the venue.';
  if (typeof navigator !== 'undefined' && !navigator.onLine) return 'You appear to be offline. Check your connection and try again.';
  if (reason?.status === 429 || message.includes('too many requests')) return 'There have been too many attempts. Wait a moment, then try again.';
  if (message.includes('invalid login credentials') || reason?.code === 'invalid_credentials') return 'That email and password combination was not recognized.';
  if (message.includes('email not confirmed')) return 'Confirm your email address before signing in.';
  if (mode === 'signup' && (message.includes('already registered') || message.includes('already exists'))) return 'An account with this email address already exists. Sign in instead.';
  if (reason?.status >= 500 || message.includes('network') || message.includes('fetch')) return 'The account service could not be reached. Check your connection and try again.';
  return mode === 'signup' ? 'Your account could not be created. Check the details and try again.' : 'You could not be signed in. Check your details and try again.';
}

function AuthForm({ admin = false, sessionError = '' }) {
  const [mode, setMode] = useState('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true); setFeedback(null);
    try {
      const auth = getSupabase().auth;
      const result = mode === 'signup'
        ? await auth.signUp({ email: email.trim(), password, options: { data: { full_name: name.trim() }, emailRedirectTo: `${location.origin}/booking` } })
        : await auth.signInWithPassword({ email: email.trim(), password });
      if (result.error) throw result.error;
      if (mode === 'signup' && !result.data.session) setFeedback({ type: 'success', message: 'Check your email to confirm your account, then sign in here.' });
      else setFeedback({ type: 'success', message: admin ? 'Signed in. Loading venue workspace…' : `Welcome, ${result.data.user?.user_metadata?.full_name || result.data.user?.email || 'back'}.` });
    } catch (reason) { setFeedback({ type: 'error', message: authErrorMessage(reason, mode) }); }
    finally { setBusy(false); }
  }
  return <form className={`${admin ? 'admin-auth-form' : 'panel'} form`} onSubmit={submit} onChange={() => feedback?.type === 'error' && setFeedback(null)} aria-busy={busy}>
    <p className="eyebrow">{admin ? 'Venue management' : 'Customer account'}</p>
    <h2 id={admin ? 'workspace-auth-title' : undefined}>{mode === 'signin' ? 'Sign in to ' : 'Create your '}<em>{admin ? 'the workspace.' : 'your account.'}</em></h2>
    {sessionError && <Feedback type="error" message={sessionError} />}
    <p className="required-legend"><span aria-hidden="true">*</span> Required</p>
    {mode === 'signup' && <label><span>Your name <span className="required-mark" aria-hidden="true">*</span></span><input autoComplete="name" required value={name} onChange={(e) => setName(e.target.value)} /></label>}
    <label><span>Email address <span className="required-mark" aria-hidden="true">*</span></span><input type="email" inputMode="email" autoCapitalize="none" autoCorrect="off" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
    <div className="password-field"><label htmlFor={admin ? 'admin-password' : 'customer-password'}><span>Password <span className="required-mark" aria-hidden="true">*</span></span></label><span className="password-control"><input id={admin ? 'admin-password' : 'customer-password'} type={showPassword ? 'text' : 'password'} autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} minLength="8" required value={password} onChange={(e) => setPassword(e.target.value)} /><button type="button" className="password-toggle" aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword} onClick={() => setShowPassword((value) => !value)} disabled={busy}>{showPassword ? 'Hide' : 'Show'}</button></span></div>
    <button type="submit" className="button button-dark" disabled={busy} aria-busy={busy}>{busy && <Spinner label="Signing in" />}{busy ? 'Please wait…' : mode === 'signin' ? 'Sign in ↗' : 'Create account ↗'}</button>
    {!admin && <button type="button" className="text-button" disabled={busy} onClick={() => { setMode(mode === 'signin' ? 'signup' : 'signin'); setFeedback(null); }}>{mode === 'signin' ? 'New here? Create an account' : 'Already have an account? Sign in'}</button>}
    {feedback && <Feedback type={feedback.type} message={feedback.message} />}
  </form>;
}

function mapBooking(row) {
  const amountPaid = row.payments?.reduce((sum, payment) => sum + Number(payment.amount || 0), 0) || 0;
  return { id: row.id, reference: row.reference, customer: row.profiles?.full_name || row.profiles?.email || 'Customer', type: row.event_type, guests: row.guest_count, date: row.event_date, space: row.spaces?.name || row.spaces?.[0]?.name || 'Venue space', status: titleStatus(row.status), paymentStatus: amountPaid >= Number(row.total_amount || 0) && Number(row.total_amount || 0) > 0 ? 'Paid' : amountPaid ? 'Part paid' : 'Unpaid', total: Number(row.total_amount || 0), paid: amountPaid, blueprint: row.blueprint_notes };
}

export function BookingApp() {
  const { user, ready, error: sessionError } = useSession();
  const loadSequence = useRef(0);
  const [spaces, setSpaces] = useState([]), [bookings, setBookings] = useState([]), [tickets, setTickets] = useState([]);
  const [tab, setTab] = useState('overview'), [feedback, setFeedback] = useState(null), [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true), [loaded, setLoaded] = useState(false), [loadError, setLoadError] = useState('');
  const [signingOut, setSigningOut] = useState(false), [pendingCancel, setPendingCancel] = useState(null);
  const [selectedSpace, setSelectedSpace] = useState(''), [selectedDate, setSelectedDate] = useState(''), [eventType, setEventType] = useState('Wedding reception'), [guestCount, setGuestCount] = useState('80'), [blueprint, setBlueprint] = useState('');
  const [suggestion, setSuggestion] = useState(false);
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.has('eventType') || params.has('type')) {
      setEventType(params.get('eventType') || params.get('type') || 'Wedding reception');
      setGuestCount(params.get('guests') || '80');
      setSelectedDate(params.get('date') || '');
      setBlueprint(params.get('message') || '');
      setTab('book a space');
    } else if (location.hash === '#blueprint') setTab('book a space');
  }, []);
  async function load() {
    const sequence = ++loadSequence.current;
    setLoading(true);
    setLoadError('');
    try {
      const requests = [apiRequest('/api/spaces')];
      if (user) requests.push(apiRequest('/api/bookings'), apiRequest('/api/my/tickets'));
      const [spaceResult, bookingResult, ticketResult] = await Promise.all(requests);
      if (sequence !== loadSequence.current) return;
      if (!Array.isArray(spaceResult.spaces)) throw new Error('Venue spaces could not be loaded. Please retry.');
      if (user) {
        if (!Array.isArray(bookingResult.bookings) || !Array.isArray(ticketResult.tickets)) throw new Error('Your account data could not be read. Please retry.');
        setBookings(bookingResult.bookings.map(mapBooking)); setTickets(ticketResult.tickets);
      } else { setBookings([]); setTickets([]); }
      setSpaces(spaceResult.spaces);
      setSelectedSpace((current) => current || spaceResult.spaces[0]?.id || '');
    } catch (reason) {
      if (sequence === loadSequence.current) setLoadError(reason.message || 'Your booking data could not be loaded. Please retry.');
    } finally {
      if (sequence === loadSequence.current) { setLoading(false); setLoaded(true); }
    }
  }
  useEffect(() => {
    if (!ready) return;
    setLoaded(false); setBookings([]); setTickets([]);
    load();
    return () => { loadSequence.current += 1; };
  }, [ready, user?.id]);
  async function signOut() {
    if (signingOut) return;
    setSigningOut(true); setFeedback(null);
    try {
      const { error } = await getSupabase().auth.signOut();
      if (error) throw error;
      setFeedback({ type: 'success', message: 'You are signed out.' });
    } catch (reason) { setFeedback({ type: 'error', message: reason.message || 'Could not sign out. Please try again.' }); }
    finally { setSigningOut(false); }
  }
  async function book(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true); setFeedback(null);
    try {
      const result = await apiRequest('/api/bookings', { method: 'POST', body: JSON.stringify({ spaceId: selectedSpace, eventType, eventDate: selectedDate, guestCount: Number(guestCount), blueprintNotes: blueprint }) });
      if (!result.booking?.reference) throw new Error('The booking service returned an incomplete response. Please check your booking list before submitting again.');
      setFeedback({ type: 'success', message: `Booking request ${result.booking.reference} was submitted. It is awaiting venue approval; your date is not confirmed yet.` });
      setTab('overview');
      await load();
    } catch (reason) { setFeedback({ type: 'error', message: reason.message || 'Your booking request could not be submitted. Your details are still here; please retry.' }); }
    finally { setBusy(false); }
  }
  async function cancel(id) {
    if (busy) return;
    setBusy(true); setFeedback(null);
    try {
      const result = await apiRequest(`/api/bookings/${id}/cancel`, { method: 'PATCH' });
      if (result.booking?.id !== id || result.booking.status !== 'cancelled') throw new Error('The cancellation response was incomplete. Refresh your booking list before trying again.');
      setPendingCancel(null);
      setFeedback({ type: 'success', message: 'Booking cancelled. Updating your booking status…' });
      await load();
    } catch (reason) { setFeedback({ type: 'error', message: reason.message || 'The booking could not be cancelled. Please retry.' }); }
    finally { setBusy(false); }
  }
  async function sendSuggestion(event) {
    event.preventDefault();
    if (busy) return;
    const confirmedBooking = bookings.find((item) => item.status === 'Confirmed');
    if (!confirmedBooking) { setFeedback({ type: 'error', message: 'A confirmed booking is required to suggest an event.' }); return; }
    const form = new FormData(event.currentTarget);
    setBusy(true); setFeedback(null);
    try {
      const result = await apiRequest('/api/event-requests', { method: 'POST', body: JSON.stringify({ bookingId: confirmedBooking.id, title: form.get('title'), eventDate: form.get('date'), description: form.get('description') }) });
      if (!result.eventRequest?.id) throw new Error('The event suggestion response was incomplete. Check your account before submitting again.');
      setFeedback({ type: 'success', message: 'Your event suggestion was sent to venue management.' });
      setSuggestion(false);
    } catch (reason) { setFeedback({ type: 'error', message: reason.message || 'Your event suggestion could not be sent. Your details are still here; please retry.' }); }
    finally { setBusy(false); }
  }
  if (!ready) return <section className="section"><LoadingState label="Checking your account…" /></section>;
  if (!loaded) return <section className="section"><LoadingState label="Loading venue spaces…" /></section>;
  if (!user) return <section className="portal-columns"><AuthForm sessionError={sessionError} /><div className="panel"><p className="eyebrow">Find a space</p><h2>Start a <em>booking.</em></h2><p>Sign in to request a space, follow its status, and keep your tickets together.</p>{loadError && <><Feedback type="error" message={loadError} /><button type="button" className="button button-outline" onClick={load} disabled={loading}>{loading ? 'Retrying…' : 'Retry connection'}</button></>}<a className="button button-outline" href="/contact#enquiries">Send a general enquiry</a>{feedback && <Feedback type={feedback.type} message={feedback.message} />}</div></section>;
  const confirmed = bookings.filter((item) => item.status === 'Confirmed');
  return <section className="section booking-app">
    <div className="app-heading"><div><p className="eyebrow">Customer portal</p><h1>Your plans,<br /><em>in one place.</em></h1></div><div className="account-actions"><span>{user.user_metadata?.full_name || user.email}</span><button className="button button-outline" onClick={signOut} disabled={signingOut} aria-busy={signingOut}>{signingOut && <Spinner label="Signing out" />}{signingOut ? 'Signing out…' : 'Log out'}</button></div></div>
    {feedback && <Feedback type={feedback.type} message={feedback.message} />}
    {loadError && <div className="inline-feedback"><Feedback type="error" message={`We couldn't refresh your booking data: ${loadError}`} /><button className="button button-outline" onClick={load} disabled={loading}>{loading ? 'Refreshing…' : 'Retry data load'}</button></div>}
    {loading && loaded && <p className="refresh-indicator" role="status"><Spinner label="Refreshing" /> Updating your account…</p>}
    <div className="portal-tabs" role="group" aria-label="Your account sections">{['overview', 'book a space', 'tickets'].map((value) => <button type="button" className={tab === value ? 'active' : ''} aria-pressed={tab === value} onClick={() => setTab(value)} key={value}>{value}</button>)}</div>
    {tab === 'overview' && <><div className="portal-summary"><div><span>Bookings</span><b>{bookings.length}</b></div><div><span>Confirmed</span><b>{confirmed.length}</b></div><div><span>Payments</span><b>{money(bookings.reduce((sum, item) => sum + item.paid, 0))}</b></div></div><div className="booking-list"><h2>Booking <em>history</em></h2>{loadError ? <p>Booking history is unavailable until the connection is restored.</p> : bookings.length ? bookings.map((item) => <article className="booking-row" key={item.id}><div><b>{item.type}</b><p>{item.space} · {dateText(item.date)} · {item.guests} guests</p><small>{item.reference}</small>{item.blueprint && <small>Layout: {item.blueprint}</small>}</div><div><Badge>{item.status}</Badge><p>Payment: {item.paymentStatus}</p>{item.total > 0 && <small>{money(item.paid)} paid of {money(item.total)}</small>}</div><div className="row-actions">{['Pending', 'Confirmed'].includes(item.status) && <button type="button" className="text-button" onClick={() => setPendingCancel(item)} disabled={busy}>Cancel {item.status === 'Pending' ? 'request' : 'booking'}</button>}</div></article>) : <div className="empty-state"><p>No bookings yet. Start by choosing a space and preferred date.</p><button className="button button-dark" onClick={() => setTab('book a space')}>Browse spaces</button></div>}</div></>}
    {tab === 'book a space' && <form className="panel form" onSubmit={book} onChange={() => feedback?.type === 'error' && setFeedback(null)} aria-busy={busy}><p className="eyebrow">Booking request</p><h2>Choose your <em>space.</em></h2><p className="required-legend"><span aria-hidden="true">*</span> Required · A preferred date is not a confirmed booking.</p>{loadError && <Feedback type="error" message="Venue spaces could not be loaded. Retry the connection before submitting." />}<div className="form-grid"><label><span>Event type</span><select value={eventType} onChange={(e) => setEventType(e.target.value)}>{['Wedding reception', 'Birthday celebration', 'Family gathering', 'Conference', 'Other event', 'Baby shower', 'Naming ceremony', 'Engagement', 'Anniversary', 'Corporate event', 'Private gathering'].map((value) => <option key={value}>{value}</option>)}</select></label><label><span>Space <span className="required-mark" aria-hidden="true">*</span></span><select value={selectedSpace} onChange={(e) => setSelectedSpace(e.target.value)} required disabled={!spaces.length}><option value="">Choose a space</option>{spaces.map((space) => <option value={space.id} key={space.id}>{space.name} · up to {space.capacity}</option>)}</select></label><label><span>Preferred date <span className="required-mark" aria-hidden="true">*</span></span><input type="date" min={new Date().toISOString().slice(0, 10)} value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} required /></label><label><span>Expected guests <span className="required-mark" aria-hidden="true">*</span></span><input type="number" min="1" value={guestCount} onChange={(e) => setGuestCount(e.target.value)} required /></label></div>{spaces.length > 0 ? <div className="space-cards">{spaces.map((space) => <article key={space.id}><b>{space.name}</b><p>{space.description}</p><small>Capacity: {space.capacity}</small></article>)}</div> : !loadError && <p className="empty-state">No spaces are currently available to request. Please contact the venue for assistance.</p>}<details className="blueprint-step" id="blueprint"><summary>Optional: plan your event layout</summary><Plan /></details><label><span>Blueprint notes</span><textarea value={blueprint} onChange={(e) => setBlueprint(e.target.value)} /></label><p className="muted-copy">Management checks availability and confirms each booking request. Prices and payment requests are set by management.</p><button type="submit" className="button button-dark" disabled={busy || !spaces.length} aria-busy={busy}>{busy && <Spinner label="Submitting booking request" />}{busy ? 'Submitting request…' : 'Request this space ↗'}</button></form>}
    {tab === 'tickets' && <><div className="panel"><p className="eyebrow">Your tickets</p><h2>Events you can <em>attend.</em></h2>{loadError ? <p>Tickets are unavailable until the connection is restored.</p> : tickets.length ? tickets.map((ticket) => <p key={ticket.id}><a href={`/ticket/${ticket.id}`}><b>{ticket.events?.title}</b> · {ticket.ticket_code} ↗</a></p>) : <p>No tickets are connected to your account yet.</p>}</div>{confirmed.length > 0 && <div className="panel"><h2>Suggest a venue <em>event.</em></h2>{suggestion ? <form className="form form-grid" onSubmit={sendSuggestion} onChange={() => feedback?.type === 'error' && setFeedback(null)} aria-busy={busy}><p className="required-legend"><span aria-hidden="true">*</span> Required</p><label><span>Event title <span className="required-mark" aria-hidden="true">*</span></span><input name="title" required maxLength="160" /></label><label><span>Date <span className="required-mark" aria-hidden="true">*</span></span><input name="date" type="date" required /></label><label className="full"><span>Description <span className="required-mark" aria-hidden="true">*</span></span><textarea name="description" required maxLength="5000" /></label><button type="submit" className="button button-dark" disabled={busy} aria-busy={busy}>{busy && <Spinner label="Sending event suggestion" />}{busy ? 'Sending…' : 'Send event suggestion ↗'}</button><button type="button" className="button button-outline" onClick={() => setSuggestion(false)} disabled={busy}>Cancel</button></form> : <button type="button" className="button button-outline" onClick={() => setSuggestion(true)}>Suggest an event</button>}</div>}</>}
    <ConfirmDialog open={Boolean(pendingCancel)} title="Cancel this booking?" description="This will cancel the booking. You can’t undo it here." confirmLabel="Cancel booking" danger busy={busy} onCancel={() => setPendingCancel(null)} onConfirm={() => pendingCancel && cancel(pendingCancel.id)} />
  </section>;
}

export function AdminApp() {
  const { user, ready, error: sessionError } = useSession();
  const loadSequence = useRef(0);
  const [data, setData] = useState(null), [tab, setTab] = useState('overview'), [feedback, setFeedback] = useState(null);
  const [loading, setLoading] = useState(true), [loadError, setLoadError] = useState('');
  const [busyAction, setBusyAction] = useState(''), [signingOut, setSigningOut] = useState(false), [confirmation, setConfirmation] = useState(null);
  const [bookingSearch, setBookingSearch] = useState(''), [bookingFilter, setBookingFilter] = useState('all'), [bookingPage, setBookingPage] = useState(1);
  async function load() {
    const sequence = ++loadSequence.current;
    setLoading(true); setLoadError('');
    try {
      const result = await apiRequest('/api/admin/dashboard');
      if (sequence !== loadSequence.current) return;
      const collections = ['bookings', 'spaces', 'events', 'eventRequests', 'payments', 'tickets', 'enquiries', 'availability'];
      if (!result || collections.some((key) => !Array.isArray(result[key]))) throw new Error('The venue workspace returned incomplete data. Retry the connection.');
      setData(result);
    } catch (reason) {
      if (sequence === loadSequence.current) setLoadError(reason.message || 'The venue workspace could not be loaded. Please retry.');
    } finally {
      if (sequence === loadSequence.current) setLoading(false);
    }
  }
  useEffect(() => {
    if (!ready) return;
    if (user) { setData(null); setLoading(true); setFeedback(null); load(); }
    else { setData(null); setLoading(false); }
    return () => { loadSequence.current += 1; };
  }, [ready, user?.id]);
  async function signOut() {
    if (signingOut) return;
    setSigningOut(true); setFeedback(null);
    try {
      const { error } = await getSupabase().auth.signOut();
      if (error) throw error;
      setFeedback({ type: 'success', message: 'You are signed out.' });
    } catch (reason) { setFeedback({ type: 'error', message: reason.message || 'Could not sign out. Please try again.' }); }
    finally { setSigningOut(false); }
  }
  async function updateStatus(id, status) {
    if (busyAction) return;
    setBusyAction(`booking-${id}`); setFeedback(null);
    try {
      const result = await apiRequest(`/api/admin/bookings/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status: status.toLowerCase() }) });
      if (result.booking?.id !== id || result.booking.status !== status.toLowerCase()) throw new Error('The booking status response was incomplete. Refresh the workspace before retrying.');
      setFeedback({ type: 'success', message: `Booking ${id} ${status.toLowerCase()}.` });
      setConfirmation(null);
      await load();
    } catch (reason) { setFeedback({ type: 'error', message: reason.message || 'The booking status could not be updated. Please retry.' }); }
    finally { setBusyAction(''); }
  }
  async function saveAvailability(event) {
    event.preventDefault();
    if (busyAction) return;
    const form = new FormData(event.currentTarget);
    setBusyAction('availability'); setFeedback(null);
    try {
      const result = await apiRequest('/api/admin/availability', { method: 'PUT', body: JSON.stringify({ spaceId: form.get('space'), date: form.get('date'), isAvailable: form.get('state') === 'open' }) });
      if (!result.availability?.id) throw new Error('The availability response was incomplete. Refresh the workspace before retrying.');
      setFeedback({ type: 'success', message: 'Availability saved.' });
      await load();
    } catch (reason) { setFeedback({ type: 'error', message: reason.message || 'Availability could not be saved. Please retry.' }); }
    finally { setBusyAction(''); }
  }
  async function recordPayment(event) {
    event.preventDefault();
    if (busyAction) return;
    const formElement = event.currentTarget, form = new FormData(formElement);
    setBusyAction('payment'); setFeedback(null);
    try {
      const result = await apiRequest('/api/admin/payments', { method: 'POST', body: JSON.stringify({ bookingId: form.get('booking'), amount: Number(form.get('amount')), method: form.get('method'), note: form.get('note') }) });
      if (!result.payment?.id) throw new Error('The payment response was incomplete. Check payment history before trying again.');
      setFeedback({ type: 'success', message: 'Payment recorded.' });
      formElement.reset();
      await load();
    } catch (reason) { setFeedback({ type: 'error', message: reason.message || 'Payment could not be recorded. Your entries are still here; please retry.' }); }
    finally { setBusyAction(''); }
  }
  async function createEvent(event) {
    event.preventDefault();
    if (busyAction) return;
    const formElement = event.currentTarget, form = new FormData(formElement);
    setBusyAction('event'); setFeedback(null);
    try {
      const ticketTypes = [{ name: 'General entry', price: Number(form.get('price') || 0), capacity: Number(form.get('limit') || 100) }];
      if (Number(form.get('hostLimit')) > 0) ticketTypes.push({ name: 'Hosted entry', price: Number(form.get('hostPrice') || 0), capacity: Number(form.get('hostLimit')) });
      const result = await apiRequest('/api/admin/events', { method: 'POST', body: JSON.stringify({ title: form.get('title'), eventDate: form.get('date'), spaceId: form.get('space'), description: form.get('description'), isPublic: form.get('public') === 'on', ticketTypes }) });
      if (!result.event?.id) throw new Error('The event response was incomplete. Check the event list before trying again.');
      setFeedback({ type: 'success', message: 'Event created.' });
      formElement.reset(); setTab('events');
      await load();
    } catch (reason) { setFeedback({ type: 'error', message: reason.message || 'Event could not be created. Your entries are still here; please retry.' }); }
    finally { setBusyAction(''); }
  }
  function requestReview(id, status) {
    setConfirmation({
      kind: 'event-request',
      id,
      status,
      title: status === 'approved' ? 'Approve this event suggestion?' : 'Reject this event suggestion?',
      description: status === 'approved' ? 'Approving publishes this suggestion as a public venue event.' : 'This rejects the customer’s event suggestion. This action cannot be undone here.',
      confirmLabel: status === 'approved' ? 'Approve and publish' : 'Reject suggestion',
      danger: status === 'rejected',
    });
  }
  async function reviewRequest(id, status) {
    if (busyAction) return;
    setBusyAction(`event-request-${id}`); setFeedback(null);
    try {
      const result = await apiRequest(`/api/admin/event-requests/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
      if (result.eventRequest?.id !== id || result.eventRequest.status !== status) throw new Error('The event review response was incomplete. Refresh the workspace before retrying.');
      setFeedback({ type: 'success', message: `Event request ${status}.` });
      setConfirmation(null);
      await load();
    } catch (reason) { setFeedback({ type: 'error', message: reason.message || `The event request could not be ${status}. Please retry.` }); }
    finally { setBusyAction(''); }
  }
  function changeBookingStatus(id, status) {
    if (status === 'Rejected') {
      setConfirmation({ kind: 'booking', id, status, title: 'Reject this booking request?', description: 'The customer will not be able to use this booking. This action cannot be undone here.', confirmLabel: 'Reject request', danger: true });
    } else updateStatus(id, status);
  }
  async function confirmAction() {
    if (!confirmation || busyAction) return;
    if (confirmation.kind === 'booking') await updateStatus(confirmation.id, confirmation.status);
    else await reviewRequest(confirmation.id, confirmation.status);
  }
  if (!ready) return <section className="admin-login admin-login-state"><LoadingState label="Checking your account…" /></section>;
  if (!user) return <section className="admin-login" aria-labelledby="admin-login-title">
    <div className="admin-login-intro">
      <a className="admin-login-brand" href="/" aria-label="MunaK Event Centre home"><span className="admin-brand-mark">M</span><span><b>MunaK</b><small>EVENT CENTRE</small></span></a>
      <div><p className="eyebrow">Venue management</p><h1 id="admin-login-title">A clearer view of <em>what’s next.</em></h1><p>Review booking requests, event dates and venue activity in one focused workspace.</p></div>
      <a className="admin-login-return" href="/">← Back to MunaK Event Centre</a>
    </div>
    <div className="admin-login-form-area">
      {feedback && <Feedback type={feedback.type} message={feedback.message} />}
      <AuthForm admin sessionError={sessionError} />
      <p className="admin-login-note">This workspace is for authorized venue managers.</p>
    </div>
  </section>;
  if (loading && !data) return <section className="admin-login admin-login-state"><LoadingState label="Loading venue workspace…" /></section>;
  if (!data) return <section className="admin-login admin-login-state"><Feedback type="error" message={loadError || 'The venue workspace is unavailable.'} /><div className="admin-login-state-actions"><button type="button" className="button button-outline" onClick={load} disabled={loading}>{loading ? <><Spinner label="Retrying" /> Retrying…</> : 'Retry connection'}</button><button type="button" className="text-button" onClick={signOut} disabled={signingOut}>{signingOut ? 'Signing out…' : 'Log out'}</button></div></section>;
  const payments = data.payments, spaces = data.spaces, events = data.events;
  const bookings = data.bookings.map((row) => mapBooking({ ...row, payments: payments.filter((payment) => payment.booking_id === row.id) }));
  const pending = bookings.filter((booking) => booking.status === 'Pending');
  const filteredBookings = bookings.filter((booking) => {
    const matchesStatus = bookingFilter === 'all' || booking.status.toLowerCase() === bookingFilter;
    const query = bookingSearch.trim().toLowerCase();
    const matchesSearch = !query || [booking.customer, booking.reference, booking.type, booking.space].some((value) => String(value || '').toLowerCase().includes(query));
    return matchesStatus && matchesSearch;
  });
  const bookingPageSize = 10, bookingPages = Math.max(1, Math.ceil(filteredBookings.length / bookingPageSize));
  const visibleBookingPage = Math.min(bookingPage, bookingPages);
  const visibleBookings = filteredBookings.slice((visibleBookingPage - 1) * bookingPageSize, visibleBookingPage * bookingPageSize);
  const received = payments.reduce((sum, payment) => sum + Number(payment.amount), 0);
  const outstanding = bookings.filter((booking) => booking.status === 'Confirmed').reduce((sum, booking) => sum + Math.max(0, booking.total - booking.paid), 0);
  const now = new Date(), today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const upcoming = bookings.filter((booking) => booking.status === 'Confirmed' && booking.date >= today).length + events.filter((event) => event.is_public && event.event_date >= today).length;
  const tabs = ['overview', 'bookings', 'calendar', 'availability', 'payments', 'events', 'enquiries', 'check-in'];
  const titles = { overview:'Overview', bookings:'Bookings', calendar:'Event calendar', availability:'Space availability', payments:'Payments', events:'Venue events', enquiries:'Enquiries', 'check-in':'Ticket check-in' };
  const descriptions = { overview:'A clear view of incoming requests, upcoming dates and payments.', bookings:'Review booking requests and update their status.', calendar:'See bookings and public venue events by date.', availability:'Open or close a space for a preferred date.', payments:'Record payments and review the payment history.', events:'Create venue events and review customer suggestions.', enquiries:'Read public event enquiries and their contact details.', 'check-in':'Validate a ticket and record entry.' };
  return <section className="admin-app">
    <ConfirmDialog open={Boolean(confirmation)} title={confirmation?.title || ''} description={confirmation?.description || ''} confirmLabel={confirmation?.confirmLabel || 'Confirm'} danger={confirmation?.danger} busy={Boolean(busyAction)} onCancel={() => setConfirmation(null)} onConfirm={confirmAction} />
    <aside className="admin-sidebar">
      <a className="admin-brand" href="/" aria-label="MunaK Event Centre home"><span className="admin-brand-mark">M</span><span><b>MunaK</b><small>VENUE MANAGEMENT</small></span></a>
      <p className="admin-nav-label">WORKSPACE</p>
      <nav className="admin-nav" aria-label="Management sections">{tabs.map((value) => <button type="button" className={tab === value ? 'active' : ''} onClick={() => setTab(value)} aria-current={tab === value ? 'page' : undefined} aria-pressed={tab === value} key={value}><span>{titles[value]}</span>{value === 'overview' && pending.length > 0 && <small>{pending.length}</small>}</button>)}</nav>
      <div className="admin-sidebar-bottom"><span className="admin-location-mark">A</span><div><b>Ablekuma New Town</b><small>Accra, Ghana</small></div></div>
    </aside>
    <div className="admin-workspace">
      <header className="admin-topbar"><div><span className="admin-topbar-label">MunaK Event Centre</span><span className="admin-separator">/</span><span>Workspace</span></div><div className="admin-user"><span className="admin-user-avatar">{(user.user_metadata?.full_name || user.email || 'M').slice(0,1).toUpperCase()}</span><span className="admin-user-name">{user.user_metadata?.full_name || user.email}</span><button type="button" className="admin-logout" onClick={signOut} disabled={signingOut} aria-busy={signingOut}>{signingOut ? 'Signing out…' : 'Log out'}</button></div></header>
      <div className="admin-main">
        <div className="admin-pagehead"><div><p className="eyebrow">Venue management</p><h1>{titles[tab]}</h1><p>{descriptions[tab]}</p></div><div className="admin-page-actions"><span className={`admin-live${loadError ? ' is-disconnected' : ''}`}><i/>{loadError ? 'Connection issue' : loading ? 'Updating…' : 'Connected'}</span><button type="button" className="button button-outline" onClick={load} disabled={loading} aria-busy={loading}>{loading && <Spinner label="Refreshing workspace" />}{loading ? 'Refreshing…' : 'Refresh'}</button></div></div>
        {feedback && <Feedback type={feedback.type} message={feedback.message} />}
        {loadError && <div className="inline-feedback"><Feedback type="error" message={`Workspace data could not be refreshed: ${loadError}`} /><button type="button" className="button button-outline" onClick={load} disabled={loading}>Retry</button></div>}
        {loading && data && <p className="refresh-indicator" role="status"><Spinner label="Refreshing workspace" /> Updating workspace data…</p>}
        <div className="admin-content">
    {tab === 'overview' && <><div className="portal-summary"><div><span>New requests</span><b>{pending.length}</b></div><div><span>Upcoming events</span><b>{upcoming}</b></div><div><span>Received</span><b>{money(received)}</b></div><div><span>Outstanding</span><b>{money(outstanding)}</b></div></div><h2>Latest <em>requests</em></h2><BookingTable rows={pending.slice(0, 4)} onStatus={changeBookingStatus} busy={Boolean(busyAction)} busyAction={busyAction} /></>}
    {tab === 'bookings' && <><h2>Booking <em>requests</em></h2><div className="booking-filters"><label><span className="visually-hidden">Search bookings</span><input type="search" value={bookingSearch} onChange={(event) => { setBookingSearch(event.target.value); setBookingPage(1); }} placeholder="Search customer, reference, event…" /></label><label><span className="visually-hidden">Filter bookings by status</span><select value={bookingFilter} onChange={(event) => { setBookingFilter(event.target.value); setBookingPage(1); }}><option value="all">All statuses</option><option value="pending">Pending</option><option value="confirmed">Confirmed</option><option value="rejected">Rejected</option><option value="cancelled">Cancelled</option></select></label></div><BookingTable rows={visibleBookings} emptyMessage={bookings.length ? 'No bookings match your search or status filter.' : 'No booking requests to show.'} onStatus={changeBookingStatus} busy={Boolean(busyAction)} busyAction={busyAction} /><div className="table-pagination"><span>Showing {filteredBookings.length ? (visibleBookingPage - 1) * bookingPageSize + 1 : 0}–{Math.min(visibleBookingPage * bookingPageSize, filteredBookings.length)} of {filteredBookings.length}</span><div><button type="button" className="button button-outline" onClick={() => setBookingPage(Math.max(1, visibleBookingPage - 1))} disabled={visibleBookingPage <= 1}>Previous</button><span>Page {visibleBookingPage} of {bookingPages}</span><button type="button" className="button button-outline" onClick={() => setBookingPage(Math.min(bookingPages, visibleBookingPage + 1))} disabled={visibleBookingPage >= bookingPages}>Next</button></div></div></>}
    {tab === 'calendar' && <Calendar bookings={bookings} events={events.map((event) => ({ title: event.title, date: event.event_date, space: event.spaces?.name }))} />}
    {tab === 'availability' && <div className="panel"><h2>Manage <em>availability</em></h2><form className="form form-grid" onSubmit={saveAvailability} onChange={() => feedback?.type === 'error' && setFeedback(null)} aria-busy={busyAction === 'availability'}><p className="required-legend"><span aria-hidden="true">*</span> Required</p><label><span>Space <span className="required-mark" aria-hidden="true">*</span></span><select name="space" required disabled={!spaces.length}>{spaces.map((space) => <option key={space.id} value={space.id}>{space.name}</option>)}</select></label><label><span>Date <span className="required-mark" aria-hidden="true">*</span></span><input type="date" name="date" required /></label><label><span>Set as <span className="required-mark" aria-hidden="true">*</span></span><select name="state"><option value="closed">Unavailable</option><option value="open">Available</option></select></label><button type="submit" className="button button-dark" disabled={Boolean(busyAction) || !spaces.length} aria-busy={busyAction === 'availability'}>{busyAction === 'availability' && <Spinner label="Saving availability" />}{busyAction === 'availability' ? 'Saving…' : 'Save date ↗'}</button></form><p className="muted-copy">Pending and confirmed bookings stay blocked even if marked available.</p></div>}
    {tab === 'payments' && <div className="panel"><h2>Record a <em>payment</em></h2>{bookings.some((booking) => booking.status === 'Confirmed') ? <form className="form form-grid" onSubmit={recordPayment} onChange={() => feedback?.type === 'error' && setFeedback(null)} aria-busy={busyAction === 'payment'}><p className="required-legend"><span aria-hidden="true">*</span> Required</p><label><span>Booking <span className="required-mark" aria-hidden="true">*</span></span><select name="booking" required>{bookings.filter((booking) => booking.status === 'Confirmed').map((booking) => <option key={booking.id} value={booking.id}>{booking.reference} · {booking.customer}</option>)}</select></label><label><span>Amount (GH₵) <span className="required-mark" aria-hidden="true">*</span></span><input name="amount" type="number" min="0.01" step="0.01" required /></label><label><span>Method <span className="required-mark" aria-hidden="true">*</span></span><select name="method" required><option>Cash</option><option>Bank transfer</option><option>Mobile money</option><option>Card terminal</option></select></label><label><span>Note</span><input name="note" /></label><button type="submit" className="button button-dark" disabled={Boolean(busyAction)} aria-busy={busyAction === 'payment'}>{busyAction === 'payment' && <Spinner label="Recording payment" />}{busyAction === 'payment' ? 'Recording…' : 'Record payment ↗'}</button></form> : <div className="empty-state"><p>There are no confirmed bookings to record a payment against.</p></div>}<h3>Payment history</h3>{payments.length ? payments.map((payment) => <p className="payment-row" key={payment.id}><b>{bookings.find((booking) => booking.id === payment.booking_id)?.reference || payment.booking_id}</b> · {money(payment.amount)} · {payment.method} · {dateText(payment.paid_at?.slice(0, 10))}</p>) : <p>No payments recorded yet.</p>}</div>}
    {tab === 'events' && <><div className="panel"><h2>Create a venue <em>event</em></h2><form className="form form-grid" onSubmit={createEvent} onChange={() => feedback?.type === 'error' && setFeedback(null)} aria-busy={busyAction === 'event'}><p className="required-legend"><span aria-hidden="true">*</span> Required</p><label><span>Event title <span className="required-mark" aria-hidden="true">*</span></span><input name="title" required maxLength="160" /></label><label><span>Date <span className="required-mark" aria-hidden="true">*</span></span><input name="date" type="date" required /></label><label><span>Space</span><select name="space"><option value="">No space selected</option>{spaces.map((space) => <option key={space.id} value={space.id}>{space.name}</option>)}</select></label><label><span>General ticket price (GH₵) <span className="required-mark" aria-hidden="true">*</span></span><input name="price" type="number" min="0" step="0.01" defaultValue="0" required /></label><label><span>General ticket limit <span className="required-mark" aria-hidden="true">*</span></span><input name="limit" type="number" min="1" step="1" defaultValue="100" required /></label><label><span>Hosted ticket price (GH₵)</span><input name="hostPrice" type="number" min="0" step="0.01" defaultValue="150" /></label><label><span>Hosted ticket limit</span><input name="hostLimit" type="number" min="0" step="1" defaultValue="20" /></label><label className="full"><span>Description <span className="required-mark" aria-hidden="true">*</span></span><textarea name="description" required maxLength="5000" /></label><label className="checkbox-label"><input type="checkbox" name="public" defaultChecked /> Publish event</label><button type="submit" className="button button-dark" disabled={Boolean(busyAction)} aria-busy={busyAction === 'event'}>{busyAction === 'event' && <Spinner label="Creating event" />}{busyAction === 'event' ? 'Creating event…' : 'Create event ↗'}</button></form></div><h2>Customer <em>event requests</em></h2>{data.eventRequests.length ? data.eventRequests.map((request) => <article className="request-event-row" key={request.id}><div><b>{request.profiles?.full_name || request.profiles?.email || 'Customer'}</b><span>{request.title} · {dateText(request.event_date)} · {titleStatus(request.status)}</span></div>{request.status === 'pending' && <div className="inline-actions"><button type="button" onClick={() => requestReview(request.id, 'approved')} disabled={Boolean(busyAction)}>Approve & publish</button><button type="button" onClick={() => requestReview(request.id, 'rejected')} disabled={Boolean(busyAction)}>Reject</button></div>}</article>) : <div className="empty-state"><p>No customer event suggestions yet.</p></div>}<EventCards events={events.map(eventView)} /></>}
    {tab === 'enquiries' && <div className="booking-list"><h2>Event <em>enquiries</em></h2>{data.enquiries.length ? data.enquiries.map((enquiry) => <article className="booking-row" key={enquiry.id}><div><b>{enquiry.customer_name}</b><p>{enquiry.event_type} · {enquiry.guest_count || 'Guest count not supplied'} guests · {dateText(enquiry.event_date)}</p><small>{enquiry.phone}{enquiry.email ? ` · ${enquiry.email}` : ''}</small>{enquiry.message && <small>{enquiry.message}</small>}</div><div><Badge>{titleStatus(enquiry.status)}</Badge></div></article>) : <div className="empty-state"><p>No enquiries received yet.</p></div>}</div>}
    {tab === 'check-in' && <CheckIn />}
        </div>
      </div>
    </div>
  </section>;
}

function BookingTable({ rows, emptyMessage = 'No booking requests to show.', onStatus, busy = false, busyAction = '' }) { return <div className="table-wrap"><table><caption className="visually-hidden">Booking requests and payment status</caption><thead><tr><th scope="col">Customer / event</th><th scope="col">Space & date</th><th scope="col">Status</th><th scope="col">Payment</th><th scope="col">Action</th></tr></thead><tbody>{rows.length ? rows.map((item) => <tr key={item.id}><td><b>{item.customer}</b><small>{item.type} · {item.guests} guests · {item.reference}</small>{item.blueprint && <small>Layout: {item.blueprint}</small>}</td><td>{item.space}<small>{dateText(item.date)}</small></td><td><Badge>{item.status}</Badge></td><td>{item.paymentStatus}{item.total > 0 && <small>{money(item.paid)} / {money(item.total)}</small>}</td><td>{item.status === 'Pending' && <div className="inline-actions"><button type="button" onClick={() => onStatus(item.id, 'Confirmed')} disabled={busy} aria-busy={busyAction === `booking-${item.id}`}>{busyAction === `booking-${item.id}` && <Spinner label="Updating booking" />}{busyAction === `booking-${item.id}` ? 'Updating…' : 'Approve'}</button><button type="button" onClick={() => onStatus(item.id, 'Rejected')} disabled={busy}>Reject</button></div>}</td></tr>) : <tr><td colSpan="5"><div className="empty-state"><p>{emptyMessage}</p></div></td></tr>}</tbody></table></div>; }
function Calendar({ bookings, events }) {
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const days = useMemo(() => { const [year, number] = month.split('-').map(Number); const count = new Date(year, number, 0).getDate(); const first = new Date(year, number - 1, 1).getDay(); return [...Array(first).fill(null), ...Array.from({ length: count }, (_, index) => `${month}-${String(index + 1).padStart(2, '0')}`)]; }, [month]);
  function shift(delta) { const date = new Date(`${month}-01T12:00:00`); date.setMonth(date.getMonth() + delta); setMonth(date.toISOString().slice(0, 7)); }
  return <div className="panel"><div className="calendar-head"><button onClick={() => shift(-1)}>←</button><h2>{new Date(`${month}-01T12:00:00`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</h2><button onClick={() => shift(1)}>→</button></div><div className="calendar-grid">{['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => <b key={day}>{day}</b>)}{days.map((day, index) => <div key={day || `blank-${index}`} className={!day ? 'blank' : bookings.some((booking) => booking.date === day && ['Pending', 'Confirmed'].includes(booking.status)) ? 'booked' : ''}>{day && <><strong>{Number(day.slice(-2))}</strong>{bookings.filter((booking) => booking.date === day).map((booking) => <small key={booking.id}>{booking.space} · {booking.status}</small>)}{events.filter((event) => event.date === day).map((event, i) => <small key={`${event.title}-${i}`}>{event.title}</small>)}</>}</div>)}</div></div>;
}
function eventView(event) { return { id: event.id, title: event.title, date: event.event_date, space: event.spaces?.name || 'Venue', description: event.description, public: event.is_public }; }
function EventCards({ events }) {
  const [copied, setCopied] = useState('');
  const [copyError, setCopyError] = useState('');
  async function copyEventLink(id) {
    try {
      await navigator.clipboard.writeText(`${location.origin}/events/${id}`);
      setCopied(id); setCopyError('');
      setTimeout(() => setCopied(''), 2200);
    } catch (reason) { setCopyError(reason.message || 'Could not copy the event link. Please copy it from the address bar.'); }
  }
  if (!events.length) return <div className="empty-state"><p>No venue events have been created yet.</p></div>;
  return <><div className="event-demo-grid">{events.map((event) => <article className="panel" key={event.id}><p className="eyebrow">{dateText(event.date)} · {event.space || 'Venue'} · {event.public ? 'Public' : 'Draft'}</p><h3>{event.title}</h3><p>{event.description}</p><div className="inline-actions"><a className="button button-outline" href={`/events/${event.id}`}>Open event page ↗</a>{event.public && <button type="button" className="button button-outline" onClick={() => copyEventLink(event.id)}>{copied === event.id ? 'Link copied' : 'Copy share link'}</button>}</div></article>)}</div>{copyError && <Feedback type="error" message={copyError} />}</>;
}
function CheckIn() {
  const [code, setCode] = useState(''), [feedback, setFeedback] = useState(null), [busy, setBusy] = useState(false);
  async function check(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true); setFeedback(null);
    try {
      const result = await apiRequest('/api/admin/check-in', { method: 'POST', body: JSON.stringify({ ticketCode: code.trim() }) });
      if (!result.ticket?.ticket_code) throw new Error('The check-in service returned an incomplete response. Verify this ticket in the attendee list.');
      setFeedback({ type: 'success', message: `Entry accepted for ${result.ticket.attendee_name || 'attendee'} · ${result.ticket.ticket_code}.` });
      setCode('');
    } catch (reason) { setFeedback({ type: 'error', message: reason.message || 'Ticket validation failed. Please check the code and try again.' }); }
    finally { setBusy(false); }
  }
  return <div className="panel"><h2>Event <em>check-in</em></h2><form className="form" onSubmit={check} onChange={() => feedback?.type === 'error' && setFeedback(null)} aria-busy={busy}><label><span>Ticket ID <span className="required-mark" aria-hidden="true">*</span></span><input value={code} onChange={(event) => setCode(event.target.value)} placeholder="MK-TKT-…" autoComplete="off" required /></label><button type="submit" className="button button-dark" disabled={busy} aria-busy={busy}>{busy && <Spinner label="Validating ticket" />}{busy ? 'Validating…' : 'Validate ticket ↗'}</button></form>{feedback && <Feedback type={feedback.type} message={feedback.message} />}<p className="muted-copy">Enter a ticket code to validate and mark it used.</p></div>;
}

export function PublicEnquiryForm() {
  const [feedback, setFeedback] = useState(null), [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault(); if (busy) return;
    const form = event.currentTarget; const fields = new FormData(form); setBusy(true); setFeedback(null);
    try {
      const result = await apiRequest('/api/enquiries', { method: 'POST', body: JSON.stringify({ name: fields.get('name'), phone: fields.get('phone'), email: fields.get('email'), eventType: fields.get('eventType'), date: fields.get('date'), guests: fields.get('guests'), message: fields.get('message'), consent: fields.get('consent') === 'on' }) });
      if (!result.enquiry?.id) throw new Error('The enquiry response was incomplete. Check with the venue before sending another request.');
      setFeedback({ type: 'success', message: result.message || 'Enquiry received. This does not confirm a booking.' }); form.reset();
    } catch (reason) { setFeedback({ type: 'error', message: reason.message || 'Your enquiry could not be sent. Your details are still here; please retry.' }); }
    finally { setBusy(false); }
  }
  return <div className="panel"><form className="form form-grid" onSubmit={submit} onChange={() => feedback?.type === 'error' && setFeedback(null)} aria-busy={busy}><p className="required-legend"><span aria-hidden="true">*</span> Required</p><label><span>Your name <span className="required-mark" aria-hidden="true">*</span></span><input name="name" autoComplete="name" minLength="2" maxLength="120" required /></label><label><span>Phone <span className="required-mark" aria-hidden="true">*</span></span><input name="phone" type="tel" autoComplete="tel" required /></label><label><span>Email address</span><input name="email" type="email" autoComplete="email" /></label><label><span>Event type <span className="required-mark" aria-hidden="true">*</span></span><select name="eventType" required>{['Wedding or reception', 'Birthday', 'Baby shower', 'Naming ceremony', 'Engagement', 'Anniversary', 'Corporate event', 'Private gathering', 'Other'].map((type) => <option key={type}>{type}</option>)}</select></label><label><span>Preferred date</span><input name="date" type="date" min={new Date().toISOString().slice(0, 10)} /></label><label><span>Expected guests</span><input name="guests" type="number" min="1" step="1" /></label><label className="full"><span>Tell us about your plans</span><textarea name="message" maxLength="5000" /></label><label className="full checkbox-label"><input type="checkbox" name="consent" required /> I agree that MunaK Event Centre may use these details to respond to my enquiry.</label><button type="submit" className="button button-dark" disabled={busy} aria-busy={busy}>{busy && <Spinner label="Sending enquiry" />}{busy ? 'Sending…' : 'Send enquiry ↗'}</button></form>{feedback && <Feedback type={feedback.type} message={feedback.message} />}</div>;
}

export function EventPublic({ id }) {
  const loadSequence = useRef(0);
  const [event, setEvent] = useState(null), [name, setName] = useState(''), [email, setEmail] = useState(''), [issued, setIssued] = useState(null), [feedback, setFeedback] = useState(null), [busy, setBusy] = useState(false), [loading, setLoading] = useState(true);
  async function loadEvent() {
    const sequence = ++loadSequence.current;
    setLoading(true); setFeedback(null);
    try {
      const result = await apiRequest(`/api/events?id=${encodeURIComponent(id)}`);
      if (sequence !== loadSequence.current) return;
      if (!Array.isArray(result.events)) throw new Error('The event service returned an invalid response. Please retry.');
      setEvent(result.events[0] || false);
    } catch (reason) {
      if (sequence === loadSequence.current) { setEvent(false); setFeedback({ type: 'error', message: reason.message || 'The event could not be loaded. Please retry.' }); }
    } finally {
      if (sequence === loadSequence.current) setLoading(false);
    }
  }
  useEffect(() => { loadEvent(); return () => { loadSequence.current += 1; }; }, [id]);
  async function issue(eventForm) {
    eventForm.preventDefault(); if (busy) return;
    const form = new FormData(eventForm.currentTarget);
    setBusy(true); setFeedback(null);
    try {
      const result = await apiRequest(`/api/events/${id}/tickets`, { method: 'POST', body: JSON.stringify({ ticketTypeId: form.get('ticketType'), name, email }) });
      if (!result.ticket?.ticket_code) throw new Error('The ticket service returned an incomplete response. Check your ticket list before trying again.');
      setIssued(result.ticket); setFeedback({ type: 'success', message: 'Your ticket is ready. Save the ticket code for entry.' });
    } catch (reason) { setFeedback({ type: 'error', message: reason.message || 'Your ticket could not be prepared. Your details are still here; please retry.' }); }
    finally { setBusy(false); }
  }
  if (loading) return <section className="section"><LoadingState label="Loading event details…" /></section>;
  if (!event) return <section className="section"><h1>Event not <em>found.</em></h1>{feedback && <Feedback type={feedback.type} message={feedback.message} />}<button type="button" className="button button-outline" onClick={loadEvent} disabled={loading}>Retry</button></section>;
  const ticketTypes = Array.isArray(event.ticket_types) ? event.ticket_types : [];
  return <section className="section public-event"><p className="eyebrow">MunaK Event Centre · Public event</p><h1>{event.title}</h1><p className="lead">{event.description}</p><div className="panel"><p><b>Date</b> · {dateText(event.event_date)}</p><p><b>Space</b> · {event.spaces?.name || 'Venue'}</p>{ticketTypes.map((type) => <p key={type.id}><b>{type.name}</b> · {Number(type.price) ? money(type.price) : 'No charge'} · capacity {type.capacity}</p>)}{issued ? <TicketCard ticket={{ ...issued, events: { title: event.title }, ticket_types: { name: ticketTypes.find((type) => type.id === issued.ticket_type_id)?.name }, ticket_code: issued.ticket_code }} /> : ticketTypes.length ? <form className="form" onSubmit={issue} onChange={() => feedback?.type === 'error' && setFeedback(null)} aria-busy={busy}><h2>Get your <em>ticket.</em></h2><p className="required-legend"><span aria-hidden="true">*</span> Required</p><label><span>Your name <span className="required-mark" aria-hidden="true">*</span></span><input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required maxLength="120" /></label><label><span>Email <span className="required-mark" aria-hidden="true">*</span></span><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required /></label><label><span>Ticket type <span className="required-mark" aria-hidden="true">*</span></span><select name="ticketType" required>{ticketTypes.map((type) => <option key={type.id} value={type.id}>{type.name} · {Number(type.price) ? money(type.price) : 'No charge'}</option>)}</select></label><button type="submit" className="button button-dark" disabled={busy} aria-busy={busy}>{busy && <Spinner label="Preparing ticket" />}{busy ? 'Preparing ticket…' : 'Get ticket ↗'}</button></form> : <div className="empty-state"><p>Tickets are not currently available for this event.</p></div>}{feedback && <Feedback type={feedback.type} message={feedback.message} />}</div></section>;
}
function TicketCard({ ticket }) { const typeName = ticket.ticket_types?.name || 'Entry'; return <div className="ticket-card"><p className="eyebrow">Your event ticket</p><h2>{ticket.events?.title}</h2><p>{ticket.attendee_name} · {typeName}</p><strong>{ticket.ticket_code}</strong><TicketQR value={ticket.ticket_code} /><a className="button button-outline" href={`/ticket/${ticket.id}`}>Open ticket ↗</a></div>; }
export function TicketPublic({ id }) {
  const loadSequence = useRef(0);
  const [ticket, setTicket] = useState(null), [error, setError] = useState(''), [loading, setLoading] = useState(true);
  async function loadTicket() {
    const sequence = ++loadSequence.current;
    setLoading(true); setError('');
    try {
      const result = await apiRequest(`/api/tickets/${encodeURIComponent(id)}`);
      if (sequence !== loadSequence.current) return;
      if (!result.ticket) throw new Error('Ticket details were not returned. Please retry.');
      setTicket(result.ticket);
    } catch (reason) {
      if (sequence === loadSequence.current) { setTicket(false); setError(reason.message || 'Ticket details could not be loaded. Please retry.'); }
    } finally {
      if (sequence === loadSequence.current) setLoading(false);
    }
  }
  useEffect(() => { loadTicket(); return () => { loadSequence.current += 1; }; }, [id]);
  if (loading) return <section className="section"><LoadingState label="Loading ticket…" /></section>;
  if (!ticket) return <section className="section"><h1>Ticket not <em>found.</em></h1><Feedback type="error" message={error} /><button type="button" className="button button-outline" onClick={loadTicket} disabled={loading}>Retry</button></section>;
  return <section className="section"><TicketCard ticket={ticket} /><Badge>{ticket.checked_in_at ? 'Checked in' : 'Valid for entry'}</Badge><p><a href={`/events/${ticket.event_id}`}>View event details ↗</a></p></section>;
}
function TicketQR({ value }) { const cells = useMemo(() => { let number = 1; for (const character of value) number = (number * 31 + character.charCodeAt(0)) >>> 0; return Array.from({ length: 225 }, () => { number = (number * 1664525 + 1013904223) >>> 0; return (number & 1) === 1; }); }, [value]); return <svg className="ticket-qr" viewBox="0 0 15 15" role="img" aria-label={`Illustrative QR graphic for ticket ${value}`}>{cells.map((on, index) => on && <rect key={index} x={index % 15} y={Math.floor(index / 15)} width="1" height="1" />)}<text x="7.5" y="14.8" textAnchor="middle" fontSize="1.2">TICKET ID</text></svg>; }
