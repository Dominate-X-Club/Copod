import { Camera, Mic2, Sofa } from "lucide-react";
import Link from "next/link";
import { guests, startingRates } from "@/lib/booking";
import { loadCatalog } from "../booking/catalog";

export const metadata = { title: "Facilities and pricing | Copod" };
export const dynamic = "force-dynamic";

const rupees = new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", maximumFractionDigits: 0,
});
const dateLabel = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium", timeZone: "UTC",
});

const facilities = [
  { Icon: Mic2, label: "Sound", detail: "Microphones and a mixer" },
  { Icon: Camera, label: "Video", detail: "Cameras and lighting" },
  { Icon: Sofa, label: "Studio", detail: "Seating and an on-site attendant" },
];

export default async function FacilitiesPage() {
  const now = Date.now();
  const schedule = await loadCatalog(now).catch(() => null);

  return (
    <main className="min-h-screen bg-black px-4 py-8 text-white sm:px-8 sm:py-12">
      <div className="mx-auto max-w-5xl">
        <nav className="flex flex-wrap justify-between gap-4 underline-offset-4">
          <Link href="/" className="underline">Back to Copod</Link>
          <Link href="/booking" className="underline">Browse recording times</Link>
        </nav>
        <h1 className="mt-6 text-4xl font-bold tracking-tight sm:text-6xl">Facilities and pricing</h1>

        <section aria-labelledby="studio" className="my-8 bg-white p-5 text-black sm:p-7">
          <h2 id="studio" className="text-2xl font-bold">West End Marg, New Delhi</h2>
          <dl className="mt-5 grid gap-5 sm:grid-cols-3">
            {facilities.map(({ Icon, label, detail }) => (
              <div key={label} className="grid grid-cols-[auto_1fr] gap-x-3">
                <Icon aria-hidden="true" className="row-span-2 mt-1" />
                <dt className="font-bold">{label}</dt>
                <dd>{detail}</dd>
              </div>
            ))}
          </dl>
        </section>

        <h2 className="text-3xl font-bold">Compare starting prices</h2>
        {!schedule ? (
          <p role="alert" className="mt-4">
            Prices are unavailable. <a href="/facilities" className="underline">Try again</a>
          </p>
        ) : (
          <>
            {schedule.preview && (
              <p className="mt-4 border-l-4 border-mainAccent pl-3 font-bold text-mainAccent">
                Preview only. The schedules, locations and prices below are examples.
              </p>
            )}
            <p className="mt-4 max-w-2xl">
              Each table uses that studio’s lowest-priced upcoming slot. One guest is included.
              Each additional guest costs {rupees.format(schedule.catalog.extraGuest)}.
              Select a total to review the session or apply a code before signing in.
            </p>
            <div className="mt-6 grid items-start gap-6 lg:grid-cols-2">
              {schedule.catalog.studios.map(studio => {
                const prices = startingRates(schedule.catalog, studio.id, now);
                return (
                  <section key={studio.id} className="min-w-0 border-2 border-white p-3 sm:p-5">
                    <h3 className="break-words text-xl font-bold">{studio.name}</h3>
                    {!prices ? (
                      <p className="mt-2">No upcoming slots to price.</p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-right text-sm tabular-nums sm:text-base">
                          <caption className="pb-5 pt-1 text-left text-neutral-200">
                            <span className="sr-only">{studio.name} estimates for </span>
                            {dateLabel.format(new Date(prices.date))} at {prices.time} IST
                          </caption>
                          <thead>
                            <tr>
                              <th scope="col" className="pb-2 text-left">Category</th>
                              {guests.map(count => (
                                <th key={count} scope="col" className="pb-2 pl-2">
                                  {count} {count === 1 ? "guest" : "guests"}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {prices.rows.map(({ category, rates }) => (
                              <tr key={category} className="border-t border-dashed border-neutral-500">
                                <th scope="row" className="text-left">{category}</th>
                                {rates.map((rate, i) => (
                                  <td key={guests[i]}>
                                    {rate && (
                                      <Link
                                        prefetch={false}
                                        href={rate.href}
                                        className="block py-3 pl-2 text-mainAccent underline underline-offset-4 hover:bg-white hover:text-black focus-visible:outline focus-visible:-outline-offset-2"
                                      >
                                        <span className="sr-only">{studio.name}, {category}, {guests[i]} guest{guests[i] > 1 ? "s" : ""}, </span>
                                        {rupees.format(rate.total)}
                                      </Link>
                                    )}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
            <p className="mt-5 text-sm text-neutral-300">
              Estimates exclude discounts. The planner checks availability and prices again.
              Selecting a price does not reserve a slot.
            </p>
          </>
        )}
      </div>
    </main>
  );
}
