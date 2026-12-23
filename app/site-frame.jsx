'use client';
import { useEffect, useState } from 'react';

const links = [['About', '/about'], ['Services', '/services'], ['Gallery', '/gallery'], ['Contact', '/contact']];
export default function SiteFrame({ children }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const sections = document.querySelectorAll('[data-reveal]');
    const observer = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (entry.isIntersecting) { entry.target.classList.add('is-visible'); observer.unobserve(entry.target); }
    }), { threshold: 0.12 });
    sections.forEach((section) => { section.classList.add('reveal-ready'); observer.observe(section); });
    return () => observer.disconnect();
  }, []);
  return <>
    <a className="skip" href="#main">Skip to content</a>
    <header className="header"><a className="logo" href="/" aria-label="MunaK Event Centre home"><span className="logo-mark">M</span><span><b>MunaK</b><small>EVENT CENTRE</small></span></a>
      <button className="menu-button" aria-label={open ? 'Close navigation' : 'Open navigation'} aria-expanded={open} aria-controls="nav" onClick={() => setOpen(!open)}>{open ? 'Close' : 'Menu'} <span aria-hidden="true">☰</span></button>
      <nav id="nav" className={open ? 'nav nav-open' : 'nav'} aria-label="Main navigation"><a href="/">Home</a>{links.map(([label, href]) => <a key={href} href={href}>{label}</a>)}<a className="nav-cta" href="/booking">Book Now ↗</a></nav>
    </header>
    <main id="main">{children}</main>
    <footer className="footer"><div className="footer-top"><a className="logo footer-logo" href="/"><span className="logo-mark">M</span><span><b>MunaK</b><small>EVENT CENTRE</small></span></a><p>A place for the moments<br/>that matter.</p><a className="button button-light" href="/booking">Book Now ↗</a></div><div className="footer-bottom"><span>© {new Date().getFullYear()} MunaK Event Centre</span><span>Ablekuma New Town · Accra</span><a href="/contact">Map & directions</a><a href="/faq">FAQs</a><a href="/privacy">Privacy</a><a href="/contact">[CLIENT: Phone, email & socials]</a></div></footer>
    <a className="mobile-sticky" href="/booking">Make an enquiry <span>↗</span></a>
  </>;
}
