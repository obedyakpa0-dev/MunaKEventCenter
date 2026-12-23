import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import { Resend } from 'resend';
import Enquiry from './models/Enquiry.js';

const app = express();
const port = process.env.PORT || 4000;
const configured = ['MONGODB_URI', 'RESEND_API_KEY', 'MAIL_FROM', 'MANAGEMENT_EMAIL'].every((key) => process.env[key]);
if (!configured) console.warn('Enquiry API is not ready: configure MongoDB and Resend environment variables.');

app.disable('x-powered-by');
app.use(cors({ origin: process.env.FRONTEND_ORIGIN || 'http://localhost:3000' }));
app.use(express.json({ limit: '20kb' }));
app.use('/api/enquiries', rateLimit({ windowMs: 15 * 60 * 1000, limit: 12, standardHeaders: 'draft-7', legacyHeaders: false }));

app.get('/health', (_req, res) => res.json({ ok: true, enquiriesReady: configured && mongoose.connection.readyState === 1 }));
app.post('/api/enquiries', async (req, res) => {
  if (!configured || mongoose.connection.readyState !== 1) return res.status(503).json({ error: 'Enquiry service is not configured. Please contact the venue directly.' });
  const { name, phone, email, eventType, date, guests, message, consent } = req.body || {};
  const phoneValid = typeof phone === 'string' && /^[+()\d\s-]{7,32}$/.test(phone.trim());
  const emailValid = !email || (typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email));
  const guestNumber = guests === '' || guests == null ? undefined : Number(guests);
  if (typeof name !== 'string' || name.trim().length < 2 || !phoneValid || !emailValid || typeof eventType !== 'string' || !eventType.trim() || !consent || (guestNumber !== undefined && (!Number.isInteger(guestNumber) || guestNumber < 1))) {
    return res.status(400).json({ error: 'Please check the required fields and privacy acknowledgement.' });
  }
  const eventDate = date ? new Date(date) : undefined;
  if (date && Number.isNaN(eventDate.getTime())) return res.status(400).json({ error: 'Please enter a valid preferred date.' });
  let enquiry;
  try {
    enquiry = await Enquiry.create({ customerName: name.trim(), phone: phone.trim(), email: email || undefined, eventType: eventType.trim(), eventDate, guestCount: guestNumber, message: typeof message === 'string' ? message.trim() : '' });
  } catch (error) {
    console.error('Enquiry storage failed', error.message);
    return res.status(503).json({ error: 'We could not save the enquiry. Please try a verified contact channel.' });
  }
  try {
    const resend = new Resend(process.env.RESEND_API_KEY);
    await resend.emails.send({ from: process.env.MAIL_FROM, to: process.env.MANAGEMENT_EMAIL, subject: `New MunaK event enquiry (${enquiry._id})`, text: `Name: ${enquiry.customerName}\nPhone: ${enquiry.phone}\nEmail: ${enquiry.email || 'Not supplied'}\nEvent: ${enquiry.eventType}\nPreferred date: ${enquiry.eventDate || 'Not supplied'}\nGuests: ${enquiry.guestCount || 'Not supplied'}\nDetails: ${enquiry.message || 'None'}\n\nA preferred date is not confirmation. Check availability manually.` });
    return res.status(201).json({ message: 'Enquiry received. Management will check availability and follow up. This does not confirm a booking.' });
  } catch (error) {
    console.error(`Enquiry ${enquiry._id} was saved but management notification failed`, error.message);
    return res.status(202).json({ message: 'The enquiry was saved, but management notification needs follow-up. Please also use a verified contact channel.' });
  }
});

app.use((error, _req, res, _next) => { console.error('API request failed', error.message); res.status(400).json({ error: 'Invalid request.' }); });

if (process.env.MONGODB_URI) mongoose.connect(process.env.MONGODB_URI).catch((error) => console.error('Database connection failed', error.message));
app.listen(port, () => console.log(`MunaK enquiry API listening on ${port}`));
