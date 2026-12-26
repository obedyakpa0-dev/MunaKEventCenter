'use client';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';

const links = [['About', '/about'], ['Services', '/services'], ['Gallery', '/gallery'], ['Contact', '/contact']];
export default function SiteFrame({ children }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  useEffect(() => {
    const updateHeader = () => setScrolled(window.scrollY > 36);
    updateHeader();
    window.addEventListener('scroll', updateHeader, { passive: true });
    return () => window.removeEventListener('scroll', updateHeader);
  }, []);
  useEffect(() => {
    setOpen(false);
  }, [pathname]);
  const isManagementPath = pathname === '/admin' || pathname === '/checkin';
  return <div className={`site-frame${isManagementPath ? ' site-frame-admin' : ''}`}>
    <a className="skip" href="#main">Skip to content</a>
    <header className={`header${pathname === '/' ? ` header-home${scrolled ? ' header-solid' : ''}` : ''}`}><a className="logo" href="/" aria-label="MunaK Event Centre home"><span className="logo-mark">M</span><span><b>MunaK</b><small>EVENT CENTRE</small></span></a>
      <button className="menu-button" aria-label={open ? 'Close navigation' : 'Open navigation'} aria-expanded={open} aria-controls="nav" onClick={() => setOpen(!open)}>{open ? 'Close' : 'Menu'} <span aria-hidden="true">☰</span></button>
      <nav id="nav" className={open ? 'nav nav-open' : 'nav'} aria-label="Main navigation"><a href="/" aria-current={pathname === '/' ? 'page' : undefined}>Home</a>{links.map(([label, href]) => <a key={href} href={href} aria-current={pathname === href ? 'page' : undefined}>{label}</a>)}<a className="nav-cta" href="/booking">Book Now ↗</a></nav>
    </header>
    <main id="main">{children}</main>
    <footer className="footer"><div className="footer-top"><a className="logo footer-logo" href="/"><span className="logo-mark">M</span><span><b>MunaK</b><small>EVENT CENTRE</small></span></a><p>A place for the moments<br/>that matter.</p><a className="button button-light" href="/booking">Book Now ↗</a></div><div className="footer-bottom"><span>© {new Date().getFullYear()} MunaK Event Centre</span><span>Ablekuma Abase Rd · Ablekuma New Town · Accra</span><a href="/contact">Map & directions</a><a href="/faq">FAQs</a><a href="/privacy">Privacy</a><a href="/contact#enquiries">Send an enquiry</a></div></footer>
    <a className="mobile-sticky" href="/booking">Make an enquiry <span>↗</span></a>
  </div>;
}
