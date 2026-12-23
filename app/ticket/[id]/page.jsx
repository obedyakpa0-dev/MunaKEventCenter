import { TicketPublic } from '../../booking/booking-flow';
export const metadata={title:'Event ticket',robots:{index:false,follow:false}};
export default async function TicketPage({params}){const {id}=await params;return <TicketPublic id={id}/>}
