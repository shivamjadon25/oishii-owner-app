import { useEffect, useState } from 'react';
import { X } from 'lucide-react';

const CATEGORIES = ['Bento', 'Ramen', 'Sushi', 'Sides', 'Drinks'];
const DIETS = [
  { key: 'veg', label: 'Veg' },
  { key: 'egg', label: 'Egg' },
  { key: 'non-veg', label: 'Non-Veg' },
];

export default function DishFormModal({ open, initial, onClose, onSave }) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Bento');
  const [dietType, setDietType] = useState('veg');
  const [sellingPrice, setSellingPrice] = useState('');
  const [prepTimeMins, setPrepTimeMins] = useState('15');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState('');
  const [inStock, setInStock] = useState(true);
  const [isVisible, setIsVisible] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setName(initial?.name || '');
    setCategory(initial?.category || 'Bento');
    setDietType(initial?.dietType || 'veg');
    setSellingPrice(initial?.sellingPrice !== undefined ? String(initial.sellingPrice) : '');
    setPrepTimeMins(initial?.prepTimeMins !== undefined ? String(initial.prepTimeMins) : '15');
    setDescription(initial?.description || '');
    setImage(initial?.image || '');
    setInStock(initial ? Boolean(initial.inStock) : true);
    setIsVisible(initial ? Boolean(initial.isVisible) : true);
    setError('');
  }, [open, initial]);

  if (!open) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    const price = Number(sellingPrice);
    if (!name.trim()) return setError('Dish name is required.');
    if (!Number.isFinite(price) || price <= 0) return setError('Enter a valid price.');

    setBusy(true);
    try {
      await onSave({
        name: name.trim(),
        category,
        dietType,
        sellingPrice: price,
        prepTimeMins: Math.max(1, Number(prepTimeMins) || 15),
        description: description.trim(),
        image: image.trim(),
        inStock,
        isVisible,
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Could not save dish.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-surface shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 border-b border-line px-5 pb-3 pt-3">
          <div className="mx-auto mb-2.5 h-1 w-10 rounded-full bg-line" />
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-ink">
              {initial ? 'Edit Dish' : 'Add New Dish'}
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-paper text-ink"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="pb-safe space-y-4 overflow-y-auto px-5 pt-4"
        >
          <div>
            <label className="block text-xs font-semibold text-muted">Dish Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter dish name"
              className="mt-1 w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-base text-ink focus:border-vermilion focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-muted">Price (₹)</label>
              <input
                type="number"
                required
                min="1"
                value={sellingPrice}
                onChange={(e) => setSellingPrice(e.target.value)}
                placeholder="299"
                className="mt-1 w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-base text-ink focus:border-vermilion focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-muted">Prep (mins)</label>
              <input
                type="number"
                min="1"
                value={prepTimeMins}
                onChange={(e) => setPrepTimeMins(e.target.value)}
                className="mt-1 w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-base text-ink focus:border-vermilion focus:outline-none"
              />
            </div>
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
                      ? 'border-ink bg-ink text-white'
                      : 'border-line bg-paper text-muted'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-muted">Diet Type</label>
            <div className="mt-1.5 flex gap-2">
              {DIETS.map((d) => (
                <button
                  key={d.key}
                  type="button"
                  onClick={() => setDietType(d.key)}
                  className={`flex-1 rounded-full border py-2 text-xs font-semibold transition ${
                    dietType === d.key
                      ? 'border-vermilion bg-vermilion text-white'
                      : 'border-line bg-paper text-muted'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-muted">Description</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short description for customers"
              className="mt-1 w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-base text-ink focus:border-vermilion focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-muted">
              Image URL (optional)
            </label>
            <input
              type="url"
              value={image}
              onChange={(e) => setImage(e.target.value)}
              placeholder="https://..."
              className="mt-1 w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-base text-ink focus:border-vermilion focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-line bg-paper px-4 py-3">
            <span className="text-sm font-semibold text-ink">In Stock</span>
            <button
              type="button"
              onClick={() => setInStock((v) => !v)}
              className={`relative h-7 w-12 rounded-full transition ${
                inStock ? 'bg-matcha' : 'bg-muted/40'
              }`}
            >
              <span
                className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition ${
                  inStock ? 'left-6' : 'left-1'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-line bg-paper px-4 py-3">
            <span className="text-sm font-semibold text-ink">Visible on Website</span>
            <button
              type="button"
              onClick={() => setIsVisible((v) => !v)}
              className={`relative h-7 w-12 rounded-full transition ${
                isVisible ? 'bg-matcha' : 'bg-muted/40'
              }`}
            >
              <span
                className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition ${
                  isVisible ? 'left-6' : 'left-1'
                }`}
              />
            </button>
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-full bg-vermilion py-3.5 text-sm font-bold text-white shadow-sm transition active:scale-[0.99] disabled:opacity-60"
          >
            {busy ? 'Saving...' : initial ? 'Save Changes' : 'Add Dish'}
          </button>
        </form>
      </div>
    </div>
  );
}
