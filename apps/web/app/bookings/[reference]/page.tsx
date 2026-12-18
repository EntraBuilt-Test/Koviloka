'use client';
import { useCallback, useEffect, useState } from 'react';
import { api, rupees, useAuth } from '@/lib/api';
import { RequireLogin } from '@/components/chrome';
import { STATUS_LABEL, STATUS_TONE } from '@/lib/status';

declare global { interface Window { Razorpay?: any } }

const loadRazorpay = () =>
  new Promise<boolean>((resolve) => {
    if (window.Razorpay) return resolve(true);
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });

function Detail({ reference }: { reference: string }) {
  const { user } = useAuth();
  const [b, setB] = useState<any>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [sandbox, setSandbox] = useState<any>(null);
  const [now, setNow] = useState(Date.now());

  const load = useCallback(() => api(`/bookings/${reference}`).then(setB).catch((e) => setError(e.message)), [reference]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  // While waiting on a payment, check back every few seconds (the webhook may land first)
  useEffect(() => {
    if (b?.status !== 'PAYMENT_PENDING') return;
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [b?.status, load]);

  const pay = async () => {
    setError(''); setBusy(true);
    try {
      const c = await api('/payments/checkout', { method: 'POST', body: JSON.stringify({ bookingReference: reference }) });
      if (c.provider === 'sandbox') { setSandbox(c); return; }
      if (!(await loadRazorpay())) throw new Error('Could not load the payment window. Check your connection.');
      const rzp = new window.Razorpay({
        key: c.keyId, order_id: c.orderId, amount: c.amount, currency: c.currency,
        name: 'Koviloka', description: c.description, prefill: c.prefill, theme: { color: '#C8102E' },
        handler: async (r: any) => {
          try {
            await api('/payments/verify', { method: 'POST', body: JSON.stringify({ orderId: r.razorpay_order_id, paymentId: r.razorpay_payment_id, signature: r.razorpay_signature }) });
          } catch (e: any) { setError(e.message); }
          load();
        },
        modal: { ondismiss: () => setBusy(false) },
      });
      rzp.open();
    } catch (e: any) { setError(e.message); } finally { setBusy(false); }
  };

  const completeSandbox = async () => {
    setBusy(true);
    try { await api('/payments/sandbox/complete', { method: 'POST', body: JSON.stringify({ orderId: sandbox.orderId }) }); setSandbox(null); load(); }
    catch (e: any) { setError(e.message); } finally { setBusy(false); }
  };

  const cancel = async () => {
    if (!confirm('Cancel this booking?')) return;
    try { await api(`/bookings/${reference}/cancel`, { method: 'POST', body: '{}' }); load(); } catch (e: any) { setError(e.message); }
  };

  if (error && !b) return <p className="card mx-auto mt-10 max-w-lg text-center">{error}</p>;
  if (!b) return <p className="py-20 text-center">Loading…</p>;

  const own = b.devoteeId === user?.id;
  const secondsLeft = b.holdExpiresAt ? Math.max(0, Math.floor((new Date(b.holdExpiresAt).getTime() - now) / 1000)) : 0;
  const when = new Date(b.scheduledDate).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

  return (
    <div className="mx-auto max-w-4xl px-5 py-8 sm:px-8">
      <p className="text-sm text-charcoal-muted">{b.reference}</p>
      <h1 className="mt-1 text-4xl font-bold">{b.service.name}</h1>
      <p className="text-charcoal-muted">{b.temple.name}, {b.temple.city} · {when} · {b.scheduledTime} IST</p>
      <span className={`mt-3 inline-block rounded-full px-3 py-1 text-sm font-bold ${STATUS_TONE(b.status)}`}>{STATUS_LABEL[b.status] ?? b.status}</span>
      {error && <p className="error mt-4">{error}</p>}

      {own && b.status === 'PAYMENT_PENDING' && (
        <div className="card mt-6 flex flex-wrap items-center justify-between gap-4 ring-maroon/40">
          <div>
            <b className="text-lg">Pay {rupees(b.totalMinor)} to confirm</b>
            <p className="text-sm text-charcoal-muted">
              {secondsLeft > 0 ? `Your seat is held for ${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, '0')} more.` : 'The hold has ended – the seat may be released.'}
            </p>
          </div>
          <button className="btn-primary" onClick={pay} disabled={busy || secondsLeft === 0}>Pay securely</button>
        </div>
      )}

      {sandbox && (
        <div className="card mt-4 border-2 border-dashed border-turmeric">
          <b>TEST PAYMENT – no money moves</b>
          <p className="mt-1 text-sm text-charcoal-muted">The server is in sandbox mode for development. On the live site this is the Razorpay window. Sandbox payments are marked as tests and are refused in production.</p>
          <button className="btn-gold mt-3" onClick={completeSandbox} disabled={busy}>Complete test payment of {rupees(sandbox.amount)}</button>
        </div>
      )}

      <div className="mt-8 grid gap-6 sm:grid-cols-2">
        <section className="card">
          <h2 className="text-2xl font-bold">Names given to the priest</h2>
          {b.profiles.map((p: any, i: number) => (
            <div key={i} className="mt-3 border-t border-maroon/10 pt-3 text-sm">
              {Object.entries(p.snapshot).filter(([k]) => k !== 'kind').map(([k, v]) => <p key={k}><span className="text-charcoal-muted">{k}:</span> {String(v)}</p>)}
            </div>
          ))}
          {b.specialNotes && <p className="mt-3 text-sm"><span className="text-charcoal-muted">Note:</span> {b.specialNotes}</p>}
        </section>

        <section className="card">
          <h2 className="text-2xl font-bold">Progress</h2>
          <ol className="mt-3 flex flex-col gap-3">
            {b.statusHistory.map((h: any, i: number) => (
              <li key={i} className="flex gap-3">
                <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-maroon" aria-hidden />
                <div>
                  <b className="text-sm">{STATUS_LABEL[h.toStatus] ?? h.toStatus}</b>
                  <p className="text-xs text-charcoal-muted">{new Date(h.createdAt).toLocaleString()}{h.reason ? ` · ${h.reason}` : ''}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <section className="card mt-6 flex flex-wrap justify-between gap-4 text-sm">
        <div>
          <p>Subtotal {rupees(b.subtotalMinor)} · Service fee {rupees(b.feeMinor)}</p>
          <p className="text-lg font-bold">Total {rupees(b.totalMinor)}</p>
          {b.payments[0]?.isSandbox && <p className="text-xs text-maroon">Test payment (sandbox)</p>}
        </div>
        {own && ['PAYMENT_PENDING', 'PAID', 'TEMPLE_CONFIRMED'].includes(b.status) && (
          <button className="btn-ghost" onClick={cancel}>Cancel booking</button>
        )}
      </section>
    </div>
  );
}

export default function BookingPage({ params }: { params: { reference: string } }) {
  return <RequireLogin><Detail reference={params.reference} /></RequireLogin>;
}
