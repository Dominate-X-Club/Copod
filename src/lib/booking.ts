import { z } from "zod";

export const guests = [1, 2, 3] as const;
export const categories = ["Silver", "Gold", "Diamond"] as const;

const amount = z.number().int().min(0).max(10_000_000);
const studioId = z.string().regex(/^[a-z0-9-]{1,48}$/);
const day = z.string().date();
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const code = z.string().trim().toUpperCase().max(32);

function unique(values: string[]) {
  return new Set(values).size === values.length;
}

// Public schedule and advertised offers only. All rates are in whole rupees.
export const catalogSchema = z.object({
  studios: z.array(z.object({
    id: studioId,
    name: z.string().min(1),
    slots: z.array(z.object({ date: day, time, price: amount.positive() }))
      .refine(slots => unique(slots.map(slot => slot.date + slot.time))),
  })).nonempty().refine(studios => unique(studios.map(studio => studio.id))),
  extraGuest: amount,
  upgrades: z.object({ Silver: amount, Gold: amount, Diamond: amount }),
  offers: z.array(z.object({ code: code.min(1), percent: z.number().int().min(1).max(100) }))
    .refine(offers => unique(offers.map(offer => offer.code))),
});

export type Catalog = z.infer<typeof catalogSchema>;
export type Studio = Catalog["studios"][number];

const selectionSchema = z.object({
  studio: studioId,
  date: day,
  time,
  guests: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  category: z.enum(categories),
  code,
});

export type Selection = z.infer<typeof selectionSchema>;

// Only carry booking fields through login, never a price or redirect URL.
export function readSelection(raw: unknown): Selection | undefined {
  if (typeof raw !== "string" || raw.length > 512) return;
  try {
    return selectionSchema.parse(JSON.parse(raw));
  } catch {
    return;
  }
}

export function bookingPath(raw: unknown) {
  const selection = readSelection(raw);
  return selection ? "/booking?booking=" + encodeURIComponent(JSON.stringify(selection)) : "/";
}

// All studios are in Delhi NCR. India uses UTC+05:30 year-round.
export function studioDate(now: number, offsetDays = 0) {
  return new Date(now + 330 * 60_000 + offsetDays * 86_400_000)
    .toISOString().slice(0, 10);
}

function upcoming(slot: Studio["slots"][number], now: number) {
  return Date.parse(slot.date + "T" + slot.time + ":00+05:30") > now;
}

export function nextAvailableDate(studio: Studio, now: number) {
  return studio.slots.filter(slot => upcoming(slot, now)).map(slot => slot.date).sort()[0];
}

export function availableSlots(studio: Studio, date: string, now: number) {
  return studio.slots
    .filter(slot => slot.date === date && upcoming(slot, now))
    .sort((a, b) => a.time.localeCompare(b.time));
}

export function estimate(catalog: Catalog, selection: Selection, now: number) {
  const studio = catalog.studios.find(item => item.id === selection.studio);
  if (!studio) return;
  const slot = availableSlots(studio, selection.date, now).find(item => item.time === selection.time);
  if (!slot) return;

  const extraGuests = (selection.guests - 1) * catalog.extraGuest;
  const upgrade = catalog.upgrades[selection.category];
  const price = slot.price + extraGuests + upgrade;
  const code = selection.code.trim().toUpperCase();
  const offer = catalog.offers.find(item => item.code === code);
  const discount = Math.round(price * (offer?.percent ?? 0) / 100);
  return {
    base: slot.price, extraGuests, upgrade, discount,
    invalidCode: Boolean(code && !offer),
    total: price - discount,
  };
}

// Guest fees and upgrades are fixed across slots. Pick the least expensive
// future slot per studio, then break price ties by date and start time.
export function startingRates(catalog: Catalog, studioId: string, now: number) {
  const studio = catalog.studios.find(item => item.id === studioId);
  const slot = studio?.slots.filter(item => upcoming(item, now)).sort((a, b) =>
    a.price - b.price || a.date.localeCompare(b.date) || a.time.localeCompare(b.time)
  )[0];
  if (!slot) return;

  const { date, time } = slot;
  const rows = categories.map(category => ({
    category,
    rates: guests.map(count => {
      const selection = { studio: studioId, date, time, category, guests: count, code: "" };
      const quote = estimate(catalog, selection, now);
      if (!quote) return;
      return { total: quote.total, href: bookingPath(JSON.stringify(selection)) };
    }),
  }));
  return { date, time, rows };
}
