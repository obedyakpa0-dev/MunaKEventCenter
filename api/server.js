import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { Resend } from 'resend';
import { supabase, supabaseReady } from './src/lib/supabase.js';
import { requireUser, requireAdmin } from './src/middleware/auth.js';
import { validateEnquiry } from './src/validation/enquiries.js';

const app = express();
const port = Number(process.env.PORT || 4000);
app.disable('x-powered-by');
app.use(cors({ origin: process.env.FRONTEND_ORIGIN || 'http://localhost:3000' }));
app.use(express.json({ limit: '20kb' }));
app.use('/api/enquiries', rateLimit({ windowMs: 15 * 60 * 1000, limit: 12, standardHeaders: 'draft-7', legacyHeaders: false }));
app.use('/api/bookings', rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: 'draft-7', legacyHeaders: false }));

app.get('/health', endpoint(async (_req, res) => {
  let databaseReady = false;
  if (supabaseReady) {
    const { error } = await supabase.from('spaces').select('id', { head: true, count: 'exact' });
    databaseReady = !error;
  }
  res.json({ ok: true, supabaseConfigured: supabaseReady, databaseReady });
}));

app.get('/api/spaces', endpoint(async (_req, res) => {
  if (!supabaseReady) return unavailable(res);
  const { data, error } = await supabase.from('spaces').select('id,name,capacity,description,is_active').eq('is_active', true).order('sort_order');
  if (error) return databaseError(res, error);
  return res.json({ spaces: data });
}));

app.get('/api/events', endpoint(async (req, res) => {
  if (!supabaseReady) return unavailable(res);
  let query = supabase.from('events').select('id,title,event_date,space_id,description,is_public,spaces(name),ticket_types(id,name,price,capacity)').eq('is_public', true).order('event_date');
  if (req.query.id) query = query.eq('id', req.query.id);
  const { data, error } = await query;
  if (error) return databaseError(res, error);
  return res.json({ events: data });
}));

app.get('/api/tickets/:id', endpoint(async (req, res) => {
  if (!supabaseReady) return unavailable(res);
  const { data, error } = await supabase.from('tickets').select('id,ticket_code,event_id,attendee_name,price_paid,checked_in_at,events(title,event_date),ticket_types(name)').eq('id', req.params.id).maybeSingle();
  if (error) return databaseError(res, error);
  if (!data) return res.status(404).json({ error: 'Ticket not found.' });
  return res.json({ ticket: data });
}));

app.post('/api/events/:id/tickets', endpoint(async (req, res) => {
  if (!supabaseReady) return unavailable(res);
  const { ticketTypeId, name, email } = req.body || {};
  if (typeof ticketTypeId !== 'string' || typeof name !== 'string' || name.trim().length < 2 || name.length > 120 || typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return res.status(400).json({ error: 'Provide your name, email, and a valid ticket type.' });
  }
  const { data, error } = await supabase.rpc('issue_ticket', { p_event_id: req.params.id, p_ticket_type_id: ticketTypeId, p_attendee_name: name.trim(), p_attendee_email: email.trim().toLowerCase() });
  if (error) {
    if (error.code === 'P0001') return res.status(409).json({ error: error.message });
    return databaseError(res, error);
  }
  return res.status(201).json({ ticket: data });
}));

