import { useState } from 'react';
import { Delete } from 'lucide-react';
import { OWNER_PIN } from '../lib/api';
import PoweredBy from './PoweredBy';
import ThemeToggle from './ThemeToggle';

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
    <div className="pt-safe pb-safe relative flex min-h-[100dvh] flex-col items-center justify-between bg-paper px-6 py-8">
      <div className="flex w-full max-w-xs justify-end">
        <ThemeToggle className="h-9 w-9 border border-line bg-surface" />
      </div>

      <div className="animate-fade-up flex flex-col items-center text-center">
        <img
          src="/logo.jpg"
          alt="Oishii Cloud Box"
          className="h-24 w-24 rounded-2xl bg-[#fbf8f3] object-contain shadow-soft"
        />
        <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-ink">
          Oishii<span className="text-vermilion">.</span> Owner
        </h1>
        <p className="mt-1 text-xs font-medium text-muted">Enter your kitchen PIN</p>

        <div className={`mt-7 flex items-center gap-3.5 ${error ? 'animate-shake' : ''}`}>
          {Array.from({ length: OWNER_PIN.length }).map((_, i) => (
            <span
              key={i}
              className={`h-3.5 w-3.5 rounded-full border-2 transition-all duration-200 ${
                error
                  ? 'scale-110 border-red-600 bg-red-600'
                  : i < pin.length
                  ? 'scale-110 border-vermilion bg-vermilion'
                  : 'border-line bg-surface'
              }`}
            />
          ))}
        </div>

        {error && (
          <p className="mt-3 text-xs font-semibold text-vermilion">Incorrect PIN</p>
        )}
      </div>

      <div className="animate-fade-up flex w-full flex-col items-center gap-4 pb-2" style={{ animationDelay: '60ms' }}>
        <div className="grid w-full max-w-xs grid-cols-3 gap-3">
          {KEYS.map((k, idx) => {
            if (k === '') return <div key={idx} />;
            if (k === 'del') {
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => press('del')}
                  className="flex h-16 items-center justify-center rounded-2xl bg-paper-deep text-ink transition active:scale-90 active:bg-line"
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
                className="tabular-nums flex h-16 items-center justify-center rounded-2xl border border-line bg-surface font-display text-2xl font-bold text-ink shadow-card transition active:scale-90 active:bg-paper-deep"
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
