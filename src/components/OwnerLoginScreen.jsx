import { useEffect, useRef, useState } from 'react';
import { Loader2, ShieldCheck } from 'lucide-react';
import { GOOGLE_CLIENT_ID, ownerGoogleSignIn } from '../lib/api';
import { unlockOrderAudio } from '../lib/sound';
import { useTheme } from '../context/ThemeContext';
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
    <div className="pt-safe pb-safe relative flex min-h-[100dvh] flex-col items-center justify-between bg-paper px-6 py-8">
      <div className="flex w-full max-w-sm justify-end">
        <ThemeToggle className="h-9 w-9 border border-line bg-surface" />
      </div>

      <div className="animate-fade-up flex w-full max-w-sm flex-col items-center text-center">
        <img
          src="/logo.jpg"
          alt="Oishii Cloud Box"
          className="h-24 w-24 rounded-2xl bg-[#fbf8f3] object-contain shadow-soft"
        />
        <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-ink">
          Oishii<span className="text-vermilion">.</span> Owner
        </h1>
        <p className="mt-1 text-xs font-medium text-muted">
          Authorized kitchen dashboard
        </p>

        <div className="mt-7 w-full rounded-3xl border border-line bg-surface p-6 shadow-card">
          <div className="mb-4 flex items-center justify-center gap-2 text-xs font-semibold text-muted">
            <ShieldCheck className="h-4 w-4 text-matcha" />
            <span>Sign in with an authorized Google account</span>
          </div>

          {GOOGLE_CLIENT_ID ? (
            <div className="flex min-h-[44px] w-full flex-col items-center justify-center">
              {busy ? (
                <div className="flex items-center gap-2 py-2 text-sm font-medium text-muted">
                  <Loader2 className="h-4 w-4 animate-spin text-vermilion" />
                  <span>Verifying account…</span>
                </div>
              ) : (
                <div
                  ref={googleBtnRef}
                  className="flex justify-center overflow-hidden rounded-full"
                  style={{ colorScheme: 'light' }}
                />
              )}
            </div>
          ) : (
            <div className="rounded-2xl border border-amber-300/60 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-200">
              Missing <code className="font-semibold">VITE_GOOGLE_CLIENT_ID</code> in{' '}
              <code>owner-app/.env</code>. Add your Google OAuth Web Client ID and restart.
            </div>
          )}

          {error && (
            <p className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-vermilion dark:bg-red-950/40">
              {error}
            </p>
          )}
        </div>
      </div>

      <div className="pb-2">
        <PoweredBy />
      </div>
    </div>
  );
}