app.post('/api/enquiries', endpoint(async (req, res) => {
  if (!supabaseReady) return unavailable(res);
  const result = validateEnquiry(req.body);
  if (result.error) return res.status(400).json({ error: result.error });
  const input = result.value;
  const { data: enquiry, error } = await supabase.from('enquiries').insert({
    customer_name: input.name,
    phone: input.phone,
    email: input.email || null,
    event_type: input.eventType,
    event_date: input.date || null,
    guest_count: input.guests || null,
    message: input.message,
  }).select('id,customer_name,phone,email,event_type,event_date,guest_count,message,status,created_at').single();
  if (error) return databaseError(res, error);

  if (process.env.RESEND_API_KEY && process.env.MAIL_FROM && process.env.MANAGEMENT_EMAIL) {
    try {
      const date = enquiry.event_date || 'Not supplied';
      await new Resend(process.env.RESEND_API_KEY).emails.send({
        from: process.env.MAIL_FROM,
        to: process.env.MANAGEMENT_EMAIL,
        subject: `New MunaK event enquiry (${enquiry.id})`,
        text: `Name: ${enquiry.customer_name}\nPhone: ${enquiry.phone}\nEmail: ${enquiry.email || 'Not supplied'}\nEvent: ${enquiry.event_type}\nPreferred date: ${date}\nGuests: ${enquiry.guest_count || 'Not supplied'}\nDetails: ${enquiry.message || 'None'}\n\nA preferred date is not confirmation. Check availability manually.`,
      });
    } catch (error) {
      console.error(`Enquiry ${enquiry.id} saved; notification failed`, error.message);
      return res.status(202).json({ enquiry, message: 'Enquiry saved. Management notification needs follow-up.' });
    }
  }
  return res.status(201).json({ enquiry, message: 'Enquiry received. This does not confirm a booking.' });
}));

app.get('/api/bookings', requireUser, endpoint(async (req, res) => {
  const query = supabase.from('bookings').select('*,spaces(id,name,capacity),payments(amount)').eq('customer_id', req.user.id).order('created_at', { ascending: false });
  const { data, error } = await query;
  if (error) return databaseError(res, error);
  return res.json({ bookings: data });
}));

app.post('/api/bookings', requireUser, endpoint(async (req, res) => {
  const { spaceId, eventType, eventDate, guestCount, blueprintNotes = '' } = req.body || {};
  const guests = Number(guestCount);
  if (!spaceId || typeof eventType !== 'string' || !eventType.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(eventDate || '') || !Number.isInteger(guests) || guests < 1 || typeof blueprintNotes !== 'string' || blueprintNotes.length > 5000) {
    return res.status(400).json({ error: 'Provide a valid space, event type, date, guest count, and layout note.' });
  }
  const { data, error } = await supabase.rpc('request_booking', {
    p_customer_id: req.user.id,
    p_space_id: spaceId,
    p_event_type: eventType.trim(),
    p_event_date: eventDate,
    p_guest_count: guests,
    p_blueprint_notes: blueprintNotes.trim(),
  });
  if (error) {
    if (error.code === 'P0001') return res.status(409).json({ error: error.message });
    return databaseError(res, error);
  }
  return res.status(201).json({ booking: data });
}));

app.patch('/api/bookings/:id/cancel', requireUser, endpoint(async (req, res) => {
  const { data, error } = await supabase.from('bookings').update({ status: 'cancelled' })
    .eq('id', req.params.id).eq('customer_id', req.user.id).in('status', ['pending', 'confirmed'])
    .select('*').maybeSingle();
  if (error) return databaseError(res, error);
  if (!data) return res.status(404).json({ error: 'Booking not found or can no longer be cancelled.' });
  return res.json({ booking: data });
}));

app.get('/api/my/tickets', requireUser, endpoint(async (req, res) => {
  const { data, error } = await supabase.from('tickets').select('id,ticket_code,event_id,attendee_name,attendee_email,price_paid,checked_in_at,events(title,event_date),ticket_types(name)').eq('attendee_email', req.user.email).order('created_at', { ascending: false });
  if (error) return databaseError(res, error);
  return res.json({ tickets: data });
}));

app.post('/api/event-requests', requireUser, endpoint(async (req, res) => {
  const { bookingId, title, eventDate, description } = req.body || {};
  if (typeof bookingId !== 'string' || typeof title !== 'string' || !title.trim() || title.length > 160 || !/^\d{4}-\d{2}-\d{2}$/.test(eventDate || '') || typeof description !== 'string' || description.length > 5000) return res.status(400).json({ error: 'Check the event suggestion details.' });
  const { data: booking, error: bookingError } = await supabase.from('bookings').select('id').eq('id', bookingId).eq('customer_id', req.user.id).eq('status', 'confirmed').maybeSingle();
  if (bookingError) return databaseError(res, bookingError);
  if (!booking) return res.status(403).json({ error: 'An approved booking is required to suggest an event.' });
  const { data, error } = await supabase.from('event_requests').insert({ booking_id: bookingId, customer_id: req.user.id, title: title.trim(), event_date: eventDate, description: description.trim() }).select('*').single();
  if (error) return databaseError(res, error);
  return res.status(201).json({ eventRequest: data });
}));

