'use client';
import { useEffect, useMemo, useState } from 'react';
import { Eyebrow } from '../components';
import { apiRequest } from '../lib/supabase';
import { Feedback, LoadingState, Spinner } from '../feedback';
function floorPlan(style, guests) {
  const count = Math.max(1, Math.min(24, Math.ceil((Number(guests)||1) / (style === 'banquet' ? 8 : style === 'classroom' ? 6 : 10))));
  const nodes = [];
  const rows = Math.ceil(count / 4);
  const rowGap = Math.min(112, 220 / Math.max(1, rows - 1));
  for (let i=0;i<count;i++) {
    const x=95+(i%4)*145, y=168+Math.floor(i/4)*rowGap;
    if (style === 'theatre') {
      for(let c=-1;c<=1;c++) nodes.push(<rect key={`${i}-${c}`} x={x+c*18-7} y={y-6} width="14" height="12" rx="2" className="chair"/>);
      nodes.push(<rect key={`row-${i}`} x={x-39} y={y+10} width="78" height="2" className="line-seat"/>);
    } else if (style === 'classroom') {
      nodes.push(<rect key={`d-${i}`} x={x-34} y={y-15} width="68" height="30" rx="3" className="table"/>);
      nodes.push(<rect key={`c-${i}`} x={x-7} y={y+19} width="14" height="12" rx="2" className="chair"/>);
    } else if (style === 'cocktail') {
      nodes.push(<circle key={`t-${i}`} cx={x} cy={y} r="21" className="table"/>);
      for(let a=0;a<4;a++){const rad=a*Math.PI/2; nodes.push(<rect key={`c-${i}-${a}`} x={x+Math.cos(rad)*31-6} y={y+Math.sin(rad)*31-5} width="12" height="10" rx="2" className="chair"/>);}
    } else {
      nodes.push(<circle key={`t-${i}`} cx={x} cy={y} r="25" className="table"/>);
      for(let a=0;a<8;a++){const rad=a*Math.PI/4; nodes.push(<rect key={`c-${i}-${a}`} x={x+Math.cos(rad)*37-5} y={y+Math.sin(rad)*37-5} width="10" height="10" rx="2" className="chair"/>);}
    }
  }
  return nodes;
}
export default function Plan() {
 const [eventType,setEventType]=useState('Wedding or reception'),[guests,setGuests]=useState('80'),[date,setDate]=useState(''),[style,setStyle]=useState('banquet'),[services,setServices]=useState([]),[copied,setCopied]=useState(''),[copying,setCopying]=useState(''),[copyError,setCopyError]=useState(''),[spaces,setSpaces]=useState([]),[spaceError,setSpaceError]=useState(''),[spacesLoading,setSpacesLoading]=useState(true),[spaceRetry,setSpaceRetry]=useState(0);
 useEffect(()=>{let active=true;async function loadSpaces(){setSpacesLoading(true);setSpaceError('');try{const result=await apiRequest('/api/spaces');if(!Array.isArray(result.spaces))throw new Error('Venue space information returned an invalid response.');if(active)setSpaces(result.spaces)}catch(error){if(active)setSpaceError(error.message||'Venue space information could not be loaded.')}finally{if(active)setSpacesLoading(false)}}loadSpaces();return()=>{active=false}},[spaceRetry]);
 useEffect(()=>{const p=new URLSearchParams(location.search);if(p.get('type'))setEventType(p.get('type'));if(p.get('guests'))setGuests(p.get('guests'));if(p.get('date'))setDate(p.get('date'));if(p.get('style'))setStyle(p.get('style'));if(p.get('services'))setServices(p.get('services').split(',').filter(Boolean));},[]);
 const summary=useMemo(()=>`Event Blueprint: ${eventType}; ${guests||'guest count not set'} guests; preferred date ${date||'not set'}; ${style} seating; services ${services.join(', ')||'none selected'}. Space recommendation and capacity require management confirmation. Date is a preference only.`,[eventType,guests,date,style,services]);
 const guestNumber = Number(guests);
 const suitableSpaces = spaces.filter((space) => space.capacity && guestNumber > 0 && guestNumber <= space.capacity).sort((a,b) => a.capacity-b.capacity);
 const overCapacity = spaces.length > 0 && guestNumber > 0 && !suitableSpaces.length && spaces.every((space) => space.capacity && guestNumber > space.capacity);
 function toggle(item){setServices(s=>s.includes(item)?s.filter(x=>x!==item):[...s,item]);}
 function link(){const p=new URLSearchParams({type:eventType,guests,date,style,services:services.join(',')});return `${location.origin}/booking?${p}#blueprint`;}
 async function copyText(value, kind){if(copying)return;setCopying(kind);setCopyError('');try{await navigator.clipboard.writeText(value);setCopied(kind);setTimeout(()=>setCopied(''),2200);}catch(error){setCopyError(error.message||'Clipboard access is unavailable. You can select and copy the text manually.')}finally{setCopying('')}}
 async function share(){await copyText(link(),'link')}
 async function copySummary(){await copyText(summary,'summary')}
 return <>
  <section className="page-hero"><Eyebrow>Event Blueprint</Eyebrow><h1>Picture your<br/><em>event layout.</em></h1><p className="lead">Try a seating concept and carry its details into an enquiry. This is a planning aid, not a booking or availability check.</p></section>
  <section className="blueprint section"><div className="blueprint-controls"><Eyebrow>Your event</Eyebrow><h2>Start with <em>the details.</em></h2>
   <label>Event type<select value={eventType} onChange={e=>setEventType(e.target.value)}>{['Wedding or reception','Birthday','Baby shower','Naming ceremony','Engagement','Anniversary','Corporate event','Private gathering','Other'].map(x=><option key={x}>{x}</option>)}</select></label>
   <label>Guest count<input type="number" min="1" value={guests} onChange={e=>setGuests(e.target.value)}/></label>
   <label>Preferred event date<input type="date" value={date} onChange={e=>setDate(e.target.value)}/><small>Date is a preference only. This does not show availability.</small></label>
   <label>Seating style<select value={style} onChange={e=>setStyle(e.target.value)}><option value="banquet">Banquet</option><option value="theatre">Theatre</option><option value="classroom">Classroom</option><option value="cocktail">Cocktail</option></select></label>
   <fieldset><legend>Services to ask about</legend>{['Catering','Decor','Sound'].map(x=><label className="check-service" key={x}><input type="checkbox" checked={services.includes(x)} onChange={()=>toggle(x)}/>{x} <small>(availability unconfirmed)</small></label>)}</fieldset>
   <div className="recommendation"><b>Space recommendation</b>{spacesLoading?<LoadingState label="Checking listed spaces…"/>:suitableSpaces.length?<p>{suitableSpaces[0].name}</p>:<p>{spaces.length?'No listed space capacity currently fits this guest count. Management must confirm.':'No venue spaces are currently listed.'}</p>}{!spacesLoading&&spaceError&&<><Feedback type="error" message={`Space recommendations are unavailable: ${spaceError}`} /><button type="button" className="button button-outline" onClick={()=>setSpaceRetry(value=>value+1)}>Retry space information</button></>}{!spacesLoading&&!spaceError&&overCapacity&&<span className="warning">Guest count is over the largest listed space capacity. Please contact management.</span>}{!spacesLoading&&!spaceError&&suitableSpaces.length>0&&<span>Management must confirm capacity and availability.</span>}</div>
  </div><div className="blueprint-plan"><div className="plan-heading"><div><Eyebrow>Concept floor plan</Eyebrow><h2>{style} <em>layout</em></h2></div><span>{guests||0} guests · indicative</span></div>
   <svg viewBox="0 0 700 470" role="img" aria-label={`Concept ${style} seating layout for ${guests} guests, with stage and dance floor`} className="floor-svg"><rect x="12" y="12" width="676" height="446" rx="2" className="room"/><rect x="270" y="27" width="160" height="46" className="stage"/><text x="350" y="55" textAnchor="middle" className="svg-label">STAGE</text><rect x="265" y="86" width="170" height="44" className="dance"/><text x="350" y="113" textAnchor="middle" className="svg-label">DANCE FLOOR</text><g>{floorPlan(style,guests)}</g><text x="35" y="440" className="svg-caption">SCHEMATIC LAYOUT · NOT TO SCALE</text></svg>
   <p className="floor-note">The diagram updates with guest count and seating style. It is not a measured venue plan. Tables/chairs are illustrative.</p>
   <div className="plan-actions"><button type="button" className="button button-dark" onClick={share} disabled={Boolean(copying)} aria-busy={copying==='link'}>{copying==='link'&&<Spinner label="Copying plan link"/>}{copied==='link'?'Link copied':copying==='link'?'Copying…':'Copy shareable plan link ↗'}</button><a className="button button-outline" href={`/booking?${new URLSearchParams({eventType,guests,date,message:summary})}#blueprint`}>Add to booking request ↗</a><button type="button" className="button button-outline" onClick={copySummary} disabled={Boolean(copying)} aria-busy={copying==='summary'}>{copying==='summary'&&<Spinner label="Copying event summary"/>}{copied==='summary'?'Summary copied':copying==='summary'?'Copying…':'Copy summary for WhatsApp ↗'}</button><p className="pending-copy">WhatsApp cannot open without the verified business number. The summary can be copied now.</p>{copyError&&<Feedback type="error" message={copyError}/>}</div>
  </div></section>
 </>;
}
