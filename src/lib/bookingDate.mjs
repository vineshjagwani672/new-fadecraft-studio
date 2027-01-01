const salonDate = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Karachi", year: "numeric", month: "2-digit", day: "2-digit",
});

export function todayISO(now = new Date()) {
  return salonDate.format(now);
}

export function validBookingDate(date, now = new Date()) {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = new Date(date);
  return Number.isFinite(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === date && date >= todayISO(now);
}
