// The browser storage boundary for this prototype. Replace these functions with API calls later.
const KEY = 'munak-booking-prototype-v1';
let memory = null;
let storageFailed = false;
const seed = {
  spaces: [
    { id:'garden', name:'Garden Pavilion', capacity:180, description:'Open-air celebrations, receptions and evening gatherings.', unavailable:['2026-12-31'] },
    { id:'grand', name:'Grand Hall', capacity:320, description:'Large receptions, conferences and family celebrations.', unavailable:[] },
    { id:'terrace', name:'Terrace Room', capacity:90, description:'Intimate dinners, workshops and smaller celebrations.', unavailable:[] },
  ],
  bookings: [
    { id:'MK-260041', customer:'Ama Mensah', email:'ama@example.test', type:'Wedding reception', guests:140, date:'2027-01-30', space:'Garden Pavilion', status:'Confirmed', paymentStatus:'Part paid', total:12000, paid:5000, created:'2026-06-02' },
    { id:'MK-260042', customer:'Kojo Asare', email:'kojo@example.test', type:'Company year-end dinner', guests:210, date:'2027-02-13', space:'Grand Hall', status:'Pending', paymentStatus:'Unpaid', total:16000, paid:0, created:'2026-06-08' },
    { id:'MK-260043', customer:'Efua Boateng', email:'efua@example.test', type:'Naming ceremony', guests:75, date:'2027-03-20', space:'Terrace Room', status:'Confirmed', paymentStatus:'Paid', total:6000, paid:6000, created:'2026-06-10' },
  ],
  events: [
    { id:'EV-101', title:'MunaK Garden Showcase', date:'2027-01-16', space:'Garden Pavilion', description:'An open afternoon to explore the pavilion and meet local event partners.', tickets:[{ id:'standard', name:'General entry', price:0, limit:80 },{ id:'host', name:'Hosted entry', price:150, limit:20 }], public:true },
  ],
  eventRequests: [],
  tickets: [],
  payments: [{ id:'PAY-301', bookingId:'MK-260041', amount:5000, date:'2026-06-05', method:'Bank transfer', note:'Initial booking payment' },{ id:'PAY-302', bookingId:'MK-260043', amount:6000, date:'2026-06-12', method:'Mobile money', note:'Final balance' }],
  users: [{ id:'user-ama', name:'Ama Mensah', email:'ama@example.test' }],
  availability: {},
};
const clone = (value) => JSON.parse(JSON.stringify(value));
export function readData() {
  if (typeof window === 'undefined') return clone(seed);
  if (storageFailed && memory) return clone(memory);
  try { const raw = localStorage.getItem(KEY); if (raw) { memory = { ...clone(seed), ...JSON.parse(raw) }; return clone(memory); } } catch {}
  if (!memory) memory = clone(seed);
  try { localStorage.setItem(KEY, JSON.stringify(memory)); } catch {}
  return clone(memory);
}
export function writeData(next) { memory = clone(next); if (typeof window !== 'undefined') { try { localStorage.setItem(KEY, JSON.stringify(next)); storageFailed = false; } catch { storageFailed = true; } } return next; }
export function updateData(updater) { const next = updater(readData()); return writeData(next); }
export function resetData() { memory = clone(seed); if (typeof window !== 'undefined') { try { localStorage.removeItem(KEY); storageFailed = false; } catch { storageFailed = true; } } return readData(); }
export function demoAdminLogin(email, password) { return email.trim().toLowerCase() === 'manager@munak.test' && password === 'Garden2026!'; }
export function newId(prefix) { return `${prefix}-${Math.random().toString(36).slice(2,8).toUpperCase()}`; }
export function isDateAvailable(data, spaceId, date) {
  const space = data.spaces.find((item) => item.id === spaceId);
  const today = new Date().toISOString().slice(0, 10);
  const override = data.availability[`${spaceId}:${date}`];
  if (!space || !date || date < today || override === false || (space.unavailable.includes(date) && override !== true)) return false;
  return !data.bookings.some((booking) => booking.space === space.name && booking.date === date && ['Pending','Confirmed'].includes(booking.status));
}
