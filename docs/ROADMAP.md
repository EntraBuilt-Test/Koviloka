# Roadmap

| Phase | Scope | Status |
| --- | --- | --- |
| 1 | Architecture, design system, full database schema, authentication, roles, tenant isolation, temple registration and approval, deities, service catalogue, devotional profiles, partner and admin portals | **Done (this delivery)** |
| 2 | Public site polish: temple photos and gallery, deity pages, festival calendar, maps, Tamil language, FAQ, legal pages | Next |
| 3 | Booking engine: slot generation, slot locking (row lock in a DB transaction), 15-minute hold, Razorpay test mode + dev sandbox, signature & webhook verification, temple confirm / can't-perform, cancellation | **Done** (invoices + email/SMS/WhatsApp notifications move to Phase 3b) |
| 4 | Temple operations: accept/reject, priest assignment, mobile priest portal, start/complete, exceptions, ops-team queue for KOVILOKA_OPS and HYBRID temples | |
| 5 | Darshan media (S3 signed URLs, review before release), live darshan, prasadam and shipping | |
| 6 | Super admin finance: commissions, settlements, refunds, reconciliation, analytics, support tickets | |
| 7 | Security and performance testing, UAT with 1–2 pilot temples, production deployment | |

## Mandatory test cases (from the master prompt)

| # | Test | Phase |
| --- | --- | --- |
| 1 | Register a devotee | 1 ✅ |
| 2 | Create multiple devotional profiles | 1 ✅ |
| 3 | Register a demo temple | 1 ✅ |
| 4 | Create a temple service | 1 ✅ |
| 5 | Configure service eligibility | 1 ✅ |
| 6 | Create available slots | 3 ✅ |
| 7 | Book an Archanai | 3 ✅ |
| 8 | Prevent duplicate slot booking | 3 ✅ (row lock + idempotency key) |
| 9 | Process a sandbox payment | 3 ✅ |
| 10 | Verify the payment webhook | 3 ✅ (unit test `razorpay.spec.ts`) |
| 11 | Send booking details to the temple | 3 ✅ (Bookings tab) |
| 12–14 | Assign priest, in progress, completed | 4 |
| 15–16 | Upload and view darshan media | 5 |
| 17–19 | Cancellation, refund, temple report | 6 |
| 20 | Unauthorized users cannot access another temple's data | 1 ✅ (unit test `temple-access.spec.ts`) |
