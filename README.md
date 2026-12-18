# Koviloka — Phase 1 codebase

**Global Digital Archanai, Pooja & Darshan marketplace**
Built by Entraiot Solutions Private Limited, Chennai.

| Role | Name |
| --- | --- |
| Founder & Director, product owner | Salvin Jones |
| CEO & Managing Director, approvals & sign-off | Shalini L |
| Client / project presenter | Namachivayam |

> Brand name **Koviloka** (Tamil *kovil* = temple + *loka* = world), formerly the working name Aaradhya.
> Check trademark and domain availability before public launch.
>
> Design reference: "Koviloka website design" canvas, theme **Temple white & kumkum** with light/dark mode.

---

## Decisions this code is built on

| Question | Decision | Where it shows up in the code |
| --- | --- | --- |
| How temples take part | **Marketplace**: many temples, each verified by a super admin | `Temple.status`, `/admin/temples/:id/review` |
| What devotees receive | **Archanai + darshan** (receipt / recorded / live, only what the temple allows) | `TempleService.darshanLevel`, temple permission flags |
| Who confirms rituals | **Both, per temple** | `Temple.fulfilmentMode` = `TEMPLE_STAFF` / `KOVILOKA_OPS` / `HYBRID` |

---

## What Phase 1 contains

**Working now**
- Login with a one-time code (mobile with country code, or email), or email + password
- Secure sessions: 15-minute access token, rotating refresh token in an httpOnly cookie, sign out of all devices, password reset, account deletion request
- Roles: devotee, temple admin, temple staff, priest, ops staff, support, super admin
- **Tenant isolation**: a temple's admins can only ever touch their own temple (unit-tested)
- My Devotional Profiles: person, pet, vehicle, property and business profiles
- Temple registration → super admin approve, reject or suspend (an authorisation document is required before approval)
- Per-temple deities (with the temple's own Tamil/Sanskrit names)
- Per-temple service catalogue: price, capacity, who it can be booked for, darshan level, and **only the details that temple asks for** (no forced nakshatra, rasi or gotra)
- Staff and priest management per temple
- Audit log for every important change
- Public website: home, temple directory with search, temple pages
- Partner portal and Super Admin portal
- A Back button on every inner page
- Look: Temple white & kumkum, with a light/dark toggle in the header (remembered per browser)
- Language picker with 220 languages in their own scripts; hero text already translated into 12 (English, Tamil, Hindi, Telugu, Kannada, Malayalam, Marathi, Bengali, Gujarati, Malay, French, Spanish). Others show English until a translation service is connected (see docs/INTEGRATIONS.md)

**Phase 3 – booking engine (new)**
- Temples open time slots per service (date range × times, people per slot) and can close a single slot
- Devotees book: pick saved profiles or type names, give only the details that temple asks for, pick date and time
- The seat is held for 15 minutes with a database row lock, so two people can never take the last seat; a double-tap never books twice
- Payment: Razorpay (test keys until go-live). A booking turns **Paid** only after the server checks Razorpay's signature AND fetches the payment from Razorpay, or a signed webhook arrives. A browser can't fake it
- `PAYMENT_PROVIDER=sandbox` gives a clearly labelled TEST payment for development; it is refused in production
- Unpaid holds release their seat automatically; late payments re-take the seat or become a refund
- Temple Bookings tab: day list of names for the priest, Confirm or "Can't perform" (→ full refund due), print
- Devotee: My bookings, booking page with live progress, cancel within the temple's free-cancellation window

**Already in the database, built in later phases:** refunds processing, settlements, priest assignments, media and darshan, prasadam, notifications, reviews, support tickets, festivals. See `docs/ROADMAP.md`.

---

## Run it on your laptop (Windows PowerShell)

You need Node 20+ and Docker Desktop (open and running).

```powershell
# 1. Unzip and go into the project
Expand-Archive "$HOME\Downloads\Koviloka-Phase1.zip" -DestinationPath "$HOME\Projects" -Force
cd "$HOME\Projects\koviloka"

# 2. Stop the old Aaradhya database so the port is free (its data is kept, nothing deleted)
docker stop aaradhya-postgres

# 3. Install packages and start the Koviloka database
npm install
npm run db:up

# 4. Environment files with fresh random secrets
Copy-Item .env.example apps\api\.env
$a = [guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N')
$b = [guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N')
(Get-Content apps\api\.env) -replace 'change-me-access', $a -replace 'change-me-refresh', $b | Set-Content apps\api\.env -Encoding ascii
'NEXT_PUBLIC_API_URL="http://localhost:4000/api"' | Set-Content apps\web\.env.local -Encoding ascii

# 5. Create the tables and add the starting data
cd apps\api
npx prisma migrate dev --name init
npx prisma db seed
cd ..\..

# 6. Start the API in a new window, then the website here
Start-Process powershell -ArgumentList "-NoExit","-Command","cd '$PWD'; npm run dev:api"
npm run dev:web

# 7. Tests (any time later)
npm test
```

To try a booking: open the demo temple → **Book now** → pick a date → **Hold my seat & pay** → **Complete test payment**. Then sign in to the Temple partner portal → **Bookings** tab to confirm it.

Sign in at `http://localhost:3000/login` with the `SEED_SUPERADMIN_EMAIL` / password from `.env`.
OTP codes are printed in the API terminal while `OTP_PROVIDER=console` (development only).

The seed creates one temple clearly named **"Koviloka Demo Temple (DEMO DATA)"**. It is fictional and is never created when `NODE_ENV=production`.

---

## Project layout

```
koviloka/
├─ apps/api        NestJS + Prisma + PostgreSQL
│  ├─ prisma/schema.prisma   full data model (all 30+ tables)
│  ├─ prisma/seed.ts
│  └─ src/  auth · users · temples · deities · services · admin · audit · common
├─ apps/web        Next.js 14 (App Router) + Tailwind
│  └─ app/  / · /login · /temples · /temples/[slug] · /account · /partner · /partner/register · /partner/[templeId] · /admin
├─ docs/           ARCHITECTURE · INTEGRATIONS · ROADMAP
└─ docker-compose.yml
```

## Docs
- `docs/ARCHITECTURE.md`: how the parts connect, the security rules and the booking lifecycle
- `docs/INTEGRATIONS.md`: every outside account or approval needed to go live
- `docs/ROADMAP.md`: Phases 2–7 and the mandatory test cases

## Phase 3.5 – Donations, money split, temple music, live darshan, all-temples directory

- **All temples** tab on *Explore temples*: 719 sacred temples (Paadal Petra Sthalam, Divya Desam, Jyotirlinga, Shakti Peetha, Navagraha, Arupadai Veedu…) from the Koviloka temple directory, labelled *Not on Koviloka yet*, with **Request this temple** (counts shown in Super Admin).
- **Temple page tabs:** Archanai · Donate · Music · Prasadam · Live.
- **Donations** (Hundi, Annadanam, Abhishekam, Renovation, Go seva) with receipt page.
- **Money split** through Razorpay Route: temple / priest dakshina / Koviloka fee, see `docs/INTEGRATIONS.md`.
- **Temple music:** temples release their own recordings (rights confirmed); site-wide player keeps playing across pages.
- **Live darshan:** temples schedule YouTube Live sessions; devotees watch on the temple page.
- **Partner portal:** new Donations, Payouts, Music, Live and Prasadam tabs.
- Home page **For devotees / For temples** switch, custom dropdowns everywhere, site always opens in light mode.

No migration command is needed on Render: the start command runs `prisma db push`, which adds the new tables.
Locally: `cd apps/api; npx prisma db push; npx prisma generate; npx prisma db seed`.
