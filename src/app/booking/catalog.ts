import { Catalog, catalogSchema, studioDate } from "@/lib/booking";

// Demo data only. The 10k starting estimate comes from the flyer in #8.
// Other rates, offers, locations and schedules are illustrative.
function previewCatalog(now: number): Catalog {
  function schedule(times: string[], base: number) {
    return Array.from({ length: 30 }, (_, index) => {
      const date = studioDate(now, index);
      const weekend = [0, 6].includes(new Date(date).getUTCDay());
      return times.map(time => ({
        date,
        time,
        price: base + (weekend ? 1000 : 0) + (time >= "17:00" ? 500 : 0),
      }));
    }).flat();
  }

  return {
    studios: [
      { id: "delhi", name: "West End Marg, New Delhi", slots: schedule(["10:00", "13:00", "16:00", "19:00"], 10000) },
      { id: "noida", name: "Noida (example)", slots: schedule(["09:00", "12:00", "17:00"], 9500) },
    ],
    extraGuest: 500,
    upgrades: { Silver: 0, Gold: 1500, Diamond: 3000 },
    offers: [{ code: "DEMO10", percent: 10 }, { code: "REFER15", percent: 15 }],
  };
}

export async function loadCatalog(now: number) {
  const url = process.env.BOOKING_CATALOG_URL;
  if (!url) return { catalog: previewCatalog(now), preview: true };

  // A configured feed must never fall back to imaginary availability.
  const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(5000) });
  if (!response.ok) throw new Error("Could not load studio schedule");
  return { catalog: catalogSchema.parse(await response.json()), preview: false };
}
