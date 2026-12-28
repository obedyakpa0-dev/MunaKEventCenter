import { Eyebrow } from '../components';
import { BookingApp, PublicEnquiryForm } from '../booking/booking-flow';

export const metadata = {
  title: 'Contact & Enquiries',
  description: 'Find MunaK Event Centre on Ablekuma Abase Road in Ablekuma New Town, Accra, and send an event enquiry.',
};

const yandexListing = 'https://yandex.com/maps/org/munak_event_centre/67684976220/?ll=-0.322976%2C5.617717&z=13';
const googleMap = 'https://www.google.com/maps?q=5.617717%2C-0.322976';

export default function Contact() {
  return <>
    <section className="page-hero">
      <Eyebrow>Contact MunaK</Eyebrow>
      <h1>We’d love to<br/><em>hear from you.</em></h1>
      <p className="lead">Send an event enquiry with your plans and preferred date. Management must confirm availability and booking details.</p>
    </section>
    <section className="contact-layout section">
      <div>
        <Eyebrow>Find us</Eyebrow>
        <h2>Visit us in <em>Ablekuma.</em></h2>
        <div className="contact-lines">
          <p><b>Address</b><br/>MunaK Event Centre, Ablekuma Abase Rd, Ablekuma New Town, Accra, Ghana<br/><small>Coordinates: 5.617717, -0.322976</small></p>
          <p><b>Phone / WhatsApp</b><br/>No phone number was available in the public venue listings we found. Send an enquiry below.</p>
          <p><b>Email</b><br/>No public business email was available in the listings we found. Send an enquiry below.</p>
          <p><b>Hours & socials</b><br/>Opening hours and official social profiles were not listed in the sources we found.</p>
          <p><b>Access</b><br/>A public listing reports a wheelchair accessible entrance and car park. Older visitor reviews mention difficult road access and limited parking; confirm current conditions before your visit.</p>
        </div>
        <a className="button button-dark" href={googleMap} target="_blank" rel="noreferrer">Open venue in Google Maps ↗</a>
      </div>
      <div className="map-panel">
        <div className="map-embed">
          <iframe className="contact-map" title="Google Maps location for MunaK Event Centre" src={`${googleMap}&output=embed`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen/>
          <span className="map-location-tag"><i aria-hidden="true"/> Venue location</span>
        </div>
        <div className="map-caption">
          <div className="map-caption-info">
            <span className="map-caption-mark" aria-hidden="true">M</span>
            <div><b>MunaK Event Centre</b><p>Ablekuma Abase Rd, Ablekuma New Town, Accra</p></div>
          </div>
          <a href={yandexListing} target="_blank" rel="noreferrer">View venue listing on Yandex Maps ↗</a>
        </div>
      </div>
    </section>
    <section id="enquiries" className="section section-soft"><Eyebrow>Enquiries</Eyebrow><h2>Send an event <em>enquiry.</em></h2><PublicEnquiryForm/></section>
    <section className="section"><Eyebrow>Booking portal</Eyebrow><h2>Manage a venue <em>request.</em></h2><BookingApp/></section>
  </>;
}
