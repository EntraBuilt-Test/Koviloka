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
