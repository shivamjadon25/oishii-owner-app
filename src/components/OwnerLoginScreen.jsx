import { useEffect, useRef, useState } from 'react';
import { BellRing, ReceiptText, ShieldCheck } from 'lucide-react';
import { GOOGLE_CLIENT_ID, ownerGoogleSignIn } from '../lib/api';
import { unlockOrderAudio } from '../lib/sound';
import { useTheme } from '../context/ThemeContext';
import BucketLoader from './BucketLoader';
import PoweredBy from './PoweredBy';
import ThemeToggle from './ThemeToggle';

export default function OwnerLoginScreen({ onSignedIn }) {
  const { isDark } = useTheme();
  const googleBtnRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;
    let cancelled = false;

    const initGoogle = () => {
      if (cancelled || !window.google?.accounts?.id || !googleBtnRef.current) {
        return false;
      }

      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: async (response) => {
          if (!response?.credential) return;
          unlockOrderAudio();
          setError('');
          setBusy(true);
          try {
            const data = await ownerGoogleSignIn(response.credential);
            onSignedIn(data.token, data.owner, Boolean(data.pushConfigured));
          } catch (err) {
            setError(err.message || 'Sign-in failed. Please try again.');
          } finally {
            setBusy(false);
          }
        },
      });

      const btnWidth = Math.min(
        300,
        Math.max(220, (googleBtnRef.current.parentElement?.clientWidth || 300) - 4)
      );
      googleBtnRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: isDark ? 'filled_black' : 'outline',
        size: 'large',
        shape: 'pill',
        text: 'continue_with',
        width: btnWidth,
      });
      return true;
    };

    if (!initGoogle()) {
      const interval = window.setInterval(() => {
        if (initGoogle()) window.clearInterval(interval);
      }, 250);
      return () => {
        cancelled = true;
        window.clearInterval(interval);
      };
    }

    return () => {
      cancelled = true;
    };
  }, [onSignedIn, isDark]);

  return (
    <div className="flex min-h-[100dvh] flex-col bg-paper lg:grid lg:grid-cols-[1.08fr_1fr]">
      {/* Desktop Warm Lacquer Brand Panel */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-vermilion p-12 text-white lg:flex">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-28 -top-28 h-96 w-96 rounded-full bg-white/10"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-ink/15"
        />

        <div className="relative flex items-center gap-3">
          <span className="font-jp rounded border border-white/50 px-2 py-0.5 text-xs font-bold tracking-wider">
            おいしい
          </span>
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-white/80">
            Owner Portal
          </span>
        </div>

        <div className="relative my-auto py-10">
          <BucketLoader size={120} label="Oishii Owner" />
          <h1 className="mt-8 font-display text-5xl font-extrabold leading-[1.04] tracking-tight">
            Kitchen Control,
            <br />
            Simplified.
          </h1>
          <p className="mt-4 max-w-sm text-base leading-relaxed text-white/85">
            Manage live orders, menu, stock, cashbook, and instant background alerts from anywhere.
          </p>
        </div>

        <div className="relative flex flex-wrap items-center gap-4 text-xs font-semibold text-white/90">
          <span className="inline-flex items-center gap-1.5">
            <ReceiptText className="h-3.5 w-3.5" />
            Live Orders
          </span>
          <span className="inline-flex items-center gap-1.5 text-white/80">
            <BellRing className="h-3.5 w-3.5" />
            Background Push
          </span>
          <span className="inline-flex items-center gap-1.5 text-white/80">
            <ShieldCheck className="h-3.5 w-3.5" />
            Authorized Only
          </span>
        </div>
      </aside>

      {/* Mobile Compact Vermilion Brand Banner */}
      <div className="pt-safe relative overflow-hidden rounded-b-[2rem] bg-vermilion px-6 pb-8 pt-6 text-white shadow-soft lg:hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-14 -top-14 h-44 w-44 rounded-full bg-white/10"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-12 -left-10 h-32 w-32 rounded-full bg-ink/15"
        />

        <div className="relative flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="font-jp rounded border border-white/50 px-2 py-0.5 text-[11px] font-bold tracking-wider">
              おいしい
            </span>
            <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/85">
              Owner Portal
            </span>
          </div>
          <ThemeToggle className="h-8 w-8 border border-white/30 bg-white/15 text-white" />
        </div>

        <div className="relative mt-6 flex items-center gap-4">
          <BucketLoader size={76} label="Oishii Owner" />
          <div className="min-w-0">
            <h1 className="font-display text-3xl font-extrabold leading-[1.06] tracking-tight">
              Kitchen Control,
              <br />
              Simplified.
            </h1>
          </div>
        </div>
        <p className="relative mt-3 max-w-xs text-xs leading-relaxed text-white/85">
          Manage live orders, menu, stock, cashbook, and instant background alerts.
        </p>
      </div>

      {/* Sign-In Panel */}
      <main className="relative flex flex-1 flex-col items-center justify-center px-5 py-10 sm:px-8 lg:min-h-[100dvh]">
        <div className="hidden lg:block lg:absolute lg:right-8 lg:top-8">
          <ThemeToggle className="h-9 w-9 border border-line bg-surface" />
        </div>

        <div className="animate-fade-up w-full max-w-sm">
          <div className="text-center lg:text-left">
            <div className="hidden lg:block">
              <span className="font-display text-3xl font-extrabold tracking-tight text-ink">
                Oishii<span className="text-vermilion">.</span> Owner
              </span>
              <p className="mt-1.5 text-sm text-muted">
                Sign in with an authorized Google account.
              </p>
            </div>

            <div className="mb-4 flex items-center justify-center gap-1.5 text-xs font-semibold text-muted lg:hidden">
              <ShieldCheck className="h-4 w-4 text-matcha" />
              <span>Authorized kitchen access only</span>
            </div>

            <div className="mt-2 flex flex-col items-center lg:mt-8 lg:items-start">
              {GOOGLE_CLIENT_ID ? (
                <>
                  <div
                    ref={googleBtnRef}
                    className="inline-flex h-[40px] items-center justify-center overflow-hidden rounded-full"
                    style={{ colorScheme: 'light' }}
                  />
                  {busy && (
                    <div className="mt-4 flex justify-center">
                      <BucketLoader size={44} label="Signing in" />
                    </div>
                  )}
                </>
              ) : (
                <div className="w-full rounded-2xl border border-amber-300/60 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-200">
                  Missing <code className="font-semibold">VITE_GOOGLE_CLIENT_ID</code> in{' '}
                  <code>owner-app/.env</code>. Add your Google OAuth Web Client ID and restart.
                </div>
              )}
            </div>

            {error && (
              <p className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-left text-xs font-semibold text-vermilion dark:bg-red-950/40">
                {error}
              </p>
            )}
          </div>

          <PoweredBy className="mt-10 text-center lg:text-left" />
        </div>
      </main>
    </div>
  );
}
