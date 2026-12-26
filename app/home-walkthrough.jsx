'use client';

import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';

const Hall3D = dynamic(() => import('./hall-3d'), { ssr: false });

const scenes = [
  { name:'Wedding', line:'Round tables, a clear aisle and a floral welcome.', type:'Wedding reception', background:'#14241b', photo:'/hall-fallback.svg' },
  { name:'Conference', line:'Rows face the stage, podium and presentation screen.', type:'Conference', background:'#182522', photo:'/hall-fallback.svg' },
  { name:'Party', line:'A dance floor takes centre stage, with a DJ booth ready.', type:'Birthday celebration', background:'#26192d', photo:'/hall-fallback.svg' },
  { name:'Concert', line:'A broad stage, speakers and open space for the crowd.', type:'Concert', background:'#17152a', photo:'/hall-fallback.svg' },
  { name:'Funeral reception', line:'Quiet rows and a simple memorial table leave room to gather.', type:'Funeral reception', background:'#202421', photo:'/hall-fallback.svg' },
];

export default function HomeWalkthrough() {
  const transformRef = useRef(null);
  const progressRef = useRef(0);
  const [scene, setScene] = useState(0);
  const [active, setActive] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [webgl, setWebgl] = useState(false);
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    const root = transformRef.current;
    if (!root) return;
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(motionQuery.matches);
    const viewportQuery = window.matchMedia('(max-width: 700px)');
    setMobile(viewportQuery.matches);
    const setViewport = () => setMobile(viewportQuery.matches);
    viewportQuery.addEventListener('change', setViewport);
    try { const canvas = document.createElement('canvas'); setWebgl(Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'))); } catch { setWebgl(false); }
    const observer = new IntersectionObserver(([entry]) => setActive(entry.isIntersecting), { rootMargin: '120px 0px' });
    observer.observe(root);
    let ticking = false;
    let animationFrame = 0;
    const update = () => {
      if (ticking) return;
      ticking = true;
      animationFrame = requestAnimationFrame(() => {
        const available = root.offsetHeight - window.innerHeight;
        const progress = motionQuery.matches ? 0 : available > 0 ? Math.max(0, Math.min(4, -root.getBoundingClientRect().top / available * 4)) : 0;
        progressRef.current = progress;
        const next = Math.min(4, Math.floor(progress));
        setScene((value) => value === next ? value : next);
        ticking = false;
      });
    };
    const updateMotionPreference = () => { setReduced(motionQuery.matches); update(); };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    motionQuery.addEventListener('change', updateMotionPreference);
    return () => { observer.disconnect(); window.removeEventListener('scroll', update); window.removeEventListener('resize', update); motionQuery.removeEventListener('change', updateMotionPreference); viewportQuery.removeEventListener('change', setViewport); cancelAnimationFrame(animationFrame); };
  }, []);

  return <>
    <section className="cinema-hero" aria-labelledby="home-title">
      <div className="hero-light" aria-hidden="true" />
      <img className="cinema-image" src="https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=2200&q=82" alt="Concept photograph of an event hall prepared for a celebration; not a photograph of MunaK" fetchPriority="high" />
      <div className="cinema-shade" />
      <div className="cinema-copy"><p className="cinema-eyebrow">MunaK Event Centre · Ablekuma New Town, Accra</p><h1 id="home-title"><span>Imagine event</span><span>setups <em>at MunaK.</em></span></h1><p className="cinema-deck">Explore illustrative event setups. Ask management whether MunaK has a space that suits your plans.</p><div className="cinema-actions"><a className="button button-light" href="/booking">Book Now <span aria-hidden="true">↗</span></a><a className="cinema-tour" href="#transformation">Explore layout concepts <span aria-hidden="true">↓</span></a></div></div>
      <span className="cinema-index">A PLACE FOR YOUR NEXT GATHERING</span><span className="cinema-disclaimer">Illustrative event setup · not a photograph of MunaK</span>
    </section>
    <section className={`transformation transform-scene-${scene}`} style={{ '--scene-bg': scenes[scene].background }} id="transformation" ref={transformRef} aria-label="Explore five illustrative event setup concepts">
      <div className="transform-sticky">
        <div className="transform-copy"><div className="transform-heading"><p className="cinema-eyebrow">Illustrative layouts</p><h2>Five ideas for<br/><em>your gathering.</em></h2><p className="transform-note">Scroll to move through the setups.</p></div>
          <div className="transform-caption" aria-live="polite"><div key={scene} className="transform-caption-copy"><span className="scene-counter">0{scene + 1} / 05</span><h3>{scenes[scene].name}</h3><p>{scenes[scene].line}</p></div><a className="button button-light" href={`/booking?eventType=${encodeURIComponent(scenes[scene].type)}#blueprint`}>Plan this setup <span aria-hidden="true">↗</span></a></div>
        </div>
        <div className="transform-art" style={{ '--scene-bg': scenes[scene].background }}>
          {active && !reduced && webgl ? <Hall3D progressRef={progressRef} mobile={mobile}/> : <div className="hall-still" style={{ backgroundImage: `linear-gradient(120deg,${scenes[scene].background}66,${scenes[scene].background}55),url("${scenes[scene].photo}")` }} role="img" aria-label={`${scenes[scene].name} event hall setup`}><span>CONCEPT SETUP · {scenes[scene].name.toUpperCase()}</span></div>}
        </div>
        <div className="transform-progress" aria-hidden="true"><span style={{ transform: `scaleX(${(scene + 1) / 5})` }}/></div>
      </div>
    </section>
  </>;
}
