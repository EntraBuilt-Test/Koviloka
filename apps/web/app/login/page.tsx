'use client';
import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { api, ApiError, useAuth } from '@/lib/api';

function LoginInner() {
  const { setSession } = useAuth();
  const router = useRouter();
  const next = useSearchParams().get('next') ?? '/account';

  const [mode, setMode] = useState<'otp' | 'password'>('otp');
  const [step, setStep] = useState<'ask' | 'code'>('ask');
  const [destination, setDestination] = useState('');
  const [code, setCode] = useState('');
  const [fullName, setFullName] = useState('');
  const [needName, setNeedName] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isNew, setIsNew] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const run = async (fn: () => Promise<void>) => {
    setError('');
    setBusy(true);
    try { await fn(); } catch (e) {
      if (e instanceof ApiError && e.code === 'NAME_REQUIRED') setNeedName(true);
      setError(e instanceof Error ? e.message : 'Something went wrong.');
    } finally { setBusy(false); }
  };

  const done = (r: any) => { setSession(r.accessToken, r.user); router.push(next); };

  const sendOtp = () => run(async () => {
    const channel = destination.includes('@') ? 'EMAIL' : 'SMS';
    await api('/auth/otp/request', { method: 'POST', body: JSON.stringify({ destination, channel }) });
    setStep('code');
  });

  const verifyOtp = () => run(async () => {
    done(await api('/auth/otp/verify', {
      method: 'POST',
      body: JSON.stringify({ destination, code, ...(fullName ? { fullName } : {}) }),
    }));
  });

  const passwordLogin = () => run(async () => {
    const path = isNew ? '/auth/register' : '/auth/login';
    done(await api(path, { method: 'POST', body: JSON.stringify(isNew ? { email, password, fullName } : { email, password }) }));
  });

  return (
    <div className="mx-auto max-w-md px-5 py-12">
      <div className="card">
        <h1 className="text-3xl">Sign in to Koviloka</h1>
        <div className="mt-5 grid grid-cols-2 rounded-full bg-ivory-deep p-1 text-sm">
          {(['otp', 'password'] as const).map((m) => (
            <button key={m} onClick={() => { setMode(m); setError(''); }}
              className={`rounded-full py-2 ${mode === m ? 'bg-surface shadow text-maroon' : 'text-charcoal-muted'}`}>
              {m === 'otp' ? 'One-time code' : 'Email & password'}
            </button>
          ))}
        </div>

        {error && <p className="error mt-4">{error}</p>}

        {mode === 'otp' && step === 'ask' && (
          <form className="mt-6 space-y-4" onSubmit={(e) => { e.preventDefault(); sendOtp(); }}>
            <label className="block">
              <span className="label">Mobile with country code, or email</span>
              <input className="input" value={destination} onChange={(e) => setDestination(e.target.value)}
                placeholder="+91 98765 43210  or  you@example.com" required />
            </label>
            <button className="btn-primary w-full" disabled={busy}>Send code</button>
          </form>
        )}

        {mode === 'otp' && step === 'code' && (
          <form className="mt-6 space-y-4" onSubmit={(e) => { e.preventDefault(); verifyOtp(); }}>
            <p className="text-sm text-charcoal-muted">We sent a 6-digit code to <b>{destination}</b>.</p>
            <input className="input text-center text-2xl tracking-[0.5em]" inputMode="numeric" maxLength={6}
              value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} aria-label="6-digit code" required />
            {needName && (
              <label className="block">
                <span className="label">Welcome! What is your name?</span>
                <input className="input" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
              </label>
            )}
            <button className="btn-primary w-full" disabled={busy || code.length !== 6}>Verify & continue</button>
            <button type="button" className="w-full text-sm text-maroon" onClick={() => { setStep('ask'); setCode(''); }}>
              Use a different number or email
            </button>
          </form>
        )}

        {mode === 'password' && (
          <form className="mt-6 space-y-4" onSubmit={(e) => { e.preventDefault(); passwordLogin(); }}>
            {isNew && (
              <label className="block"><span className="label">Full name</span>
                <input className="input" value={fullName} onChange={(e) => setFullName(e.target.value)} required /></label>
            )}
            <label className="block"><span className="label">Email</span>
              <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
            <label className="block"><span className="label">Password {isNew && '(8+ characters)'}</span>
              <input className="input" type="password" minLength={isNew ? 8 : 1} value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
            <button className="btn-primary w-full" disabled={busy}>{isNew ? 'Create account' : 'Sign in'}</button>
            <button type="button" className="w-full text-sm text-maroon" onClick={() => setIsNew(!isNew)}>
              {isNew ? 'I already have an account' : 'New here? Create an account'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default function LoginPage() {
  return <Suspense><LoginInner /></Suspense>;
}
