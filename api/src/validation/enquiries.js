export function validateEnquiry(body) {
  const { name, phone, email, eventType, date, guests, message, consent } = body || {};
  const phoneValid = typeof phone === 'string' && /^[+()\d\s-]{7,32}$/.test(phone.trim());
  const emailValid = !email || (typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email));
  const guestCount = guests === '' || guests == null ? null : Number(guests);
  if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 120 || !phoneValid || !emailValid || (email && email.length > 254) || typeof eventType !== 'string' || !eventType.trim() || eventType.trim().length > 100 || consent !== true || (guestCount !== null && (!Number.isInteger(guestCount) || guestCount < 1 || guestCount > 100000))) {
    return { error: 'Please check the required fields and privacy acknowledgement.' };
  }
  if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) return { error: 'Please enter a valid preferred date.' };
  if (typeof message === 'string' && message.length > 5000) return { error: 'The message is too long.' };
  return { value: { name: name.trim(), phone: phone.trim(), email: email?.trim().toLowerCase() || '', eventType: eventType.trim(), date: date || null, guests: guestCount, message: typeof message === 'string' ? message.trim() : '' } };
}
