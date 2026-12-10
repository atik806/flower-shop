// Delivery rules for Dhaka. All times are Asia/Dhaka (UTC+6, no DST).

export const SAME_DAY_CUTOFF_MINUTES = 14 * 60; // order by 2 pm for same-day delivery
export const LEAD_MINUTES = 180; // a slot must start at least 3 hours after ordering
export const FREE_DELIVERY_THRESHOLD = 5000;
export const BOOKABLE_DAYS = 21;

export type Zone = { id: string; label: string; areas: string[]; fee: number; cod: boolean };

export const zones: Zone[] = [
  {
    id: "central",
    label: "Dhaka city",
    fee: 150,
    cod: true,
    areas: [
      "Gulshan", "Banani", "Baridhara", "Bashundhara R/A", "Dhanmondi", "Lalmatia", "Mohammadpur", "Mirpur", "Uttara",
      "Badda", "Rampura", "Khilgaon", "Tejgaon", "Mohakhali", "Farmgate", "Motijheel", "Paltan", "Old Dhaka", "Shantinagar", "Malibagh",
    ],
  },
  { id: "outer", label: "Greater Dhaka", fee: 300, cod: false, areas: ["Savar", "Ashulia", "Tongi", "Gazipur", "Keraniganj", "Narayanganj"] },
];

export const allAreas = zones.flatMap((zone) => zone.areas.map((area) => ({ area, zone })));
export const zoneForArea = (area: string) => allAreas.find((item) => item.area === area)?.zone;

export type Slot = { id: string; label: string; start: number; surcharge: number };

export const slots: Slot[] = [
  { id: "morning", label: "9 am – 12 pm", start: 9 * 60, surcharge: 0 },
  { id: "afternoon", label: "12 pm – 3 pm", start: 12 * 60, surcharge: 0 },
  { id: "late-afternoon", label: "3 pm – 6 pm", start: 15 * 60, surcharge: 0 },
  { id: "evening", label: "6 pm – 9 pm", start: 18 * 60, surcharge: 0 },
  { id: "midnight", label: "Midnight surprise · 11:30 pm – 12:30 am", start: 23 * 60 + 30, surcharge: 300 },
];

export const getSlot = (id: string | undefined) => slots.find((slot) => slot.id === id);

/** Current Dhaka date (YYYY-MM-DD) and minutes since midnight. */
export function dhakaNow(now = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(now)
      .map((part) => [part.type, part.value]),
  );
  return { date: `${parts.year}-${parts.month}-${parts.day}`, minutes: Number(parts.hour) * 60 + Number(parts.minute) };
}

export function addDays(date: string, days: number) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function formatDate(date: string, style: "short" | "long" = "short") {
  return new Intl.DateTimeFormat("en-GB", style === "long" ? { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" } : { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));
}

/** Is same-day delivery still possible right now? */
export function sameDayOpen(now = new Date()) {
  return dhakaNow(now).minutes < SAME_DAY_CUTOFF_MINUTES;
}

/** Minutes left until the same-day cut-off (0 when closed). */
export function minutesToCutoff(now = new Date()) {
  return Math.max(0, SAME_DAY_CUTOFF_MINUTES - dhakaNow(now).minutes);
}

/** Slots that can still be booked for `date`. `allSameDay` = every item in the order can be made same-day. */
export function availableSlots(date: string, allSameDay: boolean, now = new Date()) {
  const today = dhakaNow(now);
  if (date < today.date) return [];
  if (date === today.date) {
    if (!allSameDay || today.minutes >= SAME_DAY_CUTOFF_MINUTES) return [];
    return slots.filter((slot) => slot.start >= today.minutes + LEAD_MINUTES);
  }
  return slots;
}

/** The next N bookable dates with how many slots each still has. */
export function deliveryDates(allSameDay: boolean, now = new Date(), count = BOOKABLE_DAYS) {
  const today = dhakaNow(now).date;
  return Array.from({ length: count }, (_, index) => addDays(today, index))
    .map((date) => ({ date, slots: availableSlots(date, allSameDay, now) }))
    .filter((day) => day.slots.length > 0);
}

export function relativeDayLabel(date: string, now = new Date()) {
  const today = dhakaNow(now).date;
  if (date === today) return "Today";
  if (date === addDays(today, 1)) return "Tomorrow";
  return formatDate(date);
}

export function deliveryFee(zone: Zone | undefined, subtotal: number) {
  if (!zone) return 0;
  if (zone.id === "central" && subtotal >= FREE_DELIVERY_THRESHOLD) return 0;
  return zone.fee;
}

/** BD mobile: 01[3-9] + 8 digits, optional +88 / 88 prefix, spaces and dashes ignored. */
export function normalizeBdPhone(value: string) {
  const digits = value.replace(/[\s-]/g, "").replace(/^\+?88/, "");
  return /^01[3-9]\d{8}$/.test(digits) ? digits : null;
}
