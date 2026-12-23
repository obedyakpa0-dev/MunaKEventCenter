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
