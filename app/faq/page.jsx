import { Eyebrow } from '../components';

export const metadata = { title: 'Frequently Asked Questions', description: 'Answers about MunaK Event Centre bookings, access and venue information.' };

const qs = [
  ['How do I book the venue?', 'Send an enquiry with your event details. Management must check availability and confirm any booking manually.'],
  ['Does submitting an enquiry confirm my date?', 'No. A preferred date is an enquiry detail only. The date is not confirmed until management approves it.'],
  ['What is the venue capacity?', 'Capacity details are not published in the public venue listings we found. Ask management about your guest count and preferred setup.'],
  ['What is the venue like?', 'Public listings describe MunaK as a garden and event venue. Visitor reviews mention a lawn and events hosted there.'],
  ['Is the venue accessible?', 'A public listing reports a wheelchair accessible entrance and car park. Older visitor reviews mention difficult road access and limited parking, so check current conditions with management before travelling.'],
  ['Can I arrange catering or decoration?', 'Public listings do not specify catering, decoration, sound, packages or prices. Send an enquiry to ask what is available.'],
  ['Can I arrange a venue viewing?', 'Viewing arrangements are not published online. Ask management through the enquiry form.'],
  ['Where is MunaK Event Centre?', 'The listed address is Ablekuma Abase Road, Ablekuma New Town, Accra, Ghana. The contact page includes the map and venue listing.'],
];

export default function FAQ() {
  return <section className="page-hero"><Eyebrow>Helpful details</Eyebrow><h1>Frequently asked<br/><em>questions.</em></h1><div className="faq-list">{qs.map(([question, answer]) => <details key={question}><summary>{question}</summary><p>{answer}</p></details>)}</div></section>;
}
