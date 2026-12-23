'use client';
import { useEffect, useState } from 'react';

const photos = [
  ['photo-1519167758481-83f550bb49b3', 'Concept image of a decorated event hall'],
  ['photo-1464366400600-7168b8af9bc3', 'Concept image of an outdoor event table'],
  ['photo-1519741497674-611481863552', 'Concept image of a wedding reception'],
  ['photo-1507504031003-b417219a0fde', 'Concept image of an event venue'],
  ['photo-1507504031003-b417219a0fde', 'Concept image of a garden reception'],
  ['photo-1519167758481-83f550bb49b3', 'Concept image of a celebration setup'],
];
export function Photo({ index = 0, wide = false, priority = false }) { const [id, alt] = photos[index % photos.length]; const image = (width) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=78`; return <div className={wide ? 'photo photo-wide' : 'photo'}><img src={image(1000)} srcSet={`${image(480)} 480w, ${image(800)} 800w, ${image(1200)} 1200w`} sizes="(max-width: 560px) 94vw, (max-width: 850px) 92vw, 48vw" alt={alt} loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : 'auto'}/><span className="photo-disclaimer">CONCEPT IMAGE · REPLACE WITH APPROVED VENUE PHOTO</span></div>; }
export function Eyebrow({ children }) { return <p className="eyebrow"><span/> {children}</p>; }
export function CTA({ title = 'Tell us what you’re planning.', text = 'Share your event details and management can follow up to discuss the next steps.' }) { return <section className="cta-band"><div><Eyebrow>Start a conversation</Eyebrow><h2>{title}</h2><p>{text}</p></div><a className="button button-light" href="/booking">Make an enquiry ↗</a></section>; }
export function EnquiryForm({ initial = {} }) {
  const [status, setStatus] = useState('');
  const [values, setValues] = useState(initial);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setValues({ eventType: params.get('eventType') || params.get('type') || '', date: params.get('date') || '', guests: params.get('guests') || '', message: params.get('message') || '' });
  }, []);
  return <form className="form" onSubmit={e => { e.preventDefault(); setStatus('This frontend is not connected to the enquiry API yet. Your details were not sent or stored. Please contact the venue using a verified channel once provided.'); }}>
    <div className="form-grid">
      <label>Full name *<input name="name" autoComplete="name" required /></label>
      <label>Phone number *<input name="phone" type="tel" autoComplete="tel" placeholder="e.g. +233…" required pattern="[+()0-9 -]{7,}" /></label>
      <label>Email address<input name="email" type="email" autoComplete="email" /></label>
      <label>Event type *<select name="eventType" required defaultValue={values.eventType || ''}><option value="" disabled>Select event type</option>{['Wedding or reception','Birthday','Baby shower','Naming ceremony','Engagement','Anniversary','Corporate event','Private gathering','Other'].map(v => <option key={v}>{v}</option>)}</select></label>
      <label>Preferred date<input name="date" type="date" defaultValue={values.date || ''}/></label>
      <label>Expected guests<input name="guests" type="number" min="1" defaultValue={values.guests || ''}/></label>
      <label className="full">Additional requirements<textarea name="message" rows="4" defaultValue={values.message || ''}/></label>
      <label className="consent full"><input type="checkbox" required/> I understand this is an enquiry only and management must confirm availability. The form is not connected yet and will not send/store my details. *</label>
    </div>
    <div className="form-actions"><p>Required fields marked *. No booking is confirmed by this form.</p><button className="button button-dark" type="submit">Review enquiry ↗</button></div>
    {status && <p className="form-status" role="status">{status}</p>}
  </form>;
}
