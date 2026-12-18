'use client';
/**
 * One music player for the whole site: a song keeps playing while the devotee moves between
 * pages and tabs. Shows as a slim bar at the bottom with play/pause, next and a progress line.
 */
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { Icon } from './icons';

export type Track = { id: string; title: string; artist?: string | null; deityName?: string | null; audioUrl: string; coverUrl?: string | null; templeName?: string };
type Ctx = { current: Track | null; playing: boolean; play: (t: Track, queue?: Track[]) => void; toggle: () => void };
const PlayerCtx = createContext<Ctx | null>(null);
export const usePlayer = () => useContext(PlayerCtx)!;

export function PlayerProvider({ children }: { children: ReactNode }) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [queue, setQueue] = useState<Track[]>([]);
  const [current, setCurrent] = useState<Track | null>(null);
  const [playing, setPlaying] = useState(false);
  const [t, setT] = useState({ pos: 0, dur: 0 });
  const [err, setErr] = useState('');
  const path = usePathname();

  useEffect(() => {
    const a = new Audio();
    a.preload = 'metadata';
    audio.current = a;
    const on = () => setT({ pos: a.currentTime, dur: a.duration || 0 });
    a.addEventListener('timeupdate', on);
    a.addEventListener('loadedmetadata', on);
    a.addEventListener('play', () => setPlaying(true));
    a.addEventListener('pause', () => setPlaying(false));
    a.addEventListener('error', () => { setPlaying(false); setErr('This song could not be played.'); });
    return () => { a.pause(); a.src = ''; };
  }, []);

  const start = useCallback((tr: Track) => {
    const a = audio.current; if (!a) return;
    setErr(''); setCurrent(tr);
    a.src = tr.audioUrl;
    a.play().catch(() => setPlaying(false));
    if ('mediaSession' in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({ title: tr.title, artist: tr.artist ?? tr.templeName ?? 'Koviloka', album: tr.templeName ?? 'Koviloka', artwork: tr.coverUrl ? [{ src: tr.coverUrl }] : [] });
    }
  }, []);

  const next = useCallback((dir = 1) => {
    if (!current || queue.length < 2) return;
    const i = queue.findIndex((q) => q.id === current.id);
    start(queue[(i + dir + queue.length) % queue.length]);
  }, [current, queue, start]);

  useEffect(() => {
    const a = audio.current; if (!a) return;
    const end = () => next(1);
    a.addEventListener('ended', end);
    if ('mediaSession' in navigator) {
      navigator.mediaSession.setActionHandler('nexttrack', () => next(1));
      navigator.mediaSession.setActionHandler('previoustrack', () => next(-1));
    }
    return () => a.removeEventListener('ended', end);
  }, [next]);

  const play = useCallback((tr: Track, q?: Track[]) => {
    if (q) setQueue(q);
    if (current?.id === tr.id) { audio.current?.paused ? audio.current.play() : audio.current?.pause(); return; }
    start(tr);
  }, [current, start]);
  const toggle = useCallback(() => { const a = audio.current; if (!a || !current) return; a.paused ? a.play() : a.pause(); }, [current]);
  const close = () => { audio.current?.pause(); setCurrent(null); };

  const hidden = !current || path?.startsWith('/book/');
  const pct = t.dur ? (t.pos / t.dur) * 100 : 0;
  const mmss = (s: number) => (Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00');

  return (
    <PlayerCtx.Provider value={{ current, playing, play, toggle }}>
      {children}
      {!hidden && current && (
        <div className="kvl-pop fixed inset-x-2 bottom-2 z-40 mx-auto max-w-3xl overflow-hidden rounded-2xl bg-charcoal text-ivory shadow-2xl sm:inset-x-4 sm:bottom-4">
          <div className="absolute left-0 top-0 h-[3px] bg-gradient-to-r from-maroon to-turmeric" style={{ width: `${pct}%` }} />
          <div className="flex items-center gap-3 p-2.5 pr-3">
            {current.coverUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={current.coverUrl} alt="" className="h-11 w-11 rounded-xl object-cover" />
            ) : (
              <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-maroon to-turmeric ${playing ? 'animate-pulse' : ''}`}><Icon name="sunrise" size={20} /></span>
            )}
            <div className="min-w-0 flex-1">
              <b className="block truncate text-sm">{current.title}</b>
              <span className="block truncate text-xs opacity-70">{err || [current.artist, current.templeName].filter(Boolean).join(' · ')}</span>
            </div>
            <span className="hidden font-mono text-xs opacity-60 sm:inline">{mmss(t.pos)} / {mmss(t.dur)}</span>
            {queue.length > 1 && <button aria-label="Previous song" onClick={() => next(-1)} className="hidden h-9 w-9 place-items-center rounded-full hover:bg-white/10 sm:grid"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M6 5h2v14H6zM20 5v14L9 12z" /></svg></button>}
            <button aria-label={playing ? 'Pause' : 'Play'} onClick={toggle} className="grid h-11 w-11 place-items-center rounded-full bg-ivory text-charcoal">
              {playing ? <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M7 5h4v14H7zM13 5h4v14h-4z" /></svg> : <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>}
            </button>
            {queue.length > 1 && <button aria-label="Next song" onClick={() => next(1)} className="grid h-9 w-9 place-items-center rounded-full hover:bg-white/10"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M16 5h2v14h-2zM4 5v14l11-7z" /></svg></button>}
            <button aria-label="Close player" onClick={close} className="grid h-9 w-9 place-items-center rounded-full opacity-70 hover:bg-white/10"><Icon name="x" size={16} /></button>
          </div>
        </div>
      )}
    </PlayerCtx.Provider>
  );
}
