import { useMemo } from 'react';
import { Download, HandCoins, TrendingUp, Wallet } from 'lucide-react';
import { formatINR } from '../lib/format';

function csvCell(val) {
  const s = String(val ?? '');
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export default function MoneyReportSection({
  periodLabel,
  periodEntries,
  loanParties,
  loanTransactions,
}) {
  const stats = useMemo(() => {
    let cashIn = 0;
    let cashOut = 0;
    let salesIn = 0;
    let operatingOut = 0;
    const byChannel = new Map();
    const byCategory = new Map();

    for (const e of periodEntries) {
      const isLoanPrincipal = e.sourceType === 'loan';
      if (e.type === 'in') {
        cashIn += e.amount;
        if (!isLoanPrincipal) {
          salesIn += e.amount;
          byChannel.set(e.tag, (byChannel.get(e.tag) || 0) + e.amount);
        }
      } else {
        cashOut += e.amount;
        if (!isLoanPrincipal) {
          operatingOut += e.amount;
          byCategory.set(e.tag, (byCategory.get(e.tag) || 0) + e.amount);
        }
      }
    }

    const partyTypeMap = new Map(loanParties.map((p) => [p.id, p.type]));
    let totalBorrowed = 0;
    let totalRepaid = 0;
    let totalLent = 0;
    let totalCollected = 0;

    for (const tx of loanTransactions) {
      if (tx.isInterest) continue;
      const amt = Number(tx.amount) || 0;
      const pType = partyTypeMap.get(tx.partyId) || 'borrowed';
      if (pType === 'borrowed') {
        if (tx.direction === 'in') totalBorrowed += amt;
        else totalRepaid += amt;
      } else {
        if (tx.direction === 'out') totalLent += amt;
        else totalCollected += amt;
      }
    }

    return {
      cashIn,
      cashOut,
      cashBalance: cashIn - cashOut,
      salesIn,
      operatingOut,
      netProfit: salesIn - operatingOut,
      channels: [...byChannel.entries()].sort((a, b) => b[1] - a[1]),
      categories: [...byCategory.entries()].sort((a, b) => b[1] - a[1]),
      totalBorrowed,
      totalRepaid,
      remainingToPay: Math.max(0, totalBorrowed - totalRepaid),
      totalLent,
      totalCollected,
      remainingToGet: Math.max(0, totalLent - totalCollected),
    };
  }, [periodEntries, loanParties, loanTransactions]);

  function handleExportCsv() {
    const headers = ['Date', 'Type', 'Source', 'Title', 'Tag', 'Amount', 'Notes'];
    const rows = periodEntries.map((e) => [
      e.date,
      e.type === 'in' ? 'Cash In' : 'Cash Out',
      e.sourceType || 'manual',
      e.title,
      e.tag,
      e.type === 'in' ? e.amount : -e.amount,
      e.notes || '',
    ]);
    const csv = [headers, ...rows].map((r) => r.map(csvCell).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `oishii-accounts-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-4">
      {/* P&L vs Cash in Hand */}
      <section className="rounded-3xl border border-line bg-surface p-4 shadow-card">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-base font-bold text-ink">
            Profit vs Cash ({periodLabel})
          </h3>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1 rounded-full bg-paper px-3 py-1.5 text-[11px] font-bold text-ink transition active:scale-95"
          >
            <Download className="h-3.5 w-3.5" />
            CSV
          </button>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl border border-line bg-paper p-3">
            <div className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-muted">
              <TrendingUp className="h-3 w-3 text-matcha" />
              Business P&amp;L
            </div>
            <div
              className={`mt-1 font-display text-xl font-bold ${
                stats.netProfit >= 0 ? 'text-matcha' : 'text-vermilion'
              }`}
            >
              {stats.netProfit >= 0 ? '+' : '−'}
              {formatINR(Math.abs(stats.netProfit))}
            </div>
            <div className="mt-0.5 text-[10px] text-muted">
              Excludes loan principal
            </div>
          </div>

          <div className="rounded-2xl border border-line bg-paper p-3">
            <div className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-muted">
              <Wallet className="h-3 w-3 text-vermilion" />
              Cash in Hand
            </div>
            <div
              className={`mt-1 font-display text-xl font-bold ${
                stats.cashBalance >= 0 ? 'text-ink' : 'text-vermilion'
              }`}
            >
              {stats.cashBalance >= 0 ? '' : '−'}
              {formatINR(Math.abs(stats.cashBalance))}
            </div>
            <div className="mt-0.5 text-[10px] text-muted">
              Includes loan cash
            </div>
          </div>
        </div>
      </section>

      {/* Loan Principal Summary (All Time) */}
      <section className="rounded-3xl border border-line bg-surface p-4 shadow-card">
        <div className="flex items-center gap-1.5 font-display text-base font-bold text-ink">
          <HandCoins className="h-4 w-4 text-vermilion" />
          Loan Summary (All Time)
        </div>

        <div className="mt-3 space-y-2 text-xs">
          <div className="flex justify-between rounded-xl bg-paper px-3 py-2">
            <span className="text-muted">Total Borrowed</span>
            <span className="font-bold text-ink">{formatINR(stats.totalBorrowed)}</span>
          </div>
          <div className="flex justify-between rounded-xl bg-paper px-3 py-2">
            <span className="text-muted">Total Repaid</span>
            <span className="font-bold text-ink">{formatINR(stats.totalRepaid)}</span>
          </div>
          <div className="flex justify-between rounded-xl bg-vermilion/10 px-3 py-2">
            <span className="font-bold text-vermilion">Remaining To Pay</span>
            <span className="font-extrabold text-vermilion">
              {formatINR(stats.remainingToPay)}
            </span>
          </div>
          <div className="flex justify-between rounded-xl bg-paper px-3 py-2">
            <span className="text-muted">Total Lent (Udhar)</span>
            <span className="font-bold text-ink">{formatINR(stats.totalLent)}</span>
          </div>
          <div className="flex justify-between rounded-xl bg-matcha/10 px-3 py-2">
            <span className="font-bold text-matcha">Remaining To Get</span>
            <span className="font-extrabold text-matcha">
              {formatINR(stats.remainingToGet)}
            </span>
          </div>
        </div>
      </section>

      {/* Earnings Breakdown */}
      <section className="rounded-3xl border border-line bg-surface p-4 shadow-card">
        <h3 className="font-display text-base font-bold text-ink">
          Earnings by Channel
        </h3>
        {stats.channels.length === 0 ? (
          <p className="mt-2 text-xs text-muted">No sales earnings in this period.</p>
        ) : (
          <div className="mt-3 space-y-2.5">
            {stats.channels.map(([name, val]) => {
              const pct = stats.salesIn > 0 ? Math.round((val / stats.salesIn) * 100) : 0;
              return (
                <div key={name}>
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-ink">{name}</span>
                    <span className="text-matcha">
                      {formatINR(val)} ({pct}%)
                    </span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-paper">
                    <div
                      className="h-full rounded-full bg-matcha"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Expenses Breakdown */}
      <section className="rounded-3xl border border-line bg-surface p-4 shadow-card">
        <h3 className="font-display text-base font-bold text-ink">
          Expenses by Category
        </h3>
        {stats.categories.length === 0 ? (
          <p className="mt-2 text-xs text-muted">No operating expenses in this period.</p>
        ) : (
          <div className="mt-3 space-y-2.5">
            {stats.categories.map(([name, val]) => {
              const pct =
                stats.operatingOut > 0
                  ? Math.round((val / stats.operatingOut) * 100)
                  : 0;
              return (
                <div key={name}>
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-ink">{name}</span>
                    <span className="text-vermilion">
                      {formatINR(val)} ({pct}%)
                    </span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-paper">
                    <div
                      className="h-full rounded-full bg-vermilion"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
