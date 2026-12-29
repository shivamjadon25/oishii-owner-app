import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Loader2,
  Minus,
  Package,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import InventoryFormModal from '../components/InventoryFormModal';
import { useOwner } from '../context/OwnerContext';
import { formatINR } from '../lib/format';

export default function InventoryView() {
  const {
    inventory,
    lowStockCount,
    createInventory,
    updateInventory,
    removeInventory,
  } = useOwner();

  const [search, setSearch] = useState('');
  const [onlyLow, setOnlyLow] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const [restockItem, setRestockItem] = useState(null);
  const [restockQty, setRestockQty] = useState('');
  const [restockUnitCost, setRestockUnitCost] = useState('');
  const [restockBusy, setRestockBusy] = useState(false);

  const totalValue = useMemo(
    () =>
      inventory.reduce(
        (sum, item) => sum + (Number(item.stock) || 0) * (Number(item.unitCost) || 0),
        0
      ),
    [inventory]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inventory.filter((item) => {
      const isLow = Number(item.stock) <= Number(item.parLevel || 0);
      if (onlyLow && !isLow) return false;
      if (
        q &&
        !item.name.toLowerCase().includes(q) &&
        !(item.category || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [inventory, search, onlyLow]);

  async function handleSaveItem(payload) {
    if (editing) {
      await updateInventory(editing.id, payload);
    } else {
      await createInventory(payload);
    }
  }

  async function handleQuickUse(item) {
    const next = Math.max(0, Math.round(((Number(item.stock) || 0) - 1) * 100) / 100);
    await updateInventory(item.id, { stock: next });
  }

  async function handleConfirmRestock(e) {
    e.preventDefault();
    if (!restockItem) return;
    const qty = Number(restockQty);
    const cost = Number(restockUnitCost);
    if (!Number.isFinite(qty) || qty <= 0) return;

    setRestockBusy(true);
    try {
      await updateInventory(restockItem.id, {
        restockQty: qty,
        unitCost: Number.isFinite(cost) && cost >= 0 ? cost : restockItem.unitCost,
        logExpense: true,
      });
      setRestockItem(null);
    } finally {
      setRestockBusy(false);
    }
  }

  const restockTotal =
    Math.max(0, Number(restockQty) || 0) * Math.max(0, Number(restockUnitCost) || 0);

  return (
    <div className="pb-safe-page px-4 pt-3">
      {/* Summary Strip */}
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-2xl border border-line bg-surface p-3 shadow-card">
          <div className="text-[10px] font-bold uppercase tracking-wider text-muted">
            Items
          </div>
          <div className="tabular-nums mt-0.5 font-display text-lg font-extrabold text-ink">
            {inventory.length}
          </div>
        </div>
        <button
          type="button"
          onClick={() => setOnlyLow((v) => !v)}
          className={`rounded-2xl border p-3 text-left shadow-card transition active:scale-95 ${
            onlyLow
              ? 'border-amber-500 bg-amber-500/15'
              : 'border-line bg-surface'
          }`}
        >
          <div className="text-[10px] font-bold uppercase tracking-wider text-amberwarm">
            Low Stock
          </div>
          <div className="tabular-nums mt-0.5 font-display text-lg font-extrabold text-amberwarm">
            {lowStockCount}
          </div>
        </button>
        <div className="rounded-2xl border border-line bg-surface p-3 shadow-card">
          <div className="text-[10px] font-bold uppercase tracking-wider text-muted">
            Stock Value
          </div>
          <div className="tabular-nums mt-0.5 truncate font-display text-lg font-extrabold text-ink">
            {formatINR(totalValue)}
          </div>
        </div>
      </div>

      {/* Search + Add */}
      <div className="mt-3 flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search inventory..."
            className="w-full rounded-full border border-line bg-surface py-2.5 pl-10 pr-4 text-base text-ink focus:border-vermilion focus:outline-none sm:text-sm"
          />
        </div>
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
          className="inline-flex h-11 shrink-0 items-center gap-1 rounded-full bg-vermilion px-4 text-xs font-bold text-white shadow-soft transition active:scale-95"
        >
          <Plus className="h-4 w-4" />
          Add Item
        </button>
      </div>

      {/* Inventory Cards */}
      <div className="mt-4 space-y-3">
        {filtered.length === 0 ? (
          <div className="rounded-3xl border border-line bg-surface p-10 text-center shadow-card">
            <Package className="mx-auto h-8 w-8 text-muted" />
            <p className="mt-3 font-display text-lg font-bold text-ink">
              {inventory.length === 0 ? 'No inventory items yet' : 'No matching items'}
            </p>
            <p className="mt-1 text-xs text-muted">
              Add ingredients or packaging with their unit price. Purchases log automatically in Expenses.
            </p>
          </div>
        ) : (
          filtered.map((item, idx) => {
            const isLow = Number(item.stock) <= Number(item.parLevel || 0);
            const value = (Number(item.stock) || 0) * (Number(item.unitCost) || 0);
            return (
              <article
                key={item.id}
                style={{ animationDelay: `${Math.min(idx, 7) * 35}ms` }}
                className={`animate-fade-up rounded-3xl border bg-surface p-4 shadow-card ${
                  isLow ? 'border-amber-500/60' : 'border-line'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-base font-bold text-ink">
                        {item.name}
                      </h3>
                      {isLow && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amberwarm">
                          <AlertTriangle className="h-3 w-3" />
                          Low
                        </span>
                      )}
                    </div>
                    <p className="tabular-nums mt-0.5 text-xs text-muted">
                      {item.category} · {formatINR(item.unitCost)}/{item.unit} · Value:{' '}
                      <strong className="text-ink">{formatINR(value)}</strong>
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(item);
                        setFormOpen(true);
                      }}
                      className="rounded-full bg-paper-deep p-2 text-muted transition hover:text-ink"
                      aria-label="Edit item"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`Delete "${item.name}"?`)) {
                          removeInventory(item.id);
                        }
                      }}
                      className="rounded-full bg-paper-deep p-2 text-muted transition hover:bg-vermilion/10 hover:text-vermilion"
                      aria-label="Delete item"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between gap-3 border-t border-line/70 pt-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleQuickUse(item)}
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-line bg-paper-deep text-ink transition active:scale-90"
                      aria-label="Use 1 unit"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <div className="min-w-[68px] text-center leading-tight">
                      <div className="tabular-nums text-sm font-extrabold text-ink">
                        {item.stock} {item.unit}
                      </div>
                      <div className="tabular-nums text-[10px] text-muted">
                        Par: {item.parLevel} {item.unit}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setRestockItem(item);
                      setRestockQty('');
                      setRestockUnitCost(String(item.unitCost || ''));
                    }}
                    className="inline-flex items-center gap-1 rounded-full bg-matcha px-4 py-2 text-xs font-bold text-white shadow-soft transition active:scale-95"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Restock &amp; Log
                  </button>
                </div>
              </article>
            );
          })
        )}
      </div>

      <InventoryFormModal
        open={formOpen}
        initial={editing}
        onClose={() => setFormOpen(false)}
        onSave={handleSaveItem}
      />

      {/* Restock Sheet */}
      {restockItem && (
        <div
          className="animate-fade-in fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-[2px]"
          onClick={() => setRestockItem(null)}
        >
          <form
            onSubmit={handleConfirmRestock}
            onClick={(e) => e.stopPropagation()}
            className="animate-sheet-up pb-safe w-full max-w-md rounded-t-[28px] bg-paper p-5 shadow-sheet"
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line" />
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-extrabold text-ink">
                Restock {restockItem.name}
              </h3>
              <button
                type="button"
                onClick={() => setRestockItem(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-paper-deep text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1 text-xs text-muted">
              Current stock: {restockItem.stock} {restockItem.unit}. This purchase logs in Expenses automatically.
            </p>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-muted">
                  Qty Added ({restockItem.unit})
                </label>
                <input
                  type="number"
                  step="any"
                  min="0.01"
                  required
                  autoFocus
                  value={restockQty}
                  onChange={(e) => setRestockQty(e.target.value)}
                  placeholder="e.g. 5"
                  className="mt-1 w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-base text-ink focus:border-vermilion focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-muted">
                  Price / {restockItem.unit} (₹)
                </label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  required
                  value={restockUnitCost}
                  onChange={(e) => setRestockUnitCost(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-base text-ink focus:border-vermilion focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between rounded-xl bg-surface px-3.5 py-2.5 text-sm shadow-card">
              <span className="text-muted">Auto-logged Expense</span>
              <span className="tabular-nums font-extrabold text-vermilion">
                {formatINR(restockTotal)}
              </span>
            </div>

            <button
              type="submit"
              disabled={restockBusy}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-matcha py-3.5 text-sm font-bold text-white shadow-soft transition active:scale-[0.98] disabled:opacity-60"
            >
              {restockBusy && <Loader2 className="h-4 w-4 animate-spin" />}
              {restockBusy ? 'Restocking...' : 'Confirm Restock'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