app.get('/api/admin/bookings', requireAdmin, endpoint(async (_req, res) => {
  const { data, error } = await supabase.from('bookings').select('*,spaces(name),profiles:profiles!bookings_customer_id_fkey(full_name,email)').order('created_at', { ascending: false });
  if (error) return databaseError(res, error);
  return res.json({ bookings: data });
}));

app.patch('/api/admin/bookings/:id/status', requireAdmin, endpoint(async (req, res) => {
  const allowed = ['confirmed', 'rejected', 'cancelled'];
  if (!allowed.includes(req.body?.status)) return res.status(400).json({ error: `Status must be one of: ${allowed.join(', ')}.` });
  const { data, error } = await supabase.from('bookings').update({ status: req.body.status })
    .eq('id', req.params.id).eq('status', 'pending').select('*').maybeSingle();
  if (error) return databaseError(res, error);
  if (!data) return res.status(404).json({ error: 'Pending booking not found.' });
  return res.json({ booking: data });
}));

app.get('/api/admin/dashboard', requireAdmin, endpoint(async (_req, res) => {
  const [bookings, spaces, events, requests, payments, tickets, enquiries, availability] = await Promise.all([
    supabase.from('bookings').select('*,spaces(name),profiles:profiles!bookings_customer_id_fkey(full_name,email)').order('created_at', { ascending: false }),
    supabase.from('spaces').select('*').order('sort_order'),
    supabase.from('events').select('*,spaces(name),ticket_types(*)').order('event_date'),
    supabase.from('event_requests').select('*,profiles:profiles!event_requests_customer_id_fkey(full_name,email)').order('created_at', { ascending: false }),
    supabase.from('payments').select('*').order('paid_at', { ascending: false }),
    supabase.from('tickets').select('id,ticket_code,event_id,attendee_name,attendee_email,checked_in_at'),
    supabase.from('enquiries').select('*').order('created_at', { ascending: false }),
    supabase.from('availability_overrides').select('*'),
  ]);
  const errors = [bookings, spaces, events, requests, payments, tickets, enquiries, availability].filter((result) => result.error);
  if (errors.length) return databaseError(res, errors[0].error);
  return res.json({ bookings: bookings.data, spaces: spaces.data, events: events.data, eventRequests: requests.data, payments: payments.data, tickets: tickets.data, enquiries: enquiries.data, availability: availability.data });
}));

app.put('/api/admin/availability', requireAdmin, endpoint(async (req, res) => {
  const { spaceId, date, isAvailable, note = '' } = req.body || {};
  if (typeof spaceId !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date || '') || typeof isAvailable !== 'boolean' || typeof note !== 'string' || note.length > 500) return res.status(400).json({ error: 'Provide a space, valid date, availability state, and short note.' });
  const { data, error } = await supabase.from('availability_overrides').upsert({ space_id: spaceId, event_date: date, is_available: isAvailable, note: note.trim(), created_by: req.user.id }, { onConflict: 'space_id,event_date' }).select('*').single();
  if (error) return databaseError(res, error);
  return res.json({ availability: data });
}));

app.post('/api/admin/payments', requireAdmin, endpoint(async (req, res) => {
  const { bookingId, amount, method, note = '' } = req.body || {};
  if (typeof bookingId !== 'string' || !Number.isFinite(Number(amount)) || Number(amount) <= 0 || typeof method !== 'string' || !method.trim() || typeof note !== 'string' || note.length > 1000) return res.status(400).json({ error: 'Provide a booking, positive payment amount, method, and optional note.' });
  const { data, error } = await supabase.from('payments').insert({ booking_id: bookingId, amount: Number(amount), method: method.trim(), note: note.trim(), recorded_by: req.user.id }).select('*').single();
  if (error) return databaseError(res, error);
  return res.status(201).json({ payment: data });
}));

