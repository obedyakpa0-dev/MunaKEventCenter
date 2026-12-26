import { CTA, Eyebrow } from '../components';

export const metadata = {
  title: 'Services & Events',
  description: 'Explore public information about the MunaK Event Centre garden and event venue in Ablekuma, Accra.',
};

const occasions = ['Weddings & receptions', 'Anniversaries', 'Private gatherings', 'Other events'];
const services = ['Catering', 'Decoration', 'Sound', 'Event packages'];

export default function Services() {
  return <>
    <section className="page-hero">
      <Eyebrow>Services & occasions</Eyebrow>
      <h1>Bring your<br/><em>people together.</em></h1>
      <p className="lead">MunaK is publicly listed as an event venue and garden in Ablekuma New Town. Send an enquiry to confirm whether the venue suits your plans.</p>
    </section>
    <section className="section section-soft">
      <div className="section-head">
        <div><Eyebrow>Occasions mentioned by visitors</Eyebrow><h2>Gather for <em>your moment.</em></h2></div>
        <p>Public reviews mention weddings, anniversaries and event gatherings. These listings do not confirm current availability or accepted event types.</p>
      </div>
      <div className="service-list">{occasions.map((occasion, index) => <div key={occasion}><span>0{index + 1}</span><h3>{occasion}</h3><p>Ask management to confirm availability for your date.</p></div>)}</div>
    </section>
    <section className="section">
      <Eyebrow>Services</Eyebrow>
      <h2>Ask about what you <em>need.</em></h2>
      <p className="lead">The public listings we found do not describe MunaK’s catering, decoration, sound, packages, prices or supplier rules. Send an enquiry to ask what is currently available.</p>
      <div className="service-list service-list-small">{services.map((service, index) => <div key={service}><span>0{index + 1}</span><h3>{service}</h3><p>Details and availability are not listed publicly.</p></div>)}</div>
    </section>
    <section className="venue-section section section-soft" id="venue">
      <div className="section-head"><div><Eyebrow>Our venue</Eyebrow><h2>A garden setting for <em>gatherings.</em></h2></div><p>Public listings describe a garden and visitors mention a lawn. Exact spaces, indoor rooms, layouts and capacities are not listed.</p></div>
      <div className="service-list">
        <article><span>01</span><h3>Garden & lawn</h3><p>Visitor reviews mention a lawn. Ask management about current outdoor setups and weather arrangements.</p></article>
        <article><span>02</span><h3>Indoor spaces</h3><p>Indoor room names, layouts and capacities were not available in the public sources we found.</p></article>
        <article><span>03</span><h3>Access & parking</h3><p>A public listing reports wheelchair accessible entrance and car park. Older reviews mention difficult road access and limited parking, so confirm current conditions before travelling.</p></article>
        <article><span>04</span><h3>Viewing</h3><p>Viewing times and arrangements are not published. Send an enquiry to ask management.</p></article>
      </div>
      <a className="plain-link" href="/contact#enquiries">Ask about a venue viewing ↗</a>
    </section>
    <section className="section blueprint-promo"><Eyebrow>Plan your layout</Eyebrow><h2>Try the Event <em>Blueprint.</em></h2><p>Choose an event type, guest count and seating style to draw a concept layout, then carry it into an enquiry. The diagram is not a measured plan of MunaK.</p><a className="button button-dark" href="/booking#blueprint">Open the Event Blueprint ↗</a></section>
    <CTA title="Ask about your event."/>
  </>;
}
