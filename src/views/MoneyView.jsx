import { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Loader2,
  Search,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { useOwner } from '../context/OwnerContext';
import { formatINR, isSameDay } from '../lib/format';

const PERIODS = [
  { key: 'today', label: 'Today' },
  { key: 'week', label: '7 Days' },
  { key: 'month', label: 'This Month' },
  { key: 'all', label: 'All Time' },
];

const TYPE_FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'in', label: 'Cash In' },
  { key: 'out', label: 'Cash Out' },
];

const INCOME_CHANNELS = [
  'Offline Sale',
  'Walk-in',
  'Party / Bulk',
  'Cash Added',
  'Website',
  'Other',
];

const EXPENSE_CATEGORIES = [
  'Inventory',
  'Packaging',
  'Gas / Fuel',
  'Staff',
  'Rent / Bills',
  'Delivery',
  'Marketing',
  'Other',
];

function isInPeriod(entryDateStr, createdAtIso, period) {
  if (period === 'all') return true;
  const raw = createdAtIso || entryDateStr;
  if (!raw) return false;
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return true;
  const now = new Date();
  if (period === 'today') return isSameDay(raw, now);
  if (period === 'week') {
    const start = new Date(now);
    start.setDate(now.getDate() - 6);
    start.setHours(0, 0, 0, 0);
    return d >= start;
  }
  if (period === 'month') {
    return (
      d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()
    );
  }
  return true;
}

