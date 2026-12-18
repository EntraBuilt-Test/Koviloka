import { createHmac, timingSafeEqual } from 'crypto';

/** Razorpay's checkout signature: HMAC-SHA256 of "order_id|payment_id" with the key secret. */
export function checkoutSignatureValid(orderId: string, paymentId: string, signature: string, keySecret: string) {
  const expected = createHmac('sha256', keySecret).update(`${orderId}|${paymentId}`).digest('hex');
  return safeEqual(expected, signature);
}

/** Razorpay's webhook signature: HMAC-SHA256 of the raw request body with the webhook secret. */
export function webhookSignatureValid(rawBody: Buffer | string, signature: string, webhookSecret: string) {
  const expected = createHmac('sha256', webhookSecret).update(rawBody).digest('hex');
  return safeEqual(expected, signature);
}

function safeEqual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b ?? '');
  return x.length === y.length && timingSafeEqual(x, y);
}

/** Thin client for the two Razorpay calls we need. Keys come only from the server's environment. */
export class RazorpayClient {
  constructor(private keyId: string, private keySecret: string) {}

  private async call<T>(method: 'GET' | 'POST' | 'PATCH', path: string, body?: unknown): Promise<T> {
    const res = await fetch(`https://api.razorpay.com/v1${path}`, {
      method,
      headers: {
        Authorization: 'Basic ' + Buffer.from(`${this.keyId}:${this.keySecret}`).toString('base64'),
        'Content-Type': 'application/json',
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const json = (await res.json().catch(() => ({}))) as any;
    if (!res.ok) throw new Error(json?.error?.description ?? `Razorpay ${res.status}`);
    return json as T;
  }

  createOrder(amount: number, currency: string, receipt: string, notes: Record<string, string>) {
    return this.call<{ id: string; amount: number; currency: string; status: string }>('POST', '/orders', {
      amount, currency, receipt, notes, payment_capture: 1,
    });
  }

  fetchPayment(paymentId: string) {
    return this.call<{ id: string; order_id: string; amount: number; currency: string; status: string; method?: string }>('GET', `/payments/${paymentId}`);
  }

  /**
   * Razorpay Route: move parts of a captured payment to linked accounts (temple, priest).
   * on_hold keeps the money with Razorpay until we release it (e.g. after the Archanai is done).
   */
  transfer(paymentId: string, transfers: { account: string; amount: number; currency: string; notes?: Record<string, string>; on_hold?: boolean }[]) {
    return this.call<{ items: { id: string; recipient: string; amount: number }[] }>('POST', `/payments/${paymentId}/transfers`, {
      transfers: transfers.map((t) => ({ ...t, on_hold: t.on_hold ? 1 : 0 })),
    });
  }

  releaseTransfer(transferId: string) {
    return this.call<{ id: string; on_hold: boolean }>('PATCH', `/transfers/${transferId}`, { on_hold: 0 });
  }

  capture(paymentId: string, amount: number, currency: string) {
    return this.call<{ status: string }>('POST', `/payments/${paymentId}/capture`, { amount, currency });
  }
}
