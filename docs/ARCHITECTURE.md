# Koviloka — Architecture

Prepared for Salvin Jones (Founder & Director) and Shalini L (CEO & MD), Entraiot Solutions.

## The big picture (in plain words)

Think of it like a farm cooperative. The **database** is the common granary: everything is stored in one place. The **API** is the cooperative office: nobody reaches into the granary directly; every request goes through the office, which checks who you are and which field (temple) is yours. The **website** is the counter where devotees, temples and admins are served.

```
 Devotee / Temple admin / Priest / Super admin
                 │  browser (Next.js, port 3000)
                 ▼
        Koviloka API (NestJS, port 4000)
   login → role check → temple check → audit log
                 │
                 ▼
          PostgreSQL (Prisma)
```

## Five portals, one backend

| Portal | Route | Phase 1 status |
| --- | --- | --- |
| Public website | `/`, `/temples`, `/temples/[slug]` | Built |
| Devotee portal | `/account` (My Devotional Profiles) | Profiles built; booking in Phase 3 |
| Temple portal | `/partner`, `/partner/[templeId]` | Registration, deities, services, staff built |
| Priest portal | – | Phase 4 (roles + PriestProfile already exist) |
| Super Admin | `/admin` | Stats, temple review, audit log API built |

## Security rules enforced in code

1. **Every API route needs a login** unless marked `@Public()` (global `JwtAuthGuard`).
2. **Role check** via `@Roles(...)` (global `RolesGuard`).
3. **Temple check**: every temple-scoped action calls `assertTempleAccess(user, templeId)` in `common/temple-access.ts`. One function, one rule, unit-tested.
4. Access token lives 15 minutes in browser memory only. Refresh token is an httpOnly cookie, stored hashed, rotated on every use; reuse of an old token signs the user out everywhere.
5. OTPs are hashed, expire in 5 minutes, allow 5 attempts, with a 30-second resend cooldown and rate limits.
6. Passwords: bcrypt (cost 12). No card data is ever stored.
7. Helmet headers, strict CORS, input whitelisting (unknown fields are rejected).
8. Audit log for temple registration, approvals, role grants, service changes, failed logins and password resets.

## Fulfilment mode ("Both, per temple")

`Temple.fulfilmentMode`:
- `TEMPLE_STAFF`: temple priests and admins assign, perform and confirm.
- `KOVILOKA_OPS`: the central Koviloka ops team (`OPS_STAFF` role) coordinates and confirms with the temple.
- `HYBRID`: either may confirm; `Booking.confirmedBy` and `BookingStatusHistory` record who did it.

## Darshan rules

A service can only offer `RECORDED` darshan if the temple allows photos or video, and `LIVE` only if the temple offers live darshan. The API refuses anything else, so no darshan is promised that the temple has not permitted.

## Booking lifecycle (Phase 3–4, statuses already in schema)

```
CREATED → PAYMENT_PENDING → PAID (verified webhook only) → TEMPLE_CONFIRMED
→ PRIEST_ASSIGNED → SCHEDULED → IN_PROGRESS → COMPLETED → PROOF_AVAILABLE
side paths: REJECTED_BY_TEMPLE · RESCHEDULE_REQUESTED · RESCHEDULED · CANCELLED
            REFUND_PENDING · REFUNDED · SERVICE_EXCEPTION · EXPIRED
```
Every change writes a `BookingStatusHistory` row (who, role, when, reason).

## Data design notes
- Money is stored as whole paise (`priceMinor`). This avoids rounding errors.
- One `DevotionalProfile` table covers person, pet, vehicle, property and business; kind-specific fields go in `attributes`, limited to an allowed list per kind.
- `BookingProfile.snapshot` freezes the details at booking time, so later profile edits never change what the priest was asked to do.
- Deleting a devotional profile archives it, so past bookings stay intact.
