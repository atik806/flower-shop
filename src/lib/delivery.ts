// Delivery rules for Dhaka. All times are Asia/Dhaka (UTC+6, no DST).

export type Zone = { id: string; label: string; areas: string[]; fee: number; cod: boolean; freeOver: boolean };
export type Slot = { id: string; label: string; start: number; surcharge: number; enabled: boolean };

/** Everything the admin can change about delivery. The values here are the seed. */
export type DeliveryConfig = {
  zones: Zone[];
  slots: Slot[];
  cutoffMinutes: number; // order by this time (Dhaka) for same-day delivery
  leadMinutes: number; // a slot must start at least this long after ordering
  freeThreshold: number; // free delivery at or above this subtotal, in zones with freeOver
  bookableDays: number;
};

export const defaultDelivery: DeliveryConfig = {
  cutoffMinutes: 14 * 60,
  leadMinutes: 180,
  freeThreshold: 5000,
  bookableDays: 21,
  zones: [
    {
      id: "central",
      label: "Dhaka city",
      fee: 150,
      cod: true,
      freeOver: true,
      areas: [
        "Gulshan", "Banani", "Baridhara", "Bashundhara R/A", "Dhanmondi", "Lalmatia", "Mohammadpur", "Mirpur", "Uttara",
        "Badda", "Rampura", "Khilgaon", "Tejgaon", "Mohakhali", "Farmgate", "Motijheel", "Paltan", "Old Dhaka", "Shantinagar", "Malibagh",
      ],
    },
    { id: "outer", label: "Greater Dhaka", fee: 300, cod: false, freeOver: false, areas: ["Savar", "Ashulia", "Tongi", "Gazipur", "Keraniganj", "Narayanganj"] },
  ],
  slots: [
    { id: "morning", label: "9 am – 12 pm", start: 9 * 60, surcharge: 0, enabled: true },
    { id: "afternoon", label: "12 pm – 3 pm", start: 12 * 60, surcharge: 0, enabled: true },
    { id: "late-afternoon", label: "3 pm – 6 pm", start: 15 * 60, surcharge: 0, enabled: true },
    { id: "evening", label: "6 pm – 9 pm", start: 18 * 60, surcharge: 0, enabled: true },
    { id: "midnight", label: "Midnight surprise · 11:30 pm – 12:30 am", start: 23 * 60 + 30, surcharge: 300, enabled: true },
  ],
};

// Seed shortcuts for server components (SEO copy, static info).
export const zones = defaultDelivery.zones;
export const slots = defaultDelivery.slots;
export const FREE_DELIVERY_THRESHOLD = defaultDelivery.freeThreshold;

export const allAreas = (cfg: DeliveryConfig = defaultDelivery) => cfg.zones.flatMap((zone) => zone.areas.map((area) => ({ area, zone })));
export const zoneForArea = (area: string, cfg: DeliveryConfig = defaultDelivery) => allAreas(cfg).find((item) => item.area === area)?.zone;
/** Looks up any slot, enabled or not, so old orders still show their slot. */
export const getSlot = (id: string | undefined, cfg: DeliveryConfig = defaultDelivery) =>
  cfg.slots.find((slot) => slot.id === id) ?? defaultDelivery.slots.find((slot) => slot.id === id);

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
export function sameDayOpen(now = new Date(), cfg: DeliveryConfig = defaultDelivery) {
  return dhakaNow(now).minutes < cfg.cutoffMinutes;
}

/** Minutes left until the same-day cut-off (0 when closed). */
export function minutesToCutoff(now = new Date(), cfg: DeliveryConfig = defaultDelivery) {
  return Math.max(0, cfg.cutoffMinutes - dhakaNow(now).minutes);
}

/** Slots that can still be booked for `date`. `allSameDay` = every item in the order can be made same-day. */
export function availableSlots(date: string, allSameDay: boolean, now = new Date(), cfg: DeliveryConfig = defaultDelivery) {
  const today = dhakaNow(now);
  const open = cfg.slots.filter((slot) => slot.enabled);
  if (date < today.date) return [];
  if (date === today.date) {
    if (!allSameDay || today.minutes >= cfg.cutoffMinutes) return [];
    return open.filter((slot) => slot.start >= today.minutes + cfg.leadMinutes);
  }
  return open;
}

/** The next N bookable dates with how many slots each still has. */
export function deliveryDates(allSameDay: boolean, now = new Date(), cfg: DeliveryConfig = defaultDelivery) {
  const today = dhakaNow(now).date;
  return Array.from({ length: cfg.bookableDays }, (_, index) => addDays(today, index))
    .map((date) => ({ date, slots: availableSlots(date, allSameDay, now, cfg) }))
    .filter((day) => day.slots.length > 0);
}

export function relativeDayLabel(date: string, now = new Date()) {
  const today = dhakaNow(now).date;
  if (date === today) return "Today";
  if (date === addDays(today, 1)) return "Tomorrow";
  return formatDate(date);
}

export function deliveryFee(zone: Zone | undefined, subtotal: number, cfg: DeliveryConfig = defaultDelivery) {
  if (!zone) return 0;
  if (zone.freeOver && subtotal >= cfg.freeThreshold) return 0;
  return zone.fee;
}

/** BD mobile: 01[3-9] + 8 digits, optional +88 / 88 prefix, spaces and dashes ignored. */
export function normalizeBdPhone(value: string) {
  const digits = value.replace(/[\s-]/g, "").replace(/^\+?88/, "");
  return /^01[3-9]\d{8}$/.test(digits) ? digits : null;
}

/** 840 → "2 pm", 690 → "11:30 am". */
export function formatClock(minutes: number) {
  const h = Math.floor(minutes / 60) % 24;
  const m = minutes % 60;
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h < 12 ? "am" : "pm"}`;
}
