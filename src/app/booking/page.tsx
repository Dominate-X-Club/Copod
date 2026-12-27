import Link from "next/link";
import { readSelection } from "@/lib/booking";
import { createClient } from "@/utils/supabase/server";
import { loadCatalog } from "./catalog";
import BookingPlanner from "./BookingPlanner";

export const metadata = { title: "Plan your recording | Copod" };

export default async function BookingPage({ searchParams }: { searchParams: { booking?: string } }) {
  const now = Date.now();
  const [schedule, { data }] = await Promise.all([
    loadCatalog(now).catch(() => null),
    createClient().auth.getUser(),
  ]);

  return (
    <main className="min-h-screen bg-black px-4 py-8 text-white sm:px-8 sm:py-12">
      <div className="mx-auto max-w-5xl">
        <nav className="flex flex-wrap justify-between gap-4 underline-offset-4">
          <Link href="/" className="underline">Back to Copod</Link>
          <Link href="/facilities" className="underline">Facilities and pricing</Link>
        </nav>
        <h1 className="mt-6 text-4xl font-bold tracking-tight sm:text-6xl">Plan your recording</h1>
        {!schedule ? (
          <p role="alert" className="mt-6">
            The studio schedule is unavailable. <a href="/booking" className="underline">Try again</a>
          </p>
        ) : (
          <BookingPlanner
            {...schedule}
            initialNow={now}
            initialSelection={readSelection(searchParams.booking)}
            signedIn={Boolean(data.user)}
          />
        )}
      </div>
    </main>
  );
}
