# What we need from outside before going live

For approval by Shalini L (CEO & MD) and Salvin Jones (Founder & Director).

## Accounts and credentials

| Integration | Needed for | Phase | What to arrange |
| --- | --- | --- | --- |
| SMS OTP (MSG91 / Twilio) | Phone login | 1 → live | Account, DLT-registered sender ID and template (India), API key |
| Email (AWS SES / Resend) | Email OTP, receipts | 1 → live | Verified domain (e.g. koviloka domain), API key |
| Razorpay | Indian payments | 3 (built) | KYC'd merchant account under Entraiot. Put `rzp_test_` key ID + secret in `apps/api/.env`, set `PAYMENT_PROVIDER=razorpay`. Dashboard → Webhooks: URL `https://<api-domain>/api/payments/webhook/razorpay`, events `payment.captured`, `payment.failed`, `order.paid`, and copy its secret to `RAZORPAY_WEBHOOK_SECRET` |
| International payments | Overseas devotees | 3 | Razorpay International enablement or Stripe/PayPal, depending on merchant eligibility and cross-border settlement |
| WhatsApp Business API | Notifications | 3 | Approved WhatsApp Business account via a BSP, message templates |
| AWS S3 + CloudFront | Darshan photos and videos | 5 | Bucket, IAM user with upload-only policy, signed URLs |
| AWS IVS (or similar) | Live darshan | 5 | Channel per temple, playback auth |
| Courier API | Prasadam delivery | 5 | Courier account (domestic first) |
| Translation service (Google Cloud Translation / DeepL / Bhashini for Indian languages) | The other ~208 languages | 2 | API key; keep a do-not-translate list of temple, deity and ritual names |
| Google Maps | Temple map | 2 | API key restricted to the domain |
| Hosting | Production | 7 | AWS account (or Vercel + managed Postgres), domain, SSL |

Each integration is behind an adapter (like `OtpSender`), so the console/sandbox version can be swapped for the real one without changing the rest of the code.

## Approvals that need the temple

- Signed authorisation letter / service agreement (required by the API before approval)
- Permission for photography, video recording and live streaming
- Approved list of services, prices and the details priests need
- Temple-approved deity names (Tamil / Sanskrit)
- Commercial agreement: commission or subscription, and settlement cycle
- Bank details for settlement, collected offline and never stored in the app

## Business and compliance

- GST treatment of platform fees vs. temple offerings (check with your auditor)
- Privacy policy and consent text for storing names, birth stars and videos
- Refund and cancellation policy
- Trademark and domain check for "Koviloka"

## Money split: Razorpay Route

Every booking and donation is paid into **Koviloka's** Razorpay account, then split straight away:

| Share | Who gets it | How |
|---|---|---|
| Temple share | Temple's bank account | Razorpay Route transfer to the temple's linked account (`acc_…`). Booking money is sent **on hold** and released after the Archanai is completed (refunds stay possible). Donations go straight through. |
| Priest dakshina | Assigned priest | Recorded on payment, paid after the priest completes the Archanai. |
| Koviloka fee | Entraiot Solutions | Stays in Koviloka's account. |

Percentages come from the temple's signed **Commercial Agreement** (`percentBps`, `priestShareBps`, `donationFeeBps`); if none, the `DEFAULT_*_BPS` environment values apply. Each split is stored in `PaymentSplit` and shown to the temple in **Partner portal → Payouts**.

To switch it on:
1. Ask Razorpay to activate **Route** on the Koviloka account (needs company KYC; approval by Shalini L, MD & CEO, and Salvin Jones).
2. For each temple: Razorpay dashboard → Route → **Add account** with the temple trust's bank and KYC → copy the `acc_…` id.
3. Koviloka Super Admin → temple → **Payout account** → paste `acc_…` → Save.
4. Set `ROUTE_ENABLED=true` on the API server.

Until then, the temple share is recorded as *In weekly settlement* and paid by bank transfer.
Razorpay's own gateway fee is charged to Koviloka's account.
