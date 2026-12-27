import { test } from "node:test";
import assert from "node:assert/strict";
import {
  availableSlots, bookingPath, catalogSchema, estimate, nextAvailableDate, readSelection, studioDate,
} from "../src/lib/booking.ts";

const now = Date.parse("2026-12-31T18:30:00Z");
const date = "2027-01-01";
const catalog = catalogSchema.parse({
  studios: [
    {
      id: "delhi", name: "Delhi", slots: [
        { date, time: "17:00", price: 10500 },
        { date, time: "00:00", price: 9000 },
        { date, time: "10:00", price: 10000 },
        { date: "2027-01-02", time: "10:00", price: 11000 },
      ],
    },
    { id: "other", name: "Other", slots: [{ date, time: "10:00", price: 9500 }] },
  ],
  extraGuest: 500,
  upgrades: { Silver: 0, Gold: 1500, Diamond: 3000 },
  offers: [{ code: "demo10", percent: 10 }, { code: "REFER15", percent: 15 }],
});
const choice = { studio: "delhi", date, time: "10:00", guests: 1, category: "Silver", code: "" };
const quote = fields => estimate(catalog, { ...choice, ...fields }, now);

test("upcoming days roll over at midnight IST across the new year", () => {
  assert.equal(studioDate(now - 1), "2026-12-31");
  assert.equal(studioDate(now), date);
  assert.equal(studioDate(now, 1), "2027-01-02");
});

test("only future times on the chosen date are offered in chronological order", () => {
  const [studio] = catalog.studios;
  assert.deepEqual(availableSlots(studio, date, now).map(slot => slot.time), ["10:00", "17:00"]);
  assert.deepEqual(availableSlots(studio, "2027-01-03", now), []);
  assert.equal(quote({ time: "00:00" }), undefined);
  assert.equal(quote({ studio: "other", time: "17:00" }), undefined);
  assert.equal(quote({ studio: "unknown" }), undefined);
  assert.equal(estimate(catalog, choice, Date.parse(date + "T10:00:00+05:30")), undefined);
});

test("the next opening skips sold-out days, even for an unsorted feed", () => {
  const [studio] = catalog.studios;
  assert.equal(nextAvailableDate(studio, now), date);
  assert.equal(nextAvailableDate(studio, Date.parse(date + "T18:00:00+05:30")), "2027-01-02");
  assert.equal(nextAvailableDate({ ...studio, slots: [] }, now), undefined);
});

test("studio, date, time, guests and category all affect the quote", () => {
  assert.equal(quote({}).total, 10000);
  assert.equal(quote({ studio: "other" }).total, 9500);
  assert.equal(quote({ date: "2027-01-02" }).total, 11000);
  assert.equal(quote({ time: "17:00" }).total, 10500);
  assert.equal(quote({ guests: 2 }).total, 10500);
  assert.equal(quote({ guests: 3, category: "Gold" }).total, 12500);
  assert.equal(quote({ category: "Diamond" }).total, 13000);
});

test("promotions and referrals apply to the full estimate, invalid codes never reduce it", () => {
  assert.equal(quote({ guests: 3, category: "Diamond", code: "  dEMo10 " }).total, 12600);
  assert.equal(quote({ code: "refer15" }).total, 8500);
  assert.equal(quote({ code: "unknown" }).invalidCode, true);
  assert.equal(quote({ code: "unknown" }).total, 10000);
  assert.equal(quote({ code: " " }).invalidCode, false);
});

test("password login restores only the validated selection and cannot choose a redirect target", () => {
  const raw = JSON.stringify({ ...choice, total: 0, next: "//elsewhere.example" });
  const target = new URL(bookingPath(raw), "https://copod.example");
  assert.equal(target.origin, "https://copod.example");
  assert.equal(target.pathname, "/booking");
  assert.deepEqual(readSelection(target.searchParams.get("booking")), choice);
  assert.deepEqual(JSON.parse(target.searchParams.get("booking")), choice);
  for (const value of [undefined, "https://elsewhere.example", "bad", [raw], "a".repeat(513)]) {
    assert.equal(bookingPath(value), "/");
  }
});

test("rejects invalid selection fields, impossible dates and invalid feed prices", () => {
  for (const fields of [
    { guests: 0 }, { guests: 4 }, { category: "Platinum" },
    { time: "25:00" }, { date: "2027-02-29" }, { studio: "../" },
  ]) {
    assert.equal(readSelection(JSON.stringify({ ...choice, ...fields })), undefined);
  }
  assert.equal(catalogSchema.safeParse({ ...catalog, extraGuest: -1 }).success, false);
  assert.equal(catalogSchema.safeParse({ ...catalog, studios: [] }).success, false);
});

test("ambiguous studios, simultaneous slots and duplicate public offers fail closed", () => {
  const studio = catalog.studios[0];
  const slot = studio.slots[0];
  for (const fields of [
    { studios: [studio, studio] },
    { studios: [{ ...studio, slots: [slot, slot] }] },
    { offers: [...catalog.offers, { code: "demo10", percent: 50 }] },
  ]) {
    assert.equal(catalogSchema.safeParse({ ...catalog, ...fields }).success, false);
  }
});