export default function MoneyView() {
  const { earnings, expenses, addEarning, removeEarning, addExpense, removeExpense } =
    useOwner();

  const [period, setPeriod] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [search, setSearch] = useState('');

  // Entry Modal ('in' | 'out' | null)
  const [modalType, setModalType] = useState(null);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  // Combine earnings & expenses into one chronological Khatabook-style passbook
  const allEntries = useMemo(() => {
    const ins = earnings.map((e) => ({
      id: e.id,
      type: 'in',
      title: e.title || 'Income',
      tag: e.channel || 'Income',
      amount: Number(e.amount) || 0,
      date: e.date || (e.createdAt ? e.createdAt.slice(0, 10) : ''),
      createdAt: e.createdAt || e.date,
      notes: e.notes || '',
    }));

    const outs = expenses.map((e) => ({
      id: e.id,
      type: 'out',
      title: e.title || 'Expense',
      tag: e.category || 'Expense',
      amount: Number(e.amount) || 0,
      date: e.date || (e.createdAt ? e.createdAt.slice(0, 10) : ''),
      createdAt: e.createdAt || e.date,
      notes: e.notes || '',
    }));

    return [...ins, ...outs].sort((a, b) => {
      const ta = new Date(a.createdAt || a.date || 0).getTime();
      const tb = new Date(b.createdAt || b.date || 0).getTime();
      return tb - ta;
    });
  }, [earnings, expenses]);

  const periodEntries = useMemo(
    () => allEntries.filter((e) => isInPeriod(e.date, e.createdAt, period)),
    [allEntries, period]
  );

  const summary = useMemo(() => {
    let totalIn = 0;
    let totalOut = 0;
    for (const e of periodEntries) {
      if (e.type === 'in') totalIn += e.amount;
      else totalOut += e.amount;
    }
    return {
      totalIn,
      totalOut,
      balance: totalIn - totalOut,
    };
  }, [periodEntries]);

  const visibleEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return periodEntries.filter((e) => {
      if (typeFilter !== 'all' && e.type !== typeFilter) return false;
      if (
        q &&
        !e.title.toLowerCase().includes(q) &&
        !e.tag.toLowerCase().includes(q) &&
        !(e.notes || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [periodEntries, typeFilter, search]);

  function openModal(type) {
    setModalType(type);
    setTitle('');
    setAmount('');
    setCategory(type === 'in' ? INCOME_CHANNELS[0] : EXPENSE_CATEGORIES[0]);
    setDate(new Date().toISOString().slice(0, 10));
    setNotes('');
    setFormError('');
  }

  async function handleSave(e) {
    e.preventDefault();
    setFormError('');
    const numAmount = Number(amount);
    if (!title.trim()) {
      setFormError('Please enter a short description.');
      return;
    }
    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      setFormError('Please enter a valid amount greater than 0.');
      return;
    }

    setSaving(true);
    try {
      if (modalType === 'in') {
        await addEarning({
          date,
          title: title.trim(),
          channel: category || 'Other',
          ordersCount: 1,
          amount: numAmount,
        });
      } else {
        await addExpense({
          date,
          title: title.trim(),
          category: category || 'Other',
          amount: numAmount,
          notes: notes.trim() || undefined,
        });
      }
      setModalType(null);
    } catch (err) {
      setFormError(err.message || 'Could not save entry.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(entry) {
    if (entry.type === 'in') {
      await removeEarning(entry.id);
    } else {
      await removeExpense(entry.id);
    }
  }

  const categories = modalType === 'in' ? INCOME_CHANNELS : EXPENSE_CATEGORIES;

  return (
    <div className="pb-safe-page px-4 pt-3">
      {/* Period Selector */}
      <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1">
        {PERIODS.map((p) => (
          <button
            key={p.key}
            type="button"
            onClick={() => setPeriod(p.key)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              period === p.key
                ? 'bg-ink text-white shadow-sm'
                : 'border border-line bg-surface text-muted'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Khatabook-style Net Balance Card */}
      <section className="mt-3 overflow-hidden rounded-3xl border border-line bg-surface shadow-card">
        <div className="p-5 text-center">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-muted">
            <Wallet className="h-3.5 w-3.5 text-vermilion" />
            Final Balance ({PERIODS.find((p) => p.key === period)?.label})
          </div>
          <div
            className={`mt-1.5 font-display text-3xl font-bold tracking-tight ${
              summary.balance >= 0 ? 'text-matcha' : 'text-red-700'
            }`}
          >
            {summary.balance >= 0 ? '+' : '−'}
            {formatINR(Math.abs(summary.balance))}
          </div>
        </div>

        <div className="grid grid-cols-2 divide-x divide-line border-t border-line bg-paper/70">
          <div className="px-4 py-3 text-center">
            <div className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-matcha">
              <ArrowDownLeft className="h-3.5 w-3.5" />
              Total In
            </div>
            <div className="mt-0.5 text-base font-extrabold text-ink">
              {formatINR(summary.totalIn)}
            </div>
          </div>
          <div className="px-4 py-3 text-center">
            <div className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-red-700">
              <ArrowUpRight className="h-3.5 w-3.5" />
              Total Out
            </div>
            <div className="mt-0.5 text-base font-extrabold text-ink">
              {formatINR(summary.totalOut)}
            </div>
          </div>
        </div>
      </section>

      {/* Big Khatabook Cash In / Cash Out Buttons */}
      <div className="mt-3 grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => openModal('in')}
          className="flex items-center justify-center gap-2 rounded-2xl bg-matcha py-3.5 text-sm font-bold text-white shadow-sm transition active:scale-[0.98]"
        >
          <ArrowDownLeft className="h-4 w-4" />
          + Cash In
        </button>
        <button
          type="button"
          onClick={() => openModal('out')}
          className="flex items-center justify-center gap-2 rounded-2xl bg-red-600 py-3.5 text-sm font-bold text-white shadow-sm transition active:scale-[0.98]"
        >
          <ArrowUpRight className="h-4 w-4" />
          − Cash Out
        </button>
      </div>

      {/* Search & Entry Type Filter */}
      <div className="mt-4 flex flex-col gap-2.5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search income, expenses, notes..."
            className="w-full rounded-full border border-line bg-surface py-2.5 pl-10 pr-4 text-base text-ink focus:border-vermilion focus:outline-none sm:text-sm"
          />
        </div>

        <div className="flex items-center gap-2">
          {TYPE_FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setTypeFilter(f.key)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                typeFilter === f.key
                  ? 'bg-vermilion text-white shadow-sm'
                  : 'border border-line bg-surface text-muted'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Passbook / Ledger List */}
      <section className="mt-4 rounded-2xl border border-line bg-surface shadow-card">
        {visibleEntries.length === 0 ? (
          <div className="p-10 text-center">
            <Wallet className="mx-auto h-8 w-8 text-muted" />
            <p className="mt-2 font-display text-lg font-semibold text-ink">
              No entries yet
            </p>
            <p className="mt-1 text-xs text-muted">
              Delivered orders and inventory restocks appear here automatically. Use{' '}
              <strong>+ Cash In</strong> or <strong>− Cash Out</strong> to log anything
              else.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-line">
            {visibleEntries.map((entry) => {
              const isIn = entry.type === 'in';
              return (
                <div
                  key={`${entry.type}-${entry.id}`}
                  className="animate-fade-up flex items-center justify-between gap-3 px-4 py-3.5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                        isIn
                          ? 'bg-matcha/10 text-matcha'
                          : 'bg-red-100 text-red-700'
                      }`}
                    >
                      {isIn ? (
                        <ArrowDownLeft className="h-4 w-4" />
                      ) : (
                        <ArrowUpRight className="h-4 w-4" />
                      )}
                    </span>

                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold text-ink">
                        {entry.title}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-muted">
                        <span className="rounded bg-paper px-1.5 py-0.5 font-semibold">
                          {entry.tag}
                        </span>
                        <span>{entry.date}</span>
                      </div>
                      {entry.notes && (
                        <div className="mt-0.5 truncate text-[11px] italic text-muted">
                          {entry.notes}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <span
                      className={`text-sm font-extrabold ${
                        isIn ? 'text-matcha' : 'text-red-700'
                      }`}
                    >
                      {isIn ? '+' : '−'}
                      {formatINR(entry.amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDelete(entry)}
                      className="rounded-full p-1.5 text-muted hover:bg-red-50 hover:text-red-700"
                      aria-label="Delete entry"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Cash In / Cash Out Bottom Sheet */}
      {modalType && (
        <div
          className="animate-fade-in fixed inset-0 z-50 flex items-end justify-center bg-ink/50 backdrop-blur-xs"
          onClick={() => setModalType(null)}
        >
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="animate-sheet-up pb-safe flex max-h-[90dvh] w-full max-w-md flex-col overflow-y-auto rounded-t-3xl bg-surface p-5 shadow-2xl"
          >
            <div className="mx-auto mb-2.5 h-1 w-10 rounded-full bg-line" />
            <div className="flex items-center justify-between">
              <h3
                className={`font-display text-xl font-bold ${
                  modalType === 'in' ? 'text-matcha' : 'text-red-700'
                }`}
              >
                {modalType === 'in' ? 'Add Cash In (Income)' : 'Add Cash Out (Expense)'}
              </h3>
              <button
                type="button"
                onClick={() => setModalType(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-paper text-ink"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-muted">Amount (₹)</label>
                <input
                  type="number"
                  step="any"
                  min="1"
                  required
                  autoFocus
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0"
                  className="mt-1 w-full rounded-xl border border-line bg-paper px-4 py-3 text-xl font-bold text-ink focus:border-vermilion focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-muted">
                  Description / Purpose
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={
                    modalType === 'in'
                      ? 'e.g. Walk-in customer, cash added'
                      : 'e.g. Gas cylinder, electricity bill'
                  }
                  className="mt-1 w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-base text-ink focus:border-vermilion focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-muted">Category</label>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                        category === cat
                          ? 'border-ink bg-ink text-white'
                          : 'border-line bg-paper text-muted'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-muted">Date</label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-base text-ink focus:border-vermilion focus:outline-none"
                />
              </div>

              {modalType === 'out' && (
                <div>
                  <label className="block text-xs font-semibold text-muted">
                    Notes (optional)
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Supplier name, bill ref..."
                    className="mt-1 w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-base text-ink focus:border-vermilion focus:outline-none"
                  />
                </div>
              )}

              {formError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
                  {formError}
                </div>
              )}

              <button
                type="submit"
                disabled={saving}
                className={`inline-flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-sm font-bold text-white shadow-sm transition active:scale-[0.99] disabled:opacity-60 ${
                  modalType === 'in' ? 'bg-matcha' : 'bg-red-600'
                }`}
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {saving
                  ? 'Saving...'
                  : modalType === 'in'
                  ? 'Save Cash In'
                  : 'Save Cash Out'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
