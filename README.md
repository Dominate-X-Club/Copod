# [Copod Studio](https://twitter.com/copodstudio)

Go from 0 to 1st Podcast with our ready to shoot, Hospitality Centric, Managed Podcast studio.
Book a slot for an instant podcast shoot at [copod.space](https://copod.space/)

## About Project

This project is the landing page cum dashboard web app for copod studio that is being built with open source technologies and is provided as a bounty on our [Dominate Twitter Club](), also have a read on the [Contribution Guide](#rules) section for rules regarding contribution to the project.

### Tech Stack

- **Framework** - [Next.js](https://nextjs.org/)
- **UI** - [Shadcn UI](https://ui.shadcn.com/)
- **Neo Brutal Theme for Shadcn** - [NBRTLSM](https://neobrutalism-components.vercel.app/docs/resources)
- **Auth** - [Supabase](https://supabase.com/auth)
- **Database** - [Supabase (Postgres)](https://supabase.com/database)
- **Payments** - [Paytm payments SDK](https://business.paytm.com/docs/getting-started)

for any query other non-tech queries feel free to contact us on our [Discord](https://discord.gg/xzx7J2WY) channel.

## Contribution Guide

To contribute to the project first fork it from Github and then create a new branch with any name you prefer and start building.

> Make sure you `fork` the project and not just simply `clone` it, forking the project will make a seperate copy on your github handle so that you can manage your own changes and only push the required ones to the main repo here.

we also adhere to the [conventional commits](https://www.conventionalcommits.org/en/v1.0.0/) standard for commiting messages so make sure you write your commit messages in that manner 

## Deploying the App

### Netlify
- `Fork` the project
- Create a new project in Netlify
- Click `Deploy` > `using github` > Choose github repo
- Create these Environment Variables
```
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
DEPLOYMENT_URL
```

> Create a supabase project with `postgres db` if not already, then find its `URL` and `ANON Key` on [supabase.com](supabase.com)

> Deployment URL is used fill the meta data json

### Recording planner

Open `/booking` without signing in. The existing Supabase middleware still
requires the project environment variables above. Select a studio, date and
start time in Indian Standard Time, then adjust guests, category and an
optional public offer. Email/password login returns to the chosen session.
The planner rechecks the selection against the current schedule and calculates
a fresh estimate. It never places a hold, takes payment or creates a booking.

With no `BOOKING_CATALOG_URL`, the page shows a clearly labelled 30-day
preview with sample rates and codes `DEMO10` and `REFER15`.
To use a studio schedule, set this server-side variable to a trusted JSON
endpoint. Each page request loads the feed without caching. A failed or
invalid response displays an error instead of preview slots.

Example response (replace the date with an upcoming date)

```json
{
  "studios": [
    {
      "id": "example",
      "name": "Example studio",
      "slots": [{ "date": "2027-01-15", "time": "10:00", "price": 10000 }]
    }
  ],
  "extraGuest": 500,
  "upgrades": { "Silver": 0, "Gold": 1500, "Diamond": 3000 },
  "offers": [{ "code": "DEMO10", "percent": 10 }]
}
```

Include only available slots. Use unique studio IDs and unique start times
per studio and date. Amounts are whole rupees. A slot includes one guest.
The discount applies after extra guests and the category upgrade. The feed
is visible to visitors and the selection travels through the login URL.
Use only publicly advertised offers. A future checkout must independently
validate availability, eligibility and price on the server.

Run `node --experimental-strip-types --test tests/booking.test.mjs` with
Node.js 22.6 or later to check scheduling, quoting and login handoff.

### Facilities and pricing

The public `/facilities` page links from `/booking`. The equipment overview
describes the [West End Marg studio in the original brief](https://github.com/Dominate-X-Club/Copod/issues/1).
It makes no assumptions about equipment at other studios or category benefits.

The price comparison uses the planner’s `BOOKING_CATALOG_URL` and preview
mode. Each studio uses its lowest-priced future slot, with the earliest start
breaking ties. The table compares all nine guest and category combinations
before discounts. Following a price sends the selection to the planner for a
fresh estimate. No rates are stored in the URL.

Run `node --experimental-strip-types --test tests/*.test.mjs` to include the
comparison and booking handoff tests.
