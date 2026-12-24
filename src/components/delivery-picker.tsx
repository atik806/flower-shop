"use client";

import { useEffect, useMemo } from "react";
import { CalendarIcon, ClockIcon } from "@/components/icons";
import { formatCountdown, useCutoffMinutes } from "@/components/cutoff";
import { deliveryDates, formatClock, formatDate, relativeDayLabel, getSlot } from "@/lib/delivery";
import { deliveryStore } from "@/lib/shop-state";
import { formatPrice } from "@/lib/addons";
import { useShopData } from "@/lib/shop-data";
import { useHydrated } from "@/lib/store";

/**
 * Date chips + time-slot list. Writes to the shared delivery choice so checkout is prefilled.
 * `allSameDay` = every item can be made today.
 */
export default function DeliveryPicker({ allSameDay, error }: { allSameDay: boolean; error?: string }) {
  const hydrated = useHydrated();
  const choice = deliveryStore.use();
  const minutes = useCutoffMinutes();
  const { delivery } = useShopData();
  // Recompute when the cut-off ticks so slots disappear as time passes.
  const days = useMemo(() => (hydrated ? deliveryDates(allSameDay, new Date(), delivery) : []), [hydrated, allSameDay, minutes, delivery]); // eslint-disable-line react-hooks/exhaustive-deps
  const selectedDay = days.find((day) => day.date === choice.date);
  // Slots show the real charge: the cheapest zone's fee (Dhaka city) plus any slot surcharge. Checkout applies the exact zone.
  const baseFee = delivery.zones.length ? Math.min(...delivery.zones.map((zone) => zone.fee)) : 0;
  const slotPrice = (surcharge: number) =>
    baseFee === 0 && surcharge === 0 ? "Free" : surcharge && baseFee ? `${formatPrice(baseFee)} + ${formatPrice(surcharge)}` : formatPrice(baseFee + surcharge);

  // Drop a stale choice (date passed, slot gone, or item not available same-day).
  useEffect(() => {
    if (!hydrated || days.length === 0) return;
    if (choice.date && !selectedDay) deliveryStore.set({ date: null, slot: null });
    else if (selectedDay && choice.slot && !selectedDay.slots.some((slot) => slot.id === choice.slot)) deliveryStore.set({ date: choice.date, slot: null });
  }, [hydrated, days, choice, selectedDay]);

  if (!hydrated) {
    return (
      <div className="space-y-3" aria-hidden="true">
        <div className="flex gap-2">{Array.from({ length: 5 }, (_, i) => <div key={i} className="skeleton h-[68px] w-[74px] rounded-md" />)}</div>
        <div className="skeleton h-11 rounded-md" />
      </div>
    );
  }

  const quickDays = days.slice(0, 6);
  const extraDays = days.slice(6);
  const todayAvailable = days[0] && relativeDayLabel(days[0].date) === "Today";

  return (
    <div>
      {allSameDay && minutes !== null && minutes > 0 && todayAvailable && (
        <p className="mb-3 flex items-center gap-2 text-xs font-semibold text-sage-ink">
          <ClockIcon size={15} /> Order by {formatClock(delivery.cutoffMinutes)} for delivery today · {formatCountdown(minutes)} left
        </p>
      )}
      {!allSameDay && <p className="mb-3 text-xs text-subtle">This arrangement is made to order, so the earliest delivery is tomorrow.</p>}
      <div role="radiogroup" aria-label="Delivery date" className="hide-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1 sm:flex-wrap sm:overflow-visible">
        {quickDays.map((day) => {
          const active = choice.date === day.date;
          const [weekday, ...rest] = formatDate(day.date).split(" ");
          return (
            <button
              key={day.date}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => deliveryStore.set({ date: day.date, slot: day.slots.length === 1 ? day.slots[0].id : choice.date === day.date ? choice.slot : null })}
              className={`press flex min-w-[74px] shrink-0 flex-col items-center rounded-md border px-3 py-2.5 transition ${active ? "border-rose bg-rose text-white shadow-[0_8px_20px_rgba(165,82,97,0.25)]" : "border-line bg-surface text-ink hover:border-rose-ink"}`}
            >
              <span className={`text-[10px] font-bold uppercase tracking-wider ${active ? "text-white/85" : "text-rose-ink"}`}>{relativeDayLabel(day.date) === "Today" || relativeDayLabel(day.date) === "Tomorrow" ? relativeDayLabel(day.date) : weekday.replace(",", "")}</span>
              <span className="mt-0.5 text-sm font-bold">{rest.join(" ")}</span>
            </button>
          );
        })}
        {extraDays.length > 0 && (
          <label className={`relative flex min-w-[96px] shrink-0 cursor-pointer flex-col items-center justify-center rounded-md border px-3 py-2.5 text-xs font-semibold ${extraDays.some((d) => d.date === choice.date) ? "border-rose bg-rose text-white" : "border-dashed border-line-strong text-muted hover:border-rose-ink"}`}>
            <CalendarIcon size={16} />
            <span className="mt-1">{extraDays.some((d) => d.date === choice.date) && choice.date ? formatDate(choice.date) : "More dates"}</span>
            <select
              aria-label="More delivery dates"
              value={extraDays.some((d) => d.date === choice.date) ? choice.date ?? "" : ""}
              onChange={(event) => event.target.value && deliveryStore.set({ date: event.target.value, slot: null })}
              className="absolute inset-0 cursor-pointer opacity-0"
            >
              <option value="">Pick a date</option>
              {extraDays.map((day) => (
                <option key={day.date} value={day.date}>
                  {formatDate(day.date, "long")}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      {selectedDay && (
        <div role="radiogroup" aria-label="Delivery time" className="animate-drop mt-3 grid gap-2 sm:grid-cols-2">
          {selectedDay.slots.map((slot) => {
            const active = choice.slot === slot.id;
            return (
              <button
                key={slot.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => deliveryStore.set({ date: choice.date, slot: slot.id })}
                className={`press flex items-center justify-between gap-2 rounded-md border px-4 py-3 text-left text-sm transition ${slot.id === "midnight" ? "sm:col-span-2" : ""} ${active ? "border-rose bg-blush text-rose-ink" : "border-line bg-surface text-ink hover:border-rose-ink"}`}
              >
                <span className="font-semibold">{slot.label}</span>
                <span className="shrink-0 text-xs font-semibold text-subtle">{slotPrice(slot.surcharge)}</span>
              </button>
            );
          })}
        </div>
      )}
      {choice.date && choice.slot && (
        <p className="mt-3 text-xs text-sage-ink">
          Arrives {relativeDayLabel(choice.date).toLowerCase() === "today" || relativeDayLabel(choice.date).toLowerCase() === "tomorrow" ? relativeDayLabel(choice.date).toLowerCase() : `on ${formatDate(choice.date, "long")}`}, {getSlot(choice.slot, delivery)?.label.replace("Midnight surprise · ", "")}.
        </p>
      )}
      {error && <p data-field-error className="mt-2 text-xs font-semibold text-rose-ink">{error}</p>}
    </div>
  );
}
