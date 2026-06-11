const START_H = 10;
const END_H = 20;

export function generateTimeSlots(): string[] {
  const slots: string[] = [];
  for (let h = START_H; h <= END_H; h++) {
    for (const m of [0, 30]) {
      if (h === END_H && m > 0) break;
      const hh = String(h).padStart(2, "0");
      const mm = String(m).padStart(2, "0");
      slots.push(`${hh}:${mm}`);
    }
  }
  return slots;
}

export function bookingSlotKey(date: string, time: string) {
  return `${date}T${time}`;
}

/** Demo-only: some slots appear booked on launch day */
export const INITIAL_MOCK_BOOKED_KEYS: string[] = [
  "2026-06-07T10:00",
  "2026-06-07T11:30",
  "2026-06-08T14:00",
  "2026-06-09T16:00",
  "2026-06-10T12:00",
];
