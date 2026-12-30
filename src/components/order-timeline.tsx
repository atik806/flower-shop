"use client";

import { useEffect, useState } from "react";
import { CheckIcon } from "@/components/icons";
import { formatPrice } from "@/lib/addons";
import { amountDue } from "@/lib/order-model";
import { orderProgress, orderSteps, type Order } from "@/lib/shop-state";

/** The first step's line depends on how (and whether) the order has been paid. */
function receivedLine(order: Order) {
  if (order.paymentStatus === "paid") return "We've received your order and payment.";
  if (order.payment === "cod") return `We've received your order. You'll pay our rider ${order.advance ? `the remaining ${formatPrice(amountDue(order))} ` : ""}in cash on delivery.`;
  return "We've received your order. We'll start on it once the payment goes through.";
}

const detail = [
  "",
  "A florist is hand-tying your arrangement. You'll get a photo before it leaves.",
  "Our rider is on the way and will call the recipient before arriving.",
  "Delivered with care.",
];

/** Vertical tracking timeline that fills as the (demo) order progresses. */
export default function OrderTimeline({ order }: { order: Order }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => window.clearInterval(id);
  }, []);
  const current = orderProgress(order, now);

  return (
    <ol className="relative space-y-7 pl-2" aria-label="Order progress">
      <div className="absolute bottom-3 left-[23px] top-3 w-0.5 bg-line" aria-hidden="true">
        <div className="w-full bg-rose transition-[height] duration-[1200ms] ease-out" style={{ height: `${(current / (orderSteps.length - 1)) * 100}%` }} />
      </div>
      {orderSteps.map((label, index) => {
        // The last step ("Delivered") is finished once reached, so it gets a tick, not the pulsing dot.
        const finished = current === orderSteps.length - 1;
        const done = index < current || (finished && index === current);
        const active = index === current && !finished;
        return (
          <li key={label} className="relative flex gap-5" aria-current={index === current ? "step" : undefined}>
            <span
              className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 transition-colors duration-700 ${done ? "border-rose bg-rose text-white" : active ? "border-rose bg-paper text-rose-ink" : "border-line bg-paper text-subtle"}`}
            >
              {done ? <CheckIcon size={15} /> : active ? <span className="animate-pulse-dot h-2.5 w-2.5 rounded-full bg-rose" /> : <span className="h-2 w-2 rounded-full bg-line-strong" />}
            </span>
            <div className="pt-1">
              <p className={`text-sm font-bold ${index <= current ? "text-ink" : "text-subtle"}`}>{label}</p>
              <p className="mt-1 text-xs leading-5 text-subtle">{index === 0 ? receivedLine(order) : detail[index]}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
