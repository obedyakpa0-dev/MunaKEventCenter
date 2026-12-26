import { CTA, Eyebrow, Photo } from '../components';

export const metadata = {
  title: 'About MunaK Event Centre',
  description: 'MunaK Event Centre is a garden and event venue on Ablekuma Abase Road in Ablekuma New Town, Accra.',
};

export default function About() {
  return <>
    <section className="page-hero">
      <Eyebrow>About MunaK</Eyebrow>
      <h1>A place for<br/><em>togetherness.</em></h1>
      <p className="lead">MunaK Event Centre is an event venue on Ablekuma Abase Road in Ablekuma New Town, Accra. Public listings describe it as a garden, and visitor reviews mention a lawn and events hosted here.</p>
      <p>A third-party directory currently shows a 4.3/5 rating from 90 Google reviews. Ratings and review counts can change.</p>
    </section>
    <section className="two-col section">
      <Photo index={1}/>
      <div>
        <Eyebrow>Our setting</Eyebrow>
        <h2>A garden for <em>gatherings.</em></h2>
        <p>Public venue listings place MunaK in Ablekuma New Town. Visitor reviews describe a neat environment and lawn, and mention weddings and other gatherings. Ask the team which spaces and arrangements are currently available.</p>
      </div>
    </section>
    <section className="values section section-soft">
      <div>
        <Eyebrow>Mission & vision</Eyebrow>
        <h2>Room for <em>your occasion.</em></h2>
        <p>The public listings we found do not include an owner statement about MunaK’s history, mission or vision.</p>
      </div>
      <div>
        <Eyebrow>Plan your visit</Eyebrow>
        <h2>Check access <em>before you go.</em></h2>
        <p>A public venue listing reports a wheelchair accessible entrance and car park. Older visitor reviews also mention difficult road access and limited parking, so please confirm current conditions with the venue before travelling.</p>
      </div>
    </section>
    <section className="section">
      <Photo index={3} wide/>
      <p className="pending-copy">This is a concept image, not a photo of MunaK. The venue’s public listing has photos; use owner-approved venue images here when available.</p>
    </section>
    <CTA/>
  </>;
}
