import { useState } from 'react';
import { Delete } from 'lucide-react';
import { OWNER_PIN } from '../lib/api';
import PoweredBy from './PoweredBy';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'];

export default function PinLockScreen({ onUnlock }) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);

  function press(key) {
    if (key === 'del') {
      setError(false);
      setPin((p) => p.slice(0, -1));
      return;
    }
    if (!key || pin.length >= OWNER_PIN.length) return;
    const next = pin + key;
    setPin(next);
    setError(false);
    if (next.length === OWNER_PIN.length) {
      if (next === OWNER_PIN) {
        window.setTimeout(() => onUnlock(), 120);
      } else {
        setError(true);
        if (navigator.vibrate) navigator.vibrate([80, 40, 80]);
        window.setTimeout(() => {
          setPin('');
          setError(false);
        }, 450);
      }
    }
  }

  return (
    <div className="pt-safe pb-safe flex min-h-[100dvh] flex-col items-center justify-between bg-[#fbf8f3] px-6 py-8">
      <div className="flex flex-col items-center pt-6 text-center">
        <img
          src="/logo.jpg"
          alt="Oishii Cloud Box"
          className="h-28 w-28 rounded-2xl bg-[#fbf8f3] object-contain shadow-soft"
        />
        <h1 className="mt-4 font-display text-2xl font-bold text-ink">Oishii Owner</h1>
        <p className="mt-1 text-xs font-medium text-muted">Enter your kitchen PIN</p>

        <div className={`mt-7 flex items-center gap-3 ${error ? 'animate-shake' : ''}`}>
          {Array.from({ length: OWNER_PIN.length }).map((_, i) => (
            <span
              key={i}
              className={`h-3.5 w-3.5 rounded-full border-2 transition ${
                error
                  ? 'border-red-600 bg-red-600 scale-110'
                  : i < pin.length
                  ? 'border-vermilion bg-vermilion scale-110'
                  : 'border-line bg-surface'
              }`}
            />
          ))}
        </div>

        {error && (
          <p className="mt-3 text-xs font-semibold text-red-700">Incorrect PIN</p>
        )}
      </div>

      <div className="flex w-full flex-col items-center gap-4 pb-2">
        <div className="grid w-full max-w-xs grid-cols-3 gap-3">
          {KEYS.map((k, idx) => {
            if (k === '') return <div key={idx} />;
            if (k === 'del') {
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => press('del')}
                  className="flex h-16 items-center justify-center rounded-2xl bg-paper text-ink transition active:scale-95 active:bg-line"
                  aria-label="Backspace"
                >
                  <Delete className="h-6 w-6" />
                </button>
              );
            }
            return (
              <button
                key={k}
                type="button"
                onClick={() => press(k)}
                className="flex h-16 items-center justify-center rounded-2xl border border-line bg-surface font-display text-2xl font-bold text-ink shadow-card transition active:scale-95 active:bg-paper"
              >
                {k}
              </button>
            );
          })}
        </div>
        <PoweredBy />
      </div>
    </div>
  );
}
