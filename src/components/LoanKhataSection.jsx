import { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpRight,
  Calendar,
  HandCoins,
  Loader2,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { formatINR } from '../lib/format';

function sanitizePhoneForWhatsApp(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export default function LoanKhataSection({
  parties,
  transactions,
  onCreateParty,
  onUpdateParty,
  onRemoveParty,
  onAddTransaction,
  onRemoveTransaction,
}) {
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('all'); // 'all' | 'borrowed' | 'lent'
  const [selectedPartyId, setSelectedPartyId] = useState(null);

  // Add / Edit party modal
  const [partyModalOpen, setPartyModalOpen] = useState(false);
  const [editingParty, setEditingParty] = useState(null);
  const [partyName, setPartyName] = useState('');
  const [partyPhone, setPartyPhone] = useState('');
  const [partyType, setPartyType] = useState('borrowed');
  const [partyDueDate, setPartyDueDate] = useState('');
  const [partyNotes, setPartyNotes] = useState('');
  const [partyBusy, setPartyBusy] = useState(false);
  const [partyError, setPartyError] = useState('');

  // Loan transaction modal ('in' | 'out' | null)
  const [txDir, setTxDir] = useState(null);
  const [txAmount, setTxAmount] = useState('');
  const [txTitle, setTxTitle] = useState('');
  const [txDate, setTxDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [txNotes, setTxNotes] = useState('');
  const [txIsInterest, setTxIsInterest] = useState(false);
  const [txSync, setTxSync] = useState(true);
  const [txBusy, setTxBusy] = useState(false);
  const [txError, setTxError] = useState('');

  const partySummaries = useMemo(() => {
    const map = new Map();
    for (const p of parties) {
      map.set(p.id, {
        ...p,
        totalIn: 0,
        totalOut: 0,
        interestPaid: 0,
        interestReceived: 0,
        txCount: 0,
        lastDate: p.createdAt || '',
      });
    }

    for (const tx of transactions) {
      const s = map.get(tx.partyId);
      if (!s) continue;
      const amt = Number(tx.amount) || 0;
      s.txCount += 1;
      if (tx.date && (!s.lastDate || tx.date > s.lastDate)) {
        s.lastDate = tx.date;
      }
      if (tx.isInterest) {
        if (tx.direction === 'in') s.interestReceived += amt;
        else s.interestPaid += amt;
      } else if (tx.direction === 'in') {
        s.totalIn += amt;
      } else {
        s.totalOut += amt;
      }
    }

    return [...map.values()].map((s) => {
      // net > 0 means more money received from them than given (You owe them)
      // net < 0 means more money given to them than received (They owe you)
      const net = s.totalIn - s.totalOut;
      return {
        ...s,
        net,
        toGive: net > 0 ? net : 0,
        toGet: net < 0 ? Math.abs(net) : 0,
      };
    });
  }, [parties, transactions]);

  const totals = useMemo(() => {
    let youWillGet = 0;
    let youWillGive = 0;
    for (const s of partySummaries) {
      youWillGet += s.toGet;
      youWillGive += s.toGive;
    }
    return { youWillGet, youWillGive };
  }, [partySummaries]);

  const visibleParties = useMemo(() => {
    const q = search.trim().toLowerCase();
    return partySummaries.filter((p) => {
      if (filterType !== 'all' && p.type !== filterType) return false;
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !(p.phone || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [partySummaries, search, filterType]);

  const selectedParty = useMemo(
    () => partySummaries.find((p) => p.id === selectedPartyId) || null,
    [partySummaries, selectedPartyId]
  );

  // Chronological transactions with running balance for selected party
  const selectedPartyTxs = useMemo(() => {
    if (!selectedPartyId) return [];
    const list = transactions
      .filter((t) => t.partyId === selectedPartyId)
      .sort((a, b) => {
        const ta = new Date(a.createdAt || a.date || 0).getTime();
        const tb = new Date(b.createdAt || b.date || 0).getTime();
        return ta - tb;
      });
    let running = 0;
    const withBal = list.map((t) => {
      const amt = Number(t.amount) || 0;
      if (!t.isInterest) {
        running += t.direction === 'in' ? amt : -amt;
      }
      return { ...t, runningBalance: running };
    });
    return withBal.reverse();
  }, [transactions, selectedPartyId]);

  function openNewPartyModal(defaultType = 'borrowed') {
    setEditingParty(null);
    setPartyName('');
    setPartyPhone('');
    setPartyType(defaultType);
    setPartyDueDate('');
    setPartyNotes('');
    setPartyError('');
    setPartyModalOpen(true);
  }

  function openEditPartyModal(party) {
    setEditingParty(party);
    setPartyName(party.name || '');
    setPartyPhone(party.phone || '');
    setPartyType(party.type || 'borrowed');
    setPartyDueDate(party.dueDate || '');
    setPartyNotes(party.notes || '');
    setPartyError('');
    setPartyModalOpen(true);
  }

  async function handleSaveParty(e) {
    e.preventDefault();
    setPartyError('');
    if (!partyName.trim()) {
      setPartyError('Please enter a name (person, bank, or supplier).');
      return;
    }
    setPartyBusy(true);
    try {
      const payload = {
        name: partyName.trim(),
        phone: partyPhone.trim(),
        type: partyType,
        dueDate: partyDueDate,
        notes: partyNotes.trim(),
      };
      if (editingParty) {
        await onUpdateParty(editingParty.id, payload);
      } else {
        const created = await onCreateParty(payload);
        if (created?.id) setSelectedPartyId(created.id);
      }
      setPartyModalOpen(false);
    } catch (err) {
      setPartyError(err.message || 'Could not save party.');
    } finally {
      setPartyBusy(false);
    }
  }

  async function handleDeleteParty(party) {
    if (
      !window.confirm(
        `Delete "${party.name}" and all ${party.txCount} linked loan entries (including linked Cashbook entries)?`
      )
    ) {
      return;
    }
    await onRemoveParty(party.id);
    if (selectedPartyId === party.id) setSelectedPartyId(null);
  }

  function openTxModal(direction) {
    setTxDir(direction);
    setTxAmount('');
    setTxTitle('');
    setTxDate(new Date().toISOString().slice(0, 10));
    setTxNotes('');
    setTxIsInterest(false);
    setTxSync(true);
    setTxError('');
  }

  async function handleSaveTx(e) {
    e.preventDefault();
    if (!selectedParty) return;
    setTxError('');
    const num = Number(txAmount);
    if (!Number.isFinite(num) || num <= 0) {
      setTxError('Please enter a valid amount greater than 0.');
      return;
    }
    setTxBusy(true);
    try {
      await onAddTransaction({
        partyId: selectedParty.id,
        direction: txDir,
        amount: num,
        date: txDate,
        title: txTitle.trim() || undefined,
        notes: txNotes.trim(),
        isInterest: txIsInterest,
        syncToCashbook: txSync,
      });
      setTxDir(null);
    } catch (err) {
      setTxError(err.message || 'Could not save loan entry.');
    } finally {
      setTxBusy(false);
    }
  }

  async function handleDeleteTx(tx) {
    const msg = tx.syncToCashbook
      ? 'Delete this loan entry and its linked Cashbook entry?'
      : 'Delete this loan entry?';
    if (!window.confirm(msg)) return;
    await onRemoveTransaction(tx.id);
  }

  function openWhatsAppReminder(party) {
    const phone = sanitizePhoneForWhatsApp(party.phone);
    if (!phone) return;
    const msg =
      party.toGet > 0
        ? `Hi ${party.name}, a friendly reminder from Oishii Cloud Box regarding the pending balance of ${formatINR(
            party.toGet
          )}.`
        : party.toGive > 0
        ? `Hi ${party.name}, updating you from Oishii Cloud Box. Our current pending balance payable is ${formatINR(
            party.toGive
          )}.`
        : `Hi ${party.name}, your account with Oishii Cloud Box is settled.`;
    window.open(
      `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`,
      '_blank',
      'noopener,noreferrer'
    );
  }

  // Detail View for a single Party (classic Khatabook passbook)
  if (selectedParty) {
    const hasPhone = sanitizePhoneForWhatsApp(selectedParty.phone).length >= 10;
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setSelectedPartyId(null)}
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-bold text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All Loans
          </button>

          <div className="flex items-center gap-1.5">
            {hasPhone && (
              <button
                type="button"
                onClick={() => openWhatsAppReminder(selectedParty)}
                className="inline-flex items-center gap-1 rounded-full bg-matcha/10 px-3 py-1.5 text-xs font-bold text-matcha"
                aria-label="WhatsApp reminder"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                Remind
              </button>
            )}
            <button
              type="button"
              onClick={() => openEditPartyModal(selectedParty)}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-line bg-surface text-muted hover:text-ink"
              aria-label="Edit party"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => handleDeleteParty(selectedParty)}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-line bg-surface text-muted hover:bg-vermilion/10 hover:text-vermilion"
              aria-label="Delete party"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Party Balance Banner */}
        <section className="overflow-hidden rounded-3xl border border-line bg-surface shadow-card">
          <div className="p-5 text-center">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-paper px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-muted">
              {selectedParty.type === 'borrowed' ? 'Borrowed (You Owe)' : 'Lent (Udhar)'}
            </div>
            <h3 className="mt-2 font-display text-2xl font-bold text-ink">
              {selectedParty.name}
            </h3>
            {selectedParty.phone && (
              <div className="mt-0.5 inline-flex items-center gap-1 text-xs text-muted">
                <Phone className="h-3 w-3" />
                {selectedParty.phone}
              </div>
            )}

            <div className="mt-3">
              {selectedParty.toGive > 0 ? (
                <>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-vermilion">
                    You&apos;ll Give
                  </div>
                  <div className="font-display text-3xl font-bold text-vermilion">
                    {formatINR(selectedParty.toGive)}
                  </div>
                </>
              ) : selectedParty.toGet > 0 ? (
                <>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-matcha">
                    You&apos;ll Get
                  </div>
                  <div className="font-display text-3xl font-bold text-matcha">
                    {formatINR(selectedParty.toGet)}
                  </div>
                </>
              ) : (
                <div className="font-display text-2xl font-bold text-muted">
                  Settled (₹0)
                </div>
              )}
            </div>

            {selectedParty.dueDate && (
              <div className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-muted">
                <Calendar className="h-3 w-3 text-vermilion" />
                Due: {selectedParty.dueDate}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 divide-x divide-line border-t border-line bg-paper/70 text-center">
            <div className="px-3 py-2.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-matcha">
                Total Got (In)
              </div>
              <div className="text-sm font-extrabold text-ink">
                {formatINR(selectedParty.totalIn)}
              </div>
            </div>
            <div className="px-3 py-2.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-vermilion">
                Total Gave (Out)
              </div>
              <div className="text-sm font-extrabold text-ink">
                {formatINR(selectedParty.totalOut)}
              </div>
            </div>
          </div>
        </section>

        {/* Khatabook Action Buttons */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => openTxModal('out')}
            className="flex items-center justify-center gap-1.5 rounded-2xl bg-vermilion py-3.5 text-sm font-bold text-white shadow-sm transition active:scale-[0.98]"
          >
            <ArrowUpRight className="h-4 w-4" />
            You Gave ₹
          </button>
          <button
            type="button"
            onClick={() => openTxModal('in')}
            className="flex items-center justify-center gap-1.5 rounded-2xl bg-matcha py-3.5 text-sm font-bold text-white shadow-sm transition active:scale-[0.98]"
          >
            <ArrowDownLeft className="h-4 w-4" />
            You Got ₹
          </button>
        </div>

        {/* Party Passbook */}
        <section className="rounded-2xl border border-line bg-surface shadow-card">
          <div className="border-b border-line px-4 py-2.5 text-[11px] font-bold uppercase tracking-wider text-muted">
            Entries ({selectedPartyTxs.length})
          </div>

          {selectedPartyTxs.length === 0 ? (
            <div className="p-8 text-center text-xs text-muted">
              No loan entries yet. Tap <strong>You Got ₹</strong> when you take a loan, or{' '}
              <strong>You Gave ₹</strong> when you repay or lend.
            </div>
          ) : (
            <div className="divide-y divide-line">
              {selectedPartyTxs.map((tx) => {
                const isIn = tx.direction === 'in';
                return (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between gap-3 px-4 py-3.5"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold text-ink">
                        {tx.title || (isIn ? 'You Got' : 'You Gave')}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-muted">
                        <span>{tx.date}</span>
                        {tx.isInterest && (
                          <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-semibold text-amberwarm">
                            Interest
                          </span>
                        )}
                        {tx.syncToCashbook && (
                          <span className="rounded bg-paper px-1.5 py-0.5 font-semibold text-ink/70">
                            In Cashbook
                          </span>
                        )}
                      </div>
                      {tx.notes && (
                        <div className="mt-0.5 truncate text-[11px] italic text-muted">
                          {tx.notes}
                        </div>
                      )}
                      {!tx.isInterest && (
                        <div className="mt-1 text-[10px] font-semibold text-muted">
                          Bal:{' '}
                          {tx.runningBalance > 0
                            ? `${formatINR(tx.runningBalance)} to give`
                            : tx.runningBalance < 0
                            ? `${formatINR(Math.abs(tx.runningBalance))} to get`
                            : 'Settled'}
                        </div>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <span
                        className={`text-sm font-extrabold ${
                          isIn ? 'text-matcha' : 'text-vermilion'
                        }`}
                      >
                        {isIn ? '+' : '−'}
                        {formatINR(tx.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteTx(tx)}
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

        {/* Transaction Modal */}
        {txDir && (
          <div
            className="animate-fade-in fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-[2px]"
            onClick={() => setTxDir(null)}
          >
            <form
              onSubmit={handleSaveTx}
              onClick={(e) => e.stopPropagation()}
              className="animate-sheet-up pb-safe flex max-h-[90dvh] w-full max-w-md flex-col overflow-y-auto rounded-t-[28px] bg-paper p-5 shadow-sheet"
            >
              <div className="mx-auto mb-2.5 h-1 w-10 rounded-full bg-line" />
              <div className="flex items-center justify-between">
                <h3
                  className={`font-display text-xl font-bold ${
                    txDir === 'in' ? 'text-matcha' : 'text-vermilion'
                  }`}
                >
                  {txDir === 'in'
                    ? `You Got ₹ from ${selectedParty.name}`
                    : `You Gave ₹ to ${selectedParty.name}`}
                </h3>
                <button
                  type="button"
                  onClick={() => setTxDir(null)}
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
                    value={txAmount}
                    onChange={(e) => setTxAmount(e.target.value)}
                    placeholder="0"
                    className="mt-1 w-full rounded-xl border border-line bg-paper px-4 py-3 text-xl font-bold text-ink focus:border-vermilion focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-muted">
                    Title (optional)
                  </label>
                  <input
                    type="text"
                    value={txTitle}
                    onChange={(e) => setTxTitle(e.target.value)}
                    placeholder={
                      txDir === 'in'
                        ? selectedParty.type === 'borrowed'
                          ? 'Loan taken'
                          : 'Loan repaid by them'
                        : selectedParty.type === 'borrowed'
                        ? 'Loan repayment'
                        : 'Loan given'
                    }
                    className="mt-1 w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-base text-ink focus:border-vermilion focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-muted">Date</label>
                  <input
                    type="date"
                    required
                    value={txDate}
                    onChange={(e) => setTxDate(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-base text-ink focus:border-vermilion focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-muted">
                    Notes (optional)
                  </label>
                  <input
                    type="text"
                    value={txNotes}
                    onChange={(e) => setTxNotes(e.target.value)}
                    placeholder="UPI ref, cash, purpose..."
                    className="mt-1 w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-base text-ink focus:border-vermilion focus:outline-none"
                  />
                </div>

                <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-line bg-paper p-3 text-xs">
                  <input
                    type="checkbox"
                    checked={txSync}
                    onChange={(e) => setTxSync(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-line text-vermilion focus:ring-vermilion"
                  />
                  <span>
                    <strong className="text-ink">Record in Cashbook</strong>
                    <span className="block text-muted">
                      {txDir === 'in'
                        ? 'Adds to Cash In / Earnings first so you can spend from it.'
                        : 'Deducts from Cash Out so your available balance stays accurate.'}
                    </span>
                  </span>
                </label>

                <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-line bg-paper p-3 text-xs">
                  <input
                    type="checkbox"
                    checked={txIsInterest}
                    onChange={(e) => setTxIsInterest(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-line text-vermilion focus:ring-vermilion"
                  />
                  <span>
                    <strong className="text-ink">Mark as Interest (not principal)</strong>
                    <span className="block text-muted">
                      Won&apos;t reduce loan principal. Counts in Business P&amp;L.
                    </span>
                  </span>
                </label>

                {txError && (
                  <div className="rounded-xl border border-vermilion/30 bg-vermilion/10 px-3 py-2 text-xs font-medium text-vermilion">
                    {txError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={txBusy}
                  className={`inline-flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-sm font-bold text-white shadow-sm transition active:scale-[0.99] disabled:opacity-60 ${
                    txDir === 'in' ? 'bg-matcha' : 'bg-vermilion'
                  }`}
                >
                  {txBusy && <Loader2 className="h-4 w-4 animate-spin" />}
                  {txBusy
                    ? 'Saving...'
                    : txDir === 'in'
                    ? 'Save You Got ₹'
                    : 'Save You Gave ₹'}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  // Main Loans (Khata) Parties List
  return (
    <div className="space-y-3">
      {/* Khatabook Summary Bar */}
      <section className="overflow-hidden rounded-3xl border border-line bg-surface shadow-card">
        <div className="grid grid-cols-2 divide-x divide-line">
          <div className="px-4 py-4 text-center">
            <div className="text-[11px] font-bold uppercase tracking-wider text-muted">
              You&apos;ll Get
            </div>
            <div className="mt-1 font-display text-2xl font-bold text-matcha">
              {formatINR(totals.youWillGet)}
            </div>
          </div>
          <div className="px-4 py-4 text-center">
            <div className="text-[11px] font-bold uppercase tracking-wider text-muted">
              You&apos;ll Give
            </div>
            <div className="mt-1 font-display text-2xl font-bold text-vermilion">
              {formatINR(totals.youWillGive)}
            </div>
          </div>
        </div>
      </section>

      {/* Add Party Buttons */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => openNewPartyModal('borrowed')}
          className="flex items-center justify-center gap-1.5 rounded-2xl bg-vermilion py-3 text-xs font-bold text-white shadow-sm transition active:scale-[0.98]"
        >
          <UserPlus className="h-4 w-4" />
          + Loan Taken
        </button>
        <button
          type="button"
          onClick={() => openNewPartyModal('lent')}
          className="flex items-center justify-center gap-1.5 rounded-2xl bg-matcha py-3 text-xs font-bold text-white shadow-sm transition active:scale-[0.98]"
        >
          <Plus className="h-4 w-4" />
          + Loan Given
        </button>
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col gap-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search person, bank, phone..."
            className="w-full rounded-full border border-line bg-surface py-2.5 pl-10 pr-4 text-base text-ink focus:border-vermilion focus:outline-none sm:text-sm"
          />
        </div>

        <div className="flex items-center gap-2">
          {[
            { key: 'all', label: 'All' },
            { key: 'borrowed', label: 'To Pay (Borrowed)' },
            { key: 'lent', label: 'To Get (Lent)' },
          ].map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilterType(f.key)}
              className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                filterType === f.key
                  ? 'bg-ink text-paper shadow-pill'
                  : 'border border-line bg-surface text-muted'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Party List */}
      <section className="rounded-2xl border border-line bg-surface shadow-card">
        {visibleParties.length === 0 ? (
          <div className="p-10 text-center">
            <HandCoins className="mx-auto h-8 w-8 text-muted" />
            <p className="mt-2 font-display text-lg font-semibold text-ink">
              No loan accounts yet
            </p>
            <p className="mt-1 text-xs text-muted">
              Add a lender, bank, or friend to track loans separately from sales profit.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-line">
            {visibleParties.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedPartyId(p.id)}
                className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition active:bg-paper"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-display text-sm font-bold text-white ${
                      p.type === 'borrowed' ? 'bg-vermilion' : 'bg-matcha'
                    }`}
                  >
                    {p.name.trim().slice(0, 1).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-bold text-ink">{p.name}</div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-muted">
                      <span className="rounded bg-paper px-1.5 py-0.5 font-semibold">
                        {p.type === 'borrowed' ? 'Borrowed' : 'Lent'}
                      </span>
                      <span>
                        {p.txCount} {p.txCount === 1 ? 'entry' : 'entries'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  {p.toGive > 0 ? (
                    <>
                      <div className="text-sm font-extrabold text-vermilion">
                        {formatINR(p.toGive)}
                      </div>
                      <div className="text-[10px] font-bold uppercase tracking-wider text-vermilion/80">
                        You&apos;ll give
                      </div>
                    </>
                  ) : p.toGet > 0 ? (
                    <>
                      <div className="text-sm font-extrabold text-matcha">
                        {formatINR(p.toGet)}
                      </div>
                      <div className="text-[10px] font-bold uppercase tracking-wider text-matcha/80">
                        You&apos;ll get
                      </div>
                    </>
                  ) : (
                    <div className="text-xs font-bold text-muted">Settled</div>
                  )}
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Add / Edit Party Modal */}
      {partyModalOpen && (
        <div
          className="animate-fade-in fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-[2px]"
          onClick={() => setPartyModalOpen(false)}
        >
          <form
            onSubmit={handleSaveParty}
            onClick={(e) => e.stopPropagation()}
            className="animate-sheet-up pb-safe flex max-h-[90dvh] w-full max-w-md flex-col overflow-y-auto rounded-t-[28px] bg-paper p-5 shadow-sheet"
          >
            <div className="mx-auto mb-2.5 h-1 w-10 rounded-full bg-line" />
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-bold text-ink">
                {editingParty ? 'Edit Loan Party' : 'Add Loan Party'}
              </h3>
              <button
                type="button"
                onClick={() => setPartyModalOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-paper text-ink"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-2 rounded-2xl bg-paper p-1">
                <button
                  type="button"
                  onClick={() => setPartyType('borrowed')}
                  className={`rounded-xl py-2 text-xs font-bold transition ${
                    partyType === 'borrowed'
                      ? 'bg-vermilion text-white shadow-sm'
                      : 'text-muted'
                  }`}
                >
                  Loan Taken (You Owe)
                </button>
                <button
                  type="button"
                  onClick={() => setPartyType('lent')}
                  className={`rounded-xl py-2 text-xs font-bold transition ${
                    partyType === 'lent'
                      ? 'bg-matcha text-white shadow-sm'
                      : 'text-muted'
                  }`}
                >
                  Loan Given (Udhar)
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-muted">Name</label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={partyName}
                  onChange={(e) => setPartyName(e.target.value)}
                  placeholder="e.g. Ramesh, HDFC Bank, Father"
                  className="mt-1 w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-base text-ink focus:border-vermilion focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-muted">
                  Phone (optional, for WhatsApp reminders)
                </label>
                <input
                  type="tel"
                  value={partyPhone}
                  onChange={(e) => setPartyPhone(e.target.value)}
                  placeholder="10-digit number"
                  className="mt-1 w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-base text-ink focus:border-vermilion focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-muted">
                  Due Date (optional)
                </label>
                <input
                  type="date"
                  value={partyDueDate}
                  onChange={(e) => setPartyDueDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-base text-ink focus:border-vermilion focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-muted">
                  Notes (optional)
                </label>
                <input
                  type="text"
                  value={partyNotes}
                  onChange={(e) => setPartyNotes(e.target.value)}
                  placeholder="Interest rate, terms..."
                  className="mt-1 w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-base text-ink focus:border-vermilion focus:outline-none"
                />
              </div>

              {partyError && (
                <div className="rounded-xl border border-vermilion/30 bg-vermilion/10 px-3 py-2 text-xs font-medium text-vermilion">
                  {partyError}
                </div>
              )}

              <button
                type="submit"
                disabled={partyBusy}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-vermilion py-3.5 text-sm font-bold text-white shadow-sm transition active:scale-[0.99] disabled:opacity-60"
              >
                {partyBusy && <Loader2 className="h-4 w-4 animate-spin" />}
                {partyBusy ? 'Saving...' : editingParty ? 'Update Party' : 'Save Party'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
