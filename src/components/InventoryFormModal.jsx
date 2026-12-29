import { useEffect, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import { formatINR } from '../lib/format';

const CATEGORIES = ['Ingredients', 'Dry Goods', 'Produce', 'Packaging', 'Beverages', 'Other'];
const UNITS = ['kg', 'g', 'L', 'ml', 'pcs', 'box', 'pack'];

export default function InventoryFormModal({ open, initial, onClose, onSave }) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Ingredients');
  const [stock, setStock] = useState('');
  const [parLevel, setParLevel] = useState('5');
  const [unit, setUnit] = useState('kg');
  const [unitCost, setUnitCost] = useState('');
  const [logExpense, setLogExpense] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setName(initial?.name || '');
    setCategory(initial?.category || 'Ingredients');
    setStock(initial?.stock !== undefined ? String(initial.stock) : '');
    setParLevel(initial?.parLevel !== undefined ? String(initial.parLevel) : '5');
    setUnit(initial?.unit || 'kg');
    setUnitCost(initial?.unitCost !== undefined ? String(initial.unitCost) : '');
    setLogExpense(!initial);
    setError('');
  }, [open, initial]);

  if (!open) return null;

  const qtyNum = Math.max(0, Number(stock) || 0);
  const costNum = Math.max(0, Number(unitCost) || 0);
  const prevStock = Number(initial?.stock) || 0;
  const expenseDelta = initial ? Math.max(0, qtyNum - prevStock) : qtyNum;
  const estimatedExpense = Math.round(expenseDelta * costNum * 100) / 100;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!name.trim()) return setError('Item name is required.');
    setBusy(true);
    try {
      await onSave({
        name: name.trim(),
        category,
        stock: qtyNum,
        parLevel: Math.max(0, Number(parLevel) || 0),
        unit,
        unitCost: costNum,
        logExpense,
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Could not save item.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="animate-fade-in fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="animate-sheet-up flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[28px] bg-paper shadow-sheet"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 border-b border-line px-5 pb-3 pt-3">
          <div className="mx-auto mb-2.5 h-1 w-10 rounded-full bg-line" />
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-ink">
              {initial ? 'Edit Inventory Item' : 'Add Inventory Item'}
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-paper-deep text-ink"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="pb-safe space-y-4 overflow-y-auto px-5 pt-4">
          <div>
            <label className="block text-xs font-semibold text-muted">Item Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Rice, Oil, Boxes"
              className="mt-1 w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-base text-ink focus:border-vermilion focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-muted">Category</label>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {CATEGORIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCategory(c)}
                  className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                    category === c
                      ? 'border-ink bg-ink text-paper'
                      : 'border-line bg-surface text-muted'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-muted">
                Current Stock
              </label>
              <input
                type="number"
                step="any"
                min="0"
                required
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                placeholder="0"
                className="mt-1 w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-base text-ink focus:border-vermilion focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-muted">Unit</label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="mt-1 w-full rounded-xl border border-line bg-paper px-3 py-2.5 text-base text-ink focus:border-vermilion focus:outline-none"
              >
                {UNITS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-muted">
                Price per {unit} (₹)
              </label>
              <input
                type="number"
                step="any"
                min="0"
                required
                value={unitCost}
                onChange={(e) => setUnitCost(e.target.value)}
                placeholder="120"
                className="mt-1 w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-base text-ink focus:border-vermilion focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-muted">
                Low-stock Alert At
              </label>
              <input
                type="number"
                step="any"
                min="0"
                value={parLevel}
                onChange={(e) => setParLevel(e.target.value)}
                className="mt-1 w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-base text-ink focus:border-vermilion focus:outline-none"
              />
            </div>
          </div>

          <label className="flex items-start gap-2.5 rounded-2xl border border-line bg-paper p-3.5 text-xs">
            <input
              type="checkbox"
              checked={logExpense}
              onChange={(e) => setLogExpense(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-vermilion"
            />
            <div>
              <div className="font-bold text-ink">Auto-log purchase in Expenses</div>
              <div className="mt-0.5 text-muted">
                {estimatedExpense > 0
                  ? `Will add ${formatINR(estimatedExpense)} to Expenses (${expenseDelta} ${unit} × ₹${costNum}).`
                  : 'Adds an expense automatically whenever stock is purchased.'}
              </div>
            </div>
          </label>

          {error && (
            <div className="rounded-xl border border-red-300/50 bg-vermilion/10 px-3 py-2 text-xs font-medium text-vermilion">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-vermilion py-3.5 text-sm font-bold text-white shadow-sm transition active:scale-[0.99] disabled:opacity-60"
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {busy ? 'Saving...' : initial ? 'Save Item' : 'Add Item'}
          </button>
        </form>
      </div>
    </div>
  );
}