app.post('/api/admin/events', requireAdmin, endpoint(async (req, res) => {
  const { title, eventDate, spaceId, description, isPublic, ticketTypes = [] } = req.body || {};
  if (typeof title !== 'string' || !title.trim() || title.length > 160 || !/^\d{4}-\d{2}-\d{2}$/.test(eventDate || '') || typeof description !== 'string' || !Array.isArray(ticketTypes) || ticketTypes.length > 10 || ticketTypes.some((type) => typeof type.name !== 'string' || !type.name.trim() || !Number.isFinite(Number(type.price)) || Number(type.price) < 0 || !Number.isInteger(Number(type.capacity)) || Number(type.capacity) < 1)) return res.status(400).json({ error: 'Check the event details and ticket type limits.' });
  const { data: event, error } = await supabase.from('events').insert({ title: title.trim(), event_date: eventDate, space_id: spaceId || null, description: description.trim(), is_public: Boolean(isPublic), created_by: req.user.id }).select('*').single();
  if (error) return databaseError(res, error);
  if (ticketTypes.length) {
    const { error: ticketError } = await supabase.from('ticket_types').insert(ticketTypes.map((type) => ({ event_id: event.id, name: type.name.trim(), price: Number(type.price), capacity: Number(type.capacity) })));
    if (ticketError) {
      await supabase.from('events').delete().eq('id', event.id);
      return databaseError(res, ticketError);
    }
  }
  return res.status(201).json({ event });
}));

app.post('/api/admin/check-in', requireAdmin, endpoint(async (req, res) => {
  const code = typeof req.body?.ticketCode === 'string' ? req.body.ticketCode.trim() : '';
  if (!code || code.length > 40) return res.status(400).json({ error: 'Enter a valid ticket code.' });
  const { data, error } = await supabase.rpc('check_in_ticket', { p_ticket_code: code });
  if (error) {
    if (error.code === 'P0001') return res.status(409).json({ error: error.message });
    return databaseError(res, error);
  }
  return res.json({ ticket: data });
}));

app.patch('/api/admin/event-requests/:id/status', requireAdmin, endpoint(async (req, res) => {
  const { status } = req.body || {};
  if (!['approved', 'rejected'].includes(status)) return res.status(400).json({ error: 'Status must be approved or rejected.' });
  const { data: request, error } = await supabase.from('event_requests').update({ status, reviewed_by: req.user.id }).eq('id', req.params.id).eq('status', 'pending').select('*').maybeSingle();
  if (error) return databaseError(res, error);
  if (!request) return res.status(404).json({ error: 'Pending event request not found.' });
  if (status === 'approved') {
    const { data: booking } = await supabase.from('bookings').select('space_id').eq('id', request.booking_id).maybeSingle();
    const { data: event, error: eventError } = await supabase.from('events').insert({ title: request.title, event_date: request.event_date, space_id: booking?.space_id || null, description: request.description, is_public: true, created_by: req.user.id }).select('id').single();
    if (eventError) return databaseError(res, eventError);
    const { error: typeError } = await supabase.from('ticket_types').insert({ event_id: event.id, name: 'General entry', price: 0, capacity: 80 });
    if (typeError) return databaseError(res, typeError);
  }
  return res.json({ eventRequest: request });
}));

app.use((error, _req, res, _next) => {
  console.error('API request failed', error.message);
  res.status(400).json({ error: 'Invalid request.' });
});
app.listen(port, () => console.log(`MunaK API listening on ${port}; Supabase configured: ${supabaseReady}`));

function unavailable(res) {
  return res.status(503).json({ error: 'Supabase is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.' });
}
function databaseError(res, error) {
  console.error('Supabase request failed', error.message);
  return res.status(503).json({ error: 'The service could not complete this request. Please try again shortly.' });
}
function endpoint(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}
