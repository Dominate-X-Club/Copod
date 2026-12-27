import { test } from "node:test";
import assert from "node:assert/strict";
import { catalogSchema, estimate, readSelection, startingRates } from "../src/lib/booking.ts";

const now = Date.parse("2027-05-01T10:00:00+05:30");
const first = { date: "2027-05-02", time: "12:00", price: 5000 };
const catalog = catalogSchema.parse({
  studios: [
    { id: "a", name: "A", slots: [
      { ...first, date: "2027-05-01", time: "10:00", price: 1 },
      { ...first, date: "2027-05-01", price: 5900 },
      { ...first, date: "2027-05-03", time: "08:00" },
      { ...first, time: "17:00" },
      first,
    ] },
    { id: "b", name: "B", slots: [{ ...first, price: 4500 }] },
    { id: "closed", name: "Closed", slots: [] },
  ],
  extraGuest: 400,
  upgrades: { Silver: 50, Gold: 1200, Diamond: 2000 },
  offers: [{ code: "HALF", percent: 50 }],
});

test("starting prices exclude past slots and break ties by studio-local date and time", () => {
  const prices = startingRates(catalog, "a", now);
  assert.equal(prices.date, first.date);
  assert.equal(prices.time, first.time);
  assert.equal(prices.rows[0].rates[0].total, 5050);
  assert.equal(startingRates(catalog, "b", now).rows[0].rates[0].total, 4550);
});

test("all nine totals use live guest and tier fees and link to the matching undiscounted quote", () => {
  const { rows } = startingRates(catalog, "a", now);
  assert.deepEqual(rows.map(row => row.rates.map(rate => rate.total)), [
    [5050, 5450, 5850], [6200, 6600, 7000], [7000, 7400, 7800],
  ]);
  for (const { category, rates } of rows) {
    rates.forEach(({ total, href }, i) => {
      const url = new URL(href, "https://example.com");
      assert.equal(url.pathname, "/booking");
      const raw = url.searchParams.get("booking");
      const selection = readSelection(raw);
      assert.deepEqual(JSON.parse(raw), {
        studio: "a", date: first.date, time: first.time, category, guests: i + 1, code: "",
      });
      assert.equal(estimate(catalog, selection, now).total, total);
      assert.equal(estimate({ ...catalog, extraGuest: 500 }, selection, now).total, total + 100 * i);
    });
  }
});

test("never advertises a rate for an unknown, empty or fully expired studio", () => {
  assert.equal(startingRates(catalog, "unknown", now), undefined);
  assert.equal(startingRates(catalog, "closed", now), undefined);
  assert.equal(startingRates(catalog, "a", Date.parse("2027-05-04")), undefined);
});
