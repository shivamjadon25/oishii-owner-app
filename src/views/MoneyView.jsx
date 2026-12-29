import { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  HandCoins,
  Loader2,
  Search,
  Trash2,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react';
import LoanKhataSection from '../components/LoanKhataSection';
import MoneyReportSection from '../components/MoneyReportSection';
import { useOwner } from '../context/OwnerContext';
import { formatINR, isSameDay } from '../lib/format';

const SUB_TABS = [
  { key: 'cashbook', label: 'Cashbook', icon: BookOpen },
  { key: 'loans', label: 'Loans', icon: HandCoins },
  { key: 'report', label: 'Report', icon: BarChart3 },
];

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
  { key: 'loan', label: 'Loans' },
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
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
  }
  return true;
}

export default function MoneyView() {
  const {
    earnings,
    expenses,
    loanParties,
    loanTransactions,
    addEarning,
    removeEarning,
    addExpense,
    removeExpense,
    createLoanParty,
    updateLoanParty,
    removeLoanParty,
    addLoanTransaction,
    removeLoanTransaction,
  } = useOwner();

  const [subTab, setSubTab] = useState('cashbook');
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

  // Combine earnings & expenses chronologically with running balance
  const allEntriesWithBalance = useMemo(() => {
    const ins = earnings.map((e) => ({
      id: e.id,
      type: 'in',
      title: e.title || 'Income',
      tag: e.channel || 'Income',
      sourceType: e.sourceType || 'manual',
      loanTxId: e.loanTxId || '',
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
      sourceType: e.sourceType || 'manual',
      loanTxId: e.loanTxId || '',
      amount: Number(e.amount) || 0,
      date: e.date || (e.createdAt ? e.createdAt.slice(0, 10) : ''),
      createdAt: e.createdAt || e.date,
      notes: e.notes || '',
    }));

    const asc = [...ins, ...outs].sort((a, b) => {
      const ta = new Date(a.createdAt || a.date || 0).getTime();
      const tb = new Date(b.createdAt || b.date || 0).getTime();
      return ta - tb;
    });

    let running = 0;
    const withBal = asc.map((e) => {
      running += e.type === 'in' ? e.amount : -e.amount;
      return { ...e, runningBalance: running };
    });

    return withBal.reverse();
  }, [earnings, expenses]);

  const periodEntries = useMemo(
    () => allEntriesWithBalance.filter((e) => isInPeriod(e.date, e.createdAt, period)),
    [allEntriesWithBalance, period]
  );

  // Separate Cash in Hand (includes loans) vs Business Profit (excludes loan principal)
  const summary = useMemo(() => {
    let totalIn = 0;
    let totalOut = 0;
    let salesIn = 0;
    let operatingOut = 0;

    for (const e of periodEntries) {
      const isLoanPrincipal = e.sourceType === 'loan';
      if (e.type === 'in') {
        totalIn += e.amount;
        if (!isLoanPrincipal) salesIn += e.amount;
      } else {
        totalOut += e.amount;
        if (!isLoanPrincipal) operatingOut += e.amount;
      }
    }

    // All-time loan balances
    const balanceByParty = new Map();
    for (const tx of loanTransactions) {
      if (tx.isInterest) continue;
      const amt = Number(tx.amount) || 0;
      const cur = balanceByParty.get(tx.partyId) || 0;
      balanceByParty.set(tx.partyId, cur + (tx.direction === 'in' ? amt : -amt));
    }
    let loanToPay = 0;
    let loanToGet = 0;
    for (const net of balanceByParty.values()) {
      if (net > 0) loanToPay += net;
      else if (net < 0) loanToGet += Math.abs(net);
    }

    return {
      totalIn,
      totalOut,
      cashBalance: totalIn - totalOut,
      businessProfit: salesIn - operatingOut,
      loanToPay,
      loanToGet,
    };
  }, [periodEntries, loanTransactions]);

  const visibleEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return periodEntries.filter((e) => {
      if (typeFilter === 'in' && e.type !== 'in') return false;
      if (typeFilter === 'out' && e.type !== 'out') return false;
      if (
        typeFilter === 'loan' &&
        e.sourceType !== 'loan' &&
        e.sourceType !== 'loan_interest'
      ) {
        return false;
      }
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
          sourceType: 'manual',
          notes: notes.trim() || undefined,
        });
      } else {
        await addExpense({
          date,
          title: title.trim(),
          category: category || 'Other',
          amount: numAmount,
          sourceType: 'manual',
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
    const label = entry.loanTxId
      ? `Delete "${entry.title}"? This will unlink it from the loan entry.`
      : `Delete "${entry.title}" (${formatINR(entry.amount)})?`;
    if (!window.confirm(label)) return;
    if (entry.type === 'in') {
      await removeEarning(entry.id);
    } else {
      await removeExpense(entry.id);
    }
  }

  const categories = modalType === 'in' ? INCOME_CHANNELS : EXPENSE_CATEGORIES;
  const periodLabel = PERIODS.find((p) => p.key === period)?.label || 'All Time';

  return (
    <div className="pb-safe-page px-4 pt-3">
      {/* Sub-navigation: Cashbook | Loans (Khata) | Report */}
      <div className="grid grid-cols-3 gap-1 rounded-2xl border border-line bg-surface p-1 shadow-sm">
        {SUB_TABS.map((t) => {
          const Icon = t.icon;
          const active = subTab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setSubTab(t.key)}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition ${
                active ? 'bg-ink text-paper shadow-pill' : 'text-muted hover:text-ink'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
              {t.key === 'loans' && summary.loanToPay > 0 && !active && (
                <span className="h-1.5 w-1.5 rounded-full bg-red-600" />
              )}
            </button>
          );
        })}
      </div>

      {/* Period selector (shared by Cashbook & Report) */}
      {subTab !== 'loans' && (
        <div className="no-scrollbar mt-3 flex items-center gap-1.5 overflow-x-auto pb-1">
          {PERIODS.map((p) => (
            <button
              key={p.key}
              type="button"
              onClick={() => setPeriod(p.key)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                period === p.key
                  ? 'bg-vermilion text-white shadow-sm'
                  : 'border border-line bg-surface text-muted'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      )}

      {/* ---------------- LOANS (KHATA) TAB ---------------- */}
      {subTab === 'loans' ? (
        <div className="mt-3">
          <LoanKhataSection
            parties={loanParties}
            transactions={loanTransactions}
            onCreateParty={createLoanParty}
            onUpdateParty={updateLoanParty}
            onRemoveParty={removeLoanParty}
            onAddTransaction={addLoanTransaction}
            onRemoveTransaction={removeLoanTransaction}
          />
        </div>
      ) : subTab === 'report' ? (
        /* ---------------- REPORT TAB ---------------- */
        <div className="mt-3">
          <MoneyReportSection
            periodLabel={periodLabel}
            periodEntries={periodEntries}
            loanParties={loanParties}
            loanTransactions={loanTransactions}
          />
        </div>
      ) : (
        /* ---------------- CASHBOOK TAB ---------------- */
        <>
          {/* Net Cash in Hand + Business P&L Summary Card */}
          <section className="mt-3 overflow-hidden rounded-3xl border border-line bg-surface shadow-card">
            <div className="p-4 text-center">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-muted">
                <Wallet className="h-3.5 w-3.5 text-vermilion" />
                Cash in Hand ({periodLabel})
              </div>
              <div
                className={`tabular-nums mt-1 font-display text-3xl font-extrabold tracking-tight ${
                  summary.cashBalance >= 0 ? 'text-matcha' : 'text-vermilion'
                }`}
              >
                {summary.cashBalance >= 0 ? '+' : '−'}
                {formatINR(Math.abs(summary.cashBalance))}
              </div>
              <div className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-paper-deep px-2.5 py-0.5 text-[11px] font-semibold text-muted">
                <TrendingUp className="h-3 w-3 text-matcha" />
                Real Profit:{' '}
                <span
                  className={`tabular-nums ${
                    summary.businessProfit >= 0 ? 'text-matcha' : 'text-vermilion'
                  }`}
                >
                  {summary.businessProfit >= 0 ? '+' : '−'}
                  {formatINR(Math.abs(summary.businessProfit))}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 divide-x divide-line border-t border-line bg-paper/70">
              <div className="px-4 py-2.5 text-center">
                <div className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-matcha">
                  <ArrowDownLeft className="h-3.5 w-3.5" />
                  Total In
                </div>
                <div className="tabular-nums mt-0.5 text-sm font-extrabold text-ink">
                  {formatINR(summary.totalIn)}
                </div>
              </div>
              <div className="px-4 py-2.5 text-center">
                <div className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-vermilion">
                  <ArrowUpRight className="h-3.5 w-3.5" />
                  Total Out
                </div>
                <div className="tabular-nums mt-0.5 text-sm font-extrabold text-ink">
                  {formatINR(summary.totalOut)}
                </div>
              </div>
            </div>

            {(summary.loanToPay > 0 || summary.loanToGet > 0) && (
              <button
                type="button"
                onClick={() => setSubTab('loans')}
                className="flex w-full items-center justify-between border-t border-line bg-surface px-4 py-2.5 text-xs transition active:bg-paper"
              >
                <span className="inline-flex items-center gap-1.5 font-bold text-ink">
                  <HandCoins className="h-3.5 w-3.5 text-vermilion" />
                  Loans
                </span>
                <span className="tabular-nums flex items-center gap-2.5 font-bold">
                  {summary.loanToPay > 0 && (
                    <span className="text-vermilion">
                      Pay {formatINR(summary.loanToPay)}
                    </span>
                  )}
                  {summary.loanToGet > 0 && (
                    <span className="text-matcha">
                      Get {formatINR(summary.loanToGet)}
                    </span>
                  )}
                </span>
              </button>
            )}
          </section>

          {/* Big Action Buttons: Cash In | Cash Out | Loan */}
          <div className="mt-3 grid grid-cols-[1fr_1fr_auto] gap-2">
            <button
              type="button"
              onClick={() => openModal('in')}
              className="flex items-center justify-center gap-1.5 rounded-2xl bg-matcha py-3.5 text-sm font-bold text-white shadow-soft transition active:scale-[0.98]"
            >
              <ArrowDownLeft className="h-4 w-4" />
              Cash In
            </button>
            <button
              type="button"
              onClick={() => openModal('out')}
              className="flex items-center justify-center gap-1.5 rounded-2xl bg-vermilion py-3.5 text-sm font-bold text-white shadow-soft transition active:scale-[0.98]"
            >
              <ArrowUpRight className="h-4 w-4" />
              Cash Out
            </button>
            <button
              type="button"
              onClick={() => setSubTab('loans')}
              className="flex items-center justify-center gap-1.5 rounded-2xl bg-ink px-4 py-3.5 text-sm font-bold text-paper shadow-soft transition active:scale-[0.98]"
            >
              <HandCoins className="h-4 w-4" />
              Loan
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
                placeholder="Search income, expenses, loans, notes..."
                className="w-full rounded-full border border-line bg-surface py-2.5 pl-10 pr-4 text-base text-ink focus:border-vermilion focus:outline-none sm:text-sm"
              />
            </div>

            <div className="no-scrollbar flex items-center gap-2 overflow-x-auto">
              {TYPE_FILTERS.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setTypeFilter(f.key)}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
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
                  Delivered orders, inventory restocks, and synced loans appear here
                  automatically.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-line">
                {visibleEntries.map((entry) => {
                  const isIn = entry.type === 'in';
                  const isLoan =
                    entry.sourceType === 'loan' || entry.sourceType === 'loan_interest';
                  return (
                    <div
                      key={`${entry.type}-${entry.id}`}
                      className="animate-fade-up flex items-center justify-between gap-3 px-4 py-3.5"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                            isLoan
                              ? 'bg-amber-500/15 text-amberwarm'
                              : isIn
                              ? 'bg-matcha/15 text-matcha'
                              : 'bg-vermilion/15 text-vermilion'
                          }`}
                        >
                          {isLoan ? (
                            <HandCoins className="h-4 w-4" />
                          ) : isIn ? (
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
                            <span
                              className={`rounded px-1.5 py-0.5 font-semibold ${
                                isLoan
                                  ? 'bg-amber-500/15 text-amberwarm'
                                  : 'bg-paper-deep text-muted'
                              }`}
                            >
                              {entry.tag}
                            </span>
                            <span>{entry.date}</span>
                          </div>
                          {entry.notes && (
                            <div className="mt-0.5 truncate text-[11px] italic text-muted">
                              {entry.notes}
                            </div>
                          )}
                          <div className="mt-0.5 text-[10px] font-semibold text-muted">
                            Bal: {entry.runningBalance >= 0 ? '' : '−'}
                            {formatINR(Math.abs(entry.runningBalance))}
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <span
                          className={`tabular-nums text-sm font-extrabold ${
                            isIn ? 'text-matcha' : 'text-vermilion'
                          }`}
                        >
                          {isIn ? '+' : '−'}
                          {formatINR(entry.amount)}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDelete(entry)}
                          className="rounded-full p-1.5 text-muted hover:bg-vermilion/10 hover:text-vermilion"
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
        </>
      )}

      {/* Cash In / Cash Out Bottom Sheet */}
      {modalType && (
        <div
          className="animate-fade-in fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-[2px]"
          onClick={() => setModalType(null)}
        >
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="animate-sheet-up pb-safe flex max-h-[90dvh] w-full max-w-md flex-col overflow-y-auto rounded-t-[28px] bg-paper p-5 shadow-sheet"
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
                          ? 'border-ink bg-ink text-paper'
                          : 'border-line bg-surface text-muted'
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

              {formError && (
                <div className="rounded-xl border border-vermilion/30 bg-vermilion/10 px-3 py-2 text-xs font-medium text-vermilion">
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
