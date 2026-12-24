"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronRightIcon } from "@/components/icons";
import { Rating } from "@/components/product-card";
import type { Review } from "@/lib/reviews";

const ADVANCE_MS = 5000;

/**
 * The home page reviews: whole cards only (1, 2 or 3 per view) that can be swiped or moved with the
 * arrows. Moves on by itself until the visitor takes over; waits while hovered, focused or off screen.
 */
export default function ReviewsCarousel({ reviews }: { reviews: Review[] }) {
  const track = useRef<HTMLUListElement>(null);
  const [auto, setAuto] = useState(true);

  const move = (direction: 1 | -1) => {
    const node = track.current;
    const card = node?.firstElementChild;
    if (!node || !card) return;
    const step = card.getBoundingClientRect().width + parseFloat(getComputedStyle(node).columnGap || "0");
    const end = node.scrollWidth - node.clientWidth;
    // Past either end, wrap round to the other.
    const left = direction === 1
      ? (node.scrollLeft >= end - 2 ? 0 : node.scrollLeft + step)
      : (node.scrollLeft <= 2 ? end : node.scrollLeft - step);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    node.scrollTo({ left, behavior: reduced ? "auto" : "smooth" });
  };

  useEffect(() => {
    const node = track.current;
    if (!auto || !node || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let onScreen = false;
    const observer = new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; });
    observer.observe(node);
    const timer = window.setInterval(() => {
      if (onScreen && !document.hidden && !node.matches(":hover, :focus-within")) move(1);
    }, ADVANCE_MS);
    return () => {
      observer.disconnect();
      window.clearInterval(timer);
    };
  }, [auto]);

  const takeOver = () => setAuto(false);
  const arrow = "press flex h-11 w-11 items-center justify-center rounded-full border border-line-strong bg-surface text-ink hover:border-rose-ink hover:text-rose-ink";

  return (
    <div className="mt-10">
      <ul
        ref={track}
        tabIndex={0}
        aria-label="Customer reviews"
        onPointerDown={takeOver}
        onWheel={(event) => { if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) takeOver(); }}
        onKeyDown={takeOver}
        className="hide-scrollbar flex snap-x snap-mandatory gap-5 overflow-x-auto pb-6"
      >
        {reviews.map((review) => (
          <li key={review.id} className="w-full shrink-0 snap-start sm:w-[calc((100%-1.25rem)/2)] lg:w-[calc((100%-2.5rem)/3)]">
            <figure className="flex h-full flex-col rounded-lg bg-surface p-6 shadow-[0_6px_20px_rgba(70,50,40,0.06)]">
              <Rating value={review.rating} />
              <blockquote className="mt-4 flex-1">
                <p className="display-font text-lg font-semibold text-ink">“{review.title}”</p>
                <p className="mt-2 text-sm leading-6 text-muted">{review.body}</p>
              </blockquote>
              <figcaption className="mt-4 text-xs text-subtle">
                <span className="font-semibold text-ink">{review.name}</span>{review.area && ` · ${review.area}`}
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
      {reviews.length > 1 && (
        <div className="flex justify-end gap-3">
          <button type="button" aria-label="Previous review" onClick={() => { takeOver(); move(-1); }} className={arrow}>
            <ChevronRightIcon size={20} className="rotate-180" />
          </button>
          <button type="button" aria-label="Next review" onClick={() => { takeOver(); move(1); }} className={arrow}>
            <ChevronRightIcon size={20} />
          </button>
        </div>
      )}
    </div>
  );
}
