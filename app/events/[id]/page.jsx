import { EventPublic } from '../../booking/booking-flow';
export const metadata={title:'Event details',robots:{index:false,follow:false}};
export default async function EventPage({params}){const {id}=await params;return <EventPublic id={id}/>}
