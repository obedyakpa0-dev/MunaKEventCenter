import { Eyebrow } from '../components';

export const metadata = { title: 'Privacy notice', description: 'Information about details submitted through the MunaK Event Centre website.' };

export default function Privacy() {
  return <section className="page-hero privacy-page">
    <Eyebrow>Privacy</Eyebrow>
    <h1>Your details<br/><em>and your request.</em></h1>
    <p className="lead">The public venue listings we found do not provide a privacy contact, data retention period or access and deletion process for MunaK Event Centre. Those details should be confirmed by the venue.</p>
    <h2>Event enquiries</h2>
    <p>When the enquiry service is connected, the form sends your name, phone number, optional email, event type, preferred date, guest count and message to the site’s API. The API stores accepted enquiries in its configured Supabase database. If email notifications are configured, the service also emails the enquiry to the management address set by the site operator.</p>
    <h2>Tickets and accounts</h2>
    <p>Public ticket requests ask for an attendee name and email address. Account, booking and ticket information may be stored in the connected Supabase project when those services are enabled.</p>
    <h2>Questions about your details</h2>
    <p>Use the <a href="/contact#enquiries">event enquiry form</a> to reach the venue. The venue has not published a separate privacy contact or a retention period in the sources we found.</p>
  </section>;
}
