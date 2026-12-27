"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  availableSlots, Catalog, categories, estimate, guests, nextAvailableDate, Selection, studioDate,
} from "@/lib/booking";

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", maximumFractionDigits: 0,
});
const dateLabel = new Intl.DateTimeFormat("en-IN", {
  timeZone: "UTC", weekday: "short", day: "numeric", month: "short",
});
const choiceStyle = "flex min-h-11 cursor-pointer flex-col items-center justify-center border-2 border-black px-1 py-2 text-sm font-bold peer-checked:bg-mainAccent peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2";

type PlannerProps = {
  catalog: Catalog;
  initialNow: number;
  initialSelection?: Selection;
  signedIn: boolean;
  preview: boolean;
};

export default function BookingPlanner({
  catalog, initialNow, initialSelection, signedIn, preview,
}: PlannerProps) {
  const [now, setNow] = useState(initialNow);
  const [selection, setSelection] = useState<Selection>(() => {
    const studio = catalog.studios.find(item => item.id === initialSelection?.studio) ?? catalog.studios[0];
    const date = initialSelection?.date ?? nextAvailableDate(studio, initialNow) ?? studioDate(initialNow);
    return {
      studio: studio.id, date,
      time: studio.id === initialSelection?.studio ? initialSelection.time : "",
      guests: initialSelection?.guests ?? 1,
      category: initialSelection?.category ?? "Silver",
      code: initialSelection?.code ?? "",
    };
  });

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  function update(change: Partial<Selection>) {
    setSelection(previous => ({ ...previous, ...change }));
  }

  const studio = catalog.studios.find(item => item.id === selection.studio)!;
  const slots = availableSlots(studio, selection.date, now);
  const nextDate = !slots.length && nextAvailableDate(studio, now);
  const quote = estimate(catalog, selection, now);
  const loginQuery = encodeURIComponent(JSON.stringify(selection));

  return (
    <>
      <p className="mt-3 mb-7 text-neutral-200">
        {preview
          ? "Preview only. Locations, slots and prices are examples. No studio will be reserved."
          : "Check availability and compare estimates. Selecting a slot does not reserve it."}
      </p>
      <div className="grid items-start gap-7 lg:grid-cols-[1fr_21rem]">
        <section aria-label="Recording options" className="min-w-0 space-y-6 bg-white p-4 text-black sm:p-7">
          <div className="grid gap-4 sm:grid-cols-[1fr_12rem]">
            <label className="grid min-w-0 gap-2 font-bold">
              Studio location
              <select
                className="h-11 w-full min-w-0 border-2 border-black bg-white px-2 text-base font-medium"
                value={selection.studio}
                onChange={event => update({ studio: event.target.value, time: "" })}
              >
                {catalog.studios.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </label>
            <label className="grid min-w-0 gap-2 font-bold">
              Recording date
              <Input
                className="h-11 min-w-0 text-base"
                type="date"
                min={studioDate(now)}
                value={selection.date}
                onChange={event => update({ date: event.target.value, time: "" })}
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="group" aria-label="Upcoming dates">
            {[0, 1, 2, 3].map(offset => {
              const date = studioDate(now, offset);
              const count = availableSlots(studio, date, now).length;
              return (
                <button
                  key={date} type="button" aria-pressed={selection.date === date}
                  className="border-2 border-black p-2 text-sm aria-pressed:bg-black aria-pressed:text-white"
                  onClick={() => update({ date, time: "" })}
                >
                  <b>{offset === 0 ? "Today" : dateLabel.format(new Date(date))}</b>
                  <span className="block text-xs">{count} {count === 1 ? "slot" : "slots"}</span>
                </button>
              );
            })}
          </div>

          <fieldset className="min-w-0">
            <legend className="mb-2 font-bold">Start time in India (IST)</legend>
            {slots.length ? (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {slots.map(slot => (
                  <label key={slot.time}>
                    <input
                      className="peer sr-only" type="radio" name="time"
                      checked={slot.time === selection.time}
                      onChange={() => update({ time: slot.time })}
                    />
                    <span className={choiceStyle}>
                      {slot.time}
                      <span className="text-xs font-normal">{currency.format(slot.price)}</span>
                    </span>
                  </label>
                ))}
              </div>
            ) : (
              <p role="status">
                No upcoming slots for this date.{" "}
                {nextDate ? (
                  <button type="button" className="underline" onClick={() => update({ date: nextDate, time: "" })}>
                    Show the next opening on {dateLabel.format(new Date(nextDate))}
                  </button>
                ) : "Try another studio."}
              </p>
            )}
          </fieldset>

          <div className="grid gap-5 sm:grid-cols-[2fr_3fr]">
            <fieldset className="min-w-0">
              <legend className="mb-2 font-bold">Guests</legend>
              <div className="grid grid-cols-3 gap-2">
                {guests.map(count => (
                  <label key={count}>
                    <input
                      type="radio" name="guests" className="peer sr-only"
                      checked={selection.guests === count}
                      onChange={() => update({ guests: count })}
                    />
                    <span className={choiceStyle}>{count}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset className="min-w-0">
              <legend className="mb-2 font-bold">Category</legend>
              <div className="grid grid-cols-3 gap-2">
                {categories.map(category => (
                  <label key={category}>
                    <input
                      type="radio" name="category" className="peer sr-only"
                      checked={selection.category === category}
                      onChange={() => update({ category })}
                    />
                    <span className={choiceStyle}>{category}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          </div>
          <div>
            <label htmlFor="offer-code" className="font-bold">Discount or referral code (optional)</label>
            <Input
              id="offer-code" className="mt-2 h-11 text-base" maxLength={32}
              value={selection.code} onChange={event => update({ code: event.target.value })}
              aria-invalid={quote?.invalidCode} aria-describedby="offer-help"
            />
            <p id="offer-help" role="status" className="mt-2 text-sm">
              {quote?.invalidCode ? "Unknown code. Check it or clear the field to continue."
                : quote?.discount ? "Discount applied."
                : preview ? "Try DEMO10 for 10% off or REFER15 for 15% off." : ""}
            </p>
          </div>
        </section>

        <aside className="border-2 border-white p-5 shadow-base sm:p-7" aria-label="Your session">
          <h2 className="text-2xl font-bold">Your session</h2>
          <div aria-live="polite" aria-atomic="true">
            <p className="mt-4 font-bold">{studio.name}</p>
            {selection.date && <p>{dateLabel.format(new Date(selection.date))}{quote && " at " + selection.time + " IST"}</p>}
            <p>{selection.category} · {selection.guests} {selection.guests === 1 ? "guest" : "guests"}</p>
            {quote ? (
              <dl className="mt-6 space-y-2 border-t border-dashed pt-4 tabular-nums">
                <div className="flex justify-between"><dt>Studio</dt><dd>{currency.format(quote.base)}</dd></div>
                <div className="flex justify-between"><dt>Extra guests</dt><dd>{currency.format(quote.extraGuests)}</dd></div>
                <div className="flex justify-between"><dt>Category upgrade</dt><dd>{currency.format(quote.upgrade)}</dd></div>
                {quote.discount > 0 && (
                  <div className="flex justify-between"><dt>Discount</dt><dd>−{currency.format(quote.discount)}</dd></div>
                )}
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-t border-dashed pt-4">
                  <dt>Estimate</dt><dd className="text-3xl font-bold text-mainAccent">{currency.format(quote.total)}</dd>
                </div>
              </dl>
            ) : (
              <p className="mt-5 border-t border-dashed pt-4">
                {selection.time ? "This time is no longer available. Select another slot." : "Choose a time to see your estimate."}
              </p>
            )}
          </div>
          {quote && !quote.invalidCode && (
            signedIn ? (
              <p className="mt-6">You’re signed in. This is an estimate only. No slot has been held or booked.</p>
            ) : (
              <Button asChild className="mt-6 h-12 w-full bg-mainAccent text-base font-bold">
                <Link prefetch={false} href={"/auth/login?booking=" + loginQuery}>Log in to continue</Link>
              </Button>
            )
          )}
        </aside>
      </div>
    </>
  );
}
