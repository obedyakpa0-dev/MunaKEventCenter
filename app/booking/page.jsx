import { Eyebrow } from '../components';
import { BookingApp } from './booking-flow';
export const metadata = { title: 'Book Now', description: 'Check venue spaces and manage a booking with MunaK Event Centre.', robots:{index:false,follow:false} };
export default function Booking() { return <><section className="page-hero"><Eyebrow>Venue bookings</Eyebrow><h1>Tell us what<br/>you’re <em>planning.</em></h1><p className="lead">Check sample space availability, request a date and follow your booking status from your customer dashboard.</p></section><BookingApp/></>; }
