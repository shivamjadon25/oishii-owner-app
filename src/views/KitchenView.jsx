import { useEffect, useMemo, useState } from 'react';
import {
  BellRing,
  Clock,
  Loader2,
  LogOut,
  Moon,
  Plus,
  Power,
  Sun,
  Trash2,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { useOwner } from '../context/OwnerContext';
import { useTheme } from '../context/ThemeContext';
import { formatINR, isSameDay } from '../lib/format';
import PoweredBy from '../components/PoweredBy';

export default function KitchenView() {
  const {
    owner,
    settings,
    earnings,
    expenses,
    updateSettings,
    addExpense,
    removeExpense,
    removeEarning,
    signOut,
    notifPermission,
    pushSubscribed,
    pushError,
    requestNotifPermission,
    syncPushSubscription,
    sendTestNotification,
  } = useOwner();
  const { isDark, setTheme } = useTheme();
  const [testingPush, setTestingPush] = useState(false);
  const [pushFeedback, setPushFeedback] = useState('');

  const [openTime, setOpenTime] = useState('17:00');
  const [closeTime, setCloseTime] = useState('02:00');
  const [autoSchedule, setAutoSchedule] = useState(false);
  const [savingHours, setSavingHours] = useState(false);

  const [ledgerTab, setLedgerTab] = useState('earnings');
  const [expTitle, setExpTitle] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [showExpForm, setShowExpForm] = useState(false);

  useEffect(() => {
    if (settings?.operatingHours) {
      setOpenTime(settings.operatingHours.openTime || '17:00');
      setCloseTime(settings.operatingHours.closeTime || '02:00');
      setAutoSchedule(Boolean(settings.operatingHours.autoSchedule));
    }
  }, [settings]);

  const isOpen = settings ? Boolean(settings.manualKitchenOpen) : true;

  const todaySales = useMemo(
    () =>
      earnings
        .filter((e) => isSameDay(e.createdAt || e.date))
        .reduce((s, e) => s + (Number(e.amount) || 0), 0),
    [earnings]
  );

  const todayExpenses = useMemo(
    () =>
      expenses
        .filter((e) => isSameDay(e.createdAt || e.date))
        .reduce((s, e) => s + (Number(e.amount) || 0), 0),
    [expenses]
  );

  const todayProfit = todaySales - todayExpenses;

  async function toggleOpen() {
    await updateSettings({ manualKitchenOpen: !isOpen });
  }

  async function saveHours(e) {
    e.preventDefault();
    setSavingHours(true);
    try {
      await updateSettings({
        operatingHours: { openTime, closeTime, autoSchedule },
      });
    } finally {
      setSavingHours(false);
    }
  }

  async function handleAddExpense(e) {
    e.preventDefault();
    const amount = Number(expAmount);
    if (!expTitle.trim() || !Number.isFinite(amount) || amount <= 0) return;
    await addExpense({
      date: new Date().toISOString().slice(0, 10),
      title: expTitle.trim(),
      category: 'Kitchen',
      amount,
    });
    setExpTitle('');
    setExpAmount('');
    setShowExpForm(false);
  }

  return (
    <div className="pb-safe-page space-y-4 px-4 pt-3">
      {/* Big Kitchen Open/Close Card */}
      <section
        className={`rounded-3xl border p-5 shadow-soft ${
          isOpen
            ? 'border-matcha/40 bg-matcha text-white'
            : 'border-vermilion/40 bg-vermilion text-white'
        }`}
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider opacity-85">
              Website Status
            </div>
            <div className="mt-0.5 font-display text-2xl font-bold">
              {isOpen ? 'Kitchen is Open' : 'Kitchen is Closed'}
            </div>
            <p className="mt-1 text-xs opacity-90">
              {isOpen
                ? 'Customers can place orders on the website right now.'
                : 'Ordering is paused on the website.'}
            </p>
          </div>
          <button
            type="button"
            onClick={toggleOpen}
            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm transition active:scale-95"
            aria-label="Toggle kitchen status"
          >
            <Power className="h-7 w-7 text-white" />
          </button>
        </div>
      </section>

      {/* Today's Cashflow + Profit */}
      <section className="grid grid-cols-3 gap-2">
        <div className="rounded-2xl border border-line bg-surface p-3 shadow-card">
          <div className="flex items-center gap-1 text-[10px] font-bold uppercase text-matcha">
            <TrendingUp className="h-3 w-3" />
            Earnings
          </div>
          <div className="mt-1 truncate font-display text-base font-bold text-ink sm:text-lg">
            {formatINR(todaySales)}
          </div>
        </div>
        <div className="rounded-2xl border border-line bg-surface p-3 shadow-card">
          <div className="flex items-center gap-1 text-[10px] font-bold uppercase text-vermilion">
            <TrendingDown className="h-3 w-3" />
            Expenses
          </div>
          <div className="mt-1 truncate font-display text-base font-bold text-ink sm:text-lg">
            {formatINR(todayExpenses)}
          </div>
        </div>
        <div className="rounded-2xl border border-line bg-surface p-3 shadow-card">
          <div className="text-[10px] font-bold uppercase text-muted">Profit</div>
          <div
            className={`mt-1 truncate font-display text-base font-bold sm:text-lg ${
              todayProfit >= 0 ? 'text-matcha' : 'text-vermilion'
            }`}
          >
            {formatINR(todayProfit)}
          </div>
        </div>
      </section>

      {/* Earnings & Expenses Ledger */}
      <section className="rounded-2xl border border-line bg-surface p-4 shadow-card">
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex rounded-full bg-paper p-1">
            <button
              type="button"
              onClick={() => setLedgerTab('earnings')}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                ledgerTab === 'earnings'
                  ? 'bg-ink text-paper shadow-pill'
                  : 'text-muted'
              }`}
            >
              Earnings ({earnings.length})
            </button>
            <button
              type="button"
              onClick={() => setLedgerTab('expenses')}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                ledgerTab === 'expenses'
                  ? 'bg-ink text-paper shadow-pill'
                  : 'text-muted'
              }`}
            >
              Expenses ({expenses.length})
            </button>
          </div>

          {ledgerTab === 'expenses' && (
            <button
              type="button"
              onClick={() => setShowExpForm((v) => !v)}
              className="inline-flex items-center gap-1 rounded-full bg-paper px-3 py-1.5 text-xs font-bold text-vermilion"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          )}
        </div>

        {ledgerTab === 'expenses' && showExpForm && (
          <form onSubmit={handleAddExpense} className="mt-3 flex gap-2">
            <input
              type="text"
              required
              value={expTitle}
              onChange={(e) => setExpTitle(e.target.value)}
              placeholder="Expense item"
              className="min-w-0 flex-1 rounded-xl border border-line bg-paper px-3 py-2 text-base text-ink focus:border-vermilion focus:outline-none"
            />
            <input
              type="number"
              required
              min="1"
              value={expAmount}
              onChange={(e) => setExpAmount(e.target.value)}
              placeholder="₹"
              className="w-20 rounded-xl border border-line bg-paper px-2.5 py-2 text-base text-ink focus:border-vermilion focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-xl bg-vermilion px-3 text-xs font-bold text-white"
            >
              Save
            </button>
          </form>
        )}

        <div className="mt-3 divide-y divide-line">
          {ledgerTab === 'earnings' ? (
            earnings.length === 0 ? (
              <p className="py-5 text-center text-xs text-muted">
                Completed orders automatically appear here as Earnings.
              </p>
            ) : (
              earnings.slice(0, 15).map((earn) => (
                <div
                  key={earn.id}
                  className="flex items-center justify-between gap-2 py-2.5 text-sm"
                >
                  <div className="min-w-0">
                    <div className="truncate font-semibold text-ink">{earn.title}</div>
                    <div className="text-[11px] text-muted">
                      {earn.date} · {earn.channel || 'Order'}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="font-bold text-matcha">
                      +{formatINR(earn.amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeEarning(earn.id)}
                      className="p-1 text-muted hover:text-vermilion"
                      aria-label="Delete earning"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )
          ) : expenses.length === 0 ? (
            <p className="py-5 text-center text-xs text-muted">
              Inventory purchases automatically appear here as Expenses.
            </p>
          ) : (
            expenses.slice(0, 15).map((exp) => (
              <div
                key={exp.id}
                className="flex items-center justify-between gap-2 py-2.5 text-sm"
              >
                <div className="min-w-0">
                  <div className="truncate font-semibold text-ink">{exp.title}</div>
                  <div className="text-[11px] text-muted">
                    {exp.date} · {exp.category || 'Kitchen'}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="font-bold text-vermilion">
                    -{formatINR(exp.amount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeExpense(exp.id)}
                    className="p-1 text-muted hover:text-vermilion"
                    aria-label="Delete expense"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Operating Hours */}
      <form
        onSubmit={saveHours}
        className="rounded-2xl border border-line bg-surface p-4 shadow-card"
      >
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-vermilion" />
          <h2 className="font-display text-base font-bold text-ink">Operating Hours</h2>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-muted">Open Time</label>
            <input
              type="time"
              value={openTime}
              onChange={(e) => setOpenTime(e.target.value)}
              className="mt-1 w-full rounded-xl border border-line bg-paper px-3 py-2 text-base text-ink focus:border-vermilion focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-muted">Close Time</label>
            <input
              type="time"
              value={closeTime}
              onChange={(e) => setCloseTime(e.target.value)}
              className="mt-1 w-full rounded-xl border border-line bg-paper px-3 py-2 text-base text-ink focus:border-vermilion focus:outline-none"
            />
          </div>
        </div>

        <label className="mt-3 flex items-center justify-between text-xs font-medium text-ink">
          <span>Auto open/close on schedule</span>
          <input
            type="checkbox"
            checked={autoSchedule}
            onChange={(e) => setAutoSchedule(e.target.checked)}
            className="h-4 w-4 accent-vermilion"
          />
        </label>

        <button
          type="submit"
          disabled={savingHours}
          className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-ink py-2.5 text-xs font-bold text-paper transition active:scale-[0.98] disabled:opacity-60"
        >
          {savingHours && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          {savingHours ? 'Saving...' : 'Save Hours'}
        </button>
      </form>

      {/* Appearance Light / Dark switcher with gliding thumb */}
      <section className="flex items-center justify-between gap-3 rounded-3xl border border-line bg-surface p-4 shadow-card">
        <div>
          <div className="font-display text-sm font-bold text-ink">Appearance</div>
          <p className="text-[11px] text-muted">Warm light or espresso dark mode</p>
        </div>
        <div className="relative inline-grid grid-cols-2 rounded-full bg-paper-deep p-1">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-1 left-0 top-1 w-[calc(50%-4px)] rounded-full bg-surface shadow-pill transition-transform duration-300 ease-spring"
            style={{
              transform: isDark ? 'translateX(calc(100% + 4px))' : 'translateX(4px)',
            }}
          />
          <button
            type="button"
            onClick={() => setTheme('light')}
            className={`relative z-10 inline-flex items-center justify-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold transition-colors ${
              !isDark ? 'text-ink' : 'text-muted'
            }`}
          >
            <Sun
              className={`h-3.5 w-3.5 transition-transform duration-500 ease-bounce ${
                !isDark ? 'rotate-0 text-amber-500' : 'rotate-90'
              }`}
            />
            Light
          </button>
          <button
            type="button"
            onClick={() => setTheme('dark')}
            className={`relative z-10 inline-flex items-center justify-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold transition-colors ${
              isDark ? 'text-ink' : 'text-muted'
            }`}
          >
            <Moon
              className={`h-3.5 w-3.5 transition-transform duration-500 ease-bounce ${
                isDark ? 'rotate-0 text-amber-400' : '-rotate-45'
              }`}
            />
            Dark
          </button>
        </div>
      </section>

      {/* Background Push Alerts Card */}
      <section className="rounded-3xl border border-line bg-surface p-4 shadow-card">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 font-display text-sm font-bold text-ink">
              <BellRing className="h-4 w-4 text-vermilion" />
              Order Alerts &amp; Push
            </div>
            <p className="mt-0.5 text-[11px] text-muted">
              {pushSubscribed
                ? 'Background push is active on this device.'
                : notifPermission === 'granted'
                ? 'Browser permission granted. Activate push to receive background alerts.'
                : 'Enable notifications to hear orders when the app is open or closed.'}
            </p>
          </div>
          <span
            className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold ${
              pushSubscribed
                ? 'bg-matcha/15 text-matcha'
                : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
            }`}
          >
            {pushSubscribed ? 'Active' : 'Off'}
          </span>
        </div>

        {(pushError || pushFeedback) && (
          <p className="mt-2.5 rounded-xl bg-paper-deep px-3 py-2 text-[11px] font-medium text-ink">
            {pushFeedback || pushError}
          </p>
        )}

        <div className="mt-3 flex flex-wrap gap-2">
          {!pushSubscribed && (
            <button
              type="button"
              onClick={async () => {
                setPushFeedback('');
                if (notifPermission !== 'granted') {
                  await requestNotifPermission();
                } else {
                  await syncPushSubscription();
                }
              }}
              className="rounded-full bg-vermilion px-4 py-2 text-xs font-bold text-white transition active:scale-95"
            >
              Enable Background Push
            </button>
          )}
          <button
            type="button"
            disabled={testingPush}
            onClick={async () => {
              setTestingPush(true);
              setPushFeedback('');
              try {
                const res = await sendTestNotification();
                setPushFeedback(
                  res.sent > 0
                    ? `Test alert sent to ${res.sent} device(s).`
                    : 'No subscribed device found yet.'
                );
              } catch (err) {
                setPushFeedback(err.message || 'Could not send test alert.');
              } finally {
                setTestingPush(false);
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-paper-deep px-4 py-2 text-xs font-bold text-ink transition active:scale-95 disabled:opacity-60"
          >
            {testingPush && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Send Test Alert
          </button>
        </div>
      </section>

      <button
        type="button"
        onClick={signOut}
        className="flex w-full items-center justify-center gap-2 rounded-2xl border border-line bg-surface py-3 text-xs font-bold text-muted"
      >
        <LogOut className="h-3.5 w-3.5" />
        Sign out{owner?.email ? ` (${owner.email})` : ''}
      </button>

      <PoweredBy className="pt-2 pb-1" />
    </div>
  );
}
