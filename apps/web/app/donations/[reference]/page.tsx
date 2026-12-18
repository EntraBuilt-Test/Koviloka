'use client';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { api, rupees } from '@/lib/api';
import { Icon } from '@/lib/icons';
import { loadRazorpay } from '@/lib/razorpay';

const PURPOSE: Record<string, string> = { HUNDI: 'Hundi', ANNADANAM: 'Annadanam', ABHISHEKAM: 'Abhishekam', RENOVATION: 'Renovation', GO_SEVA: 'Go seva', GENERAL: 'Offering' };

export default function DonationReceipt({ params }: { params: { reference: string } }) {
  const [d, setD] = useState<any>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => api(`/donations/${params.reference}`).then(setD).catch((e) => setError(e.message)), [params.reference]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (d?.status !== 'PENDING') return;
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [d?.status, load]);

  const payAgain = async () => {
    setBusy(true); setError('');
    try {
      if (d.provider === 'sandbox') {
        await api('/donations/sandbox/complete', { method: 'POST', body: JSON.stringify({ orderId: d.orderId }) });
        await load(); return;
      }
      if (!(await loadRazorpay())) throw new Error('Could not load the payment window.');
      new window.Razorpay({
        key: d.keyId, order_id: d.orderId, amount: d.amountMinor, currency: 'INR', name: 'Koviloka', description: `Donation – ${d.temple.name}`,
        theme: { color: '#C8102E' },
        handler: async (r: any) => {
          try { await api('/donations/verify', { method: 'POST', body: JSON.stringify({ orderId: r.razorpay_order_id, paymentId: r.razorpay_payment_id, signature: r.razorpay_signature }) }); } catch (e: any) { setError(e.message); }
          load();
        },
      }).open();
    } catch (e: any) { setError(e.message); } finally { setBusy(false); }
  };

  if (error && !d) return <p className="card mx-auto mt-10 max-w-lg text-center">{error}</p>;
  if (!d) return <div className="mx-auto mt-10 h-72 max-w-lg animate-pulse rounded-3xl bg-surface" />;

  const paid = d.status === 'PAID';
  return (
    <div className="mx-auto max-w-lg px-4 py-10">
      <div className="kvl-pop overflow-hidden rounded-[28px] bg-surface shadow-xl ring-1 ring-maroon/10">
        <div className={`relative px-6 pb-8 pt-10 text-center text-white ${paid ? 'bg-gradient-to-br from-maroon to-maroon-light' : d.status === 'FAILED' ? 'bg-charcoal' : 'bg-gradient-to-br from-turmeric to-maroon'}`}>
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-white/20 backdrop-blur">
            <Icon name={paid ? 'check' : d.status === 'FAILED' ? 'x' : 'clock'} size={32} strokeWidth={2.4} />
          </span>
          <p className="mt-4 font-tamil text-turmeric">{paid ? 'நன்றி · Thank you' : d.status === 'FAILED' ? 'Payment failed' : 'Waiting for payment'}</p>
          <p className="mt-1 font-display text-5xl font-extrabold">{rupees(d.amountMinor)}</p>
          <p className="mt-1 text-white/85">{PURPOSE[d.purpose] ?? 'Offering'} · {d.temple.name}</p>
          {d.isSandbox && <span className="absolute right-4 top-4 rounded-full bg-white/25 px-2 py-0.5 text-[11px] font-bold">TEST · no money moved</span>}
        </div>
        <div className="flex flex-col gap-3 p-6 text-sm">
          <div className="flex justify-between"><span className="text-charcoal-muted">Receipt</span><b className="font-mono">{d.reference}</b></div>
          <div className="flex justify-between"><span className="text-charcoal-muted">Given by</span><b>{d.donorName}</b></div>
          {d.paidAt && <div className="flex justify-between"><span className="text-charcoal-muted">Paid</span><b>{new Date(d.paidAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</b></div>}
          {paid && (d.split?.TEMPLE != null) && (
            <div className="mt-2 rounded-2xl bg-ivory p-4">
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-charcoal-muted">Where your offering goes</p>
              <div className="flex justify-between"><span>To the temple</span><b>{rupees(d.split.TEMPLE)}</b></div>
              {d.split.PLATFORM != null && <div className="flex justify-between text-charcoal-muted"><span>Koviloka fee</span><span>{rupees(d.split.PLATFORM)}</span></div>}
            </div>
          )}
          {error && <p className="error">{error}</p>}
          {d.status === 'PENDING' && (
            d.provider === 'sandbox'
              ? <button className="btn-primary w-full" disabled={busy} onClick={payAgain}>Complete TEST payment (no money moves)</button>
              : <button className="btn-primary w-full" disabled={busy} onClick={payAgain}><Icon name="lock" size={18} /> Pay now</button>
          )}
          <Link href={`/temples/${d.temple.slug}`} className="btn-ghost mt-2 w-full">Back to the temple</Link>
        </div>
      </div>
    </div>
  );
}
