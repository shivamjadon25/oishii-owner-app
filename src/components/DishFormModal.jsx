import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ImagePlus, Loader2, Trash2, X } from 'lucide-react';

function compressImageToDataUrl(file, maxWidth = 800, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

const CATEGORIES = [
  'Paratha',
  'Ramen',
  'Maggi',
  'Burgers',
  'Momos',
  'Chinese',
  'Fast Food',
  'Sandwich',
  'Extras',
];

export default function DishFormModal({ open, initial, onClose, onSave, onDelete }) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Paratha');
  const [sellingPrice, setSellingPrice] = useState('');
  const [prepTimeMins, setPrepTimeMins] = useState('15');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState('');
  const [inStock, setInStock] = useState(true);
  const [isVisible, setIsVisible] = useState(true);
  const [imageBusy, setImageBusy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);

  async function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setImageBusy(true);
    try {
      const dataUrl = await compressImageToDataUrl(file, 800, 0.78);
      setImage(dataUrl);
    } catch (err) {
      setError(err.message || 'Could not process image.');
    } finally {
      setImageBusy(false);
      e.target.value = '';
    }
  }

  useEffect(() => {
    if (!open) return;
    setName(initial?.name || '');
    setCategory(initial?.category || 'Paratha');
    setSellingPrice(initial?.sellingPrice !== undefined ? String(initial.sellingPrice) : '');
    setPrepTimeMins(initial?.prepTimeMins !== undefined ? String(initial.prepTimeMins) : '15');
    setDescription(initial?.description || '');
    setImage(initial?.image || '');
    setInStock(initial ? Boolean(initial.inStock) : true);
    setIsVisible(initial ? Boolean(initial.isVisible) : true);
    setConfirmDelete(false);
    setDeleting(false);
    setError('');
  }, [open, initial]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  if (!open) return null;

  async function handleDelete() {
    if (!initial || !onDelete) return;
    setError('');
    setDeleting(true);
    try {
      await onDelete(initial.id);
      onClose();
    } catch (err) {
      setError(err.message || 'Could not delete dish.');
      setDeleting(false);
      setConfirmDelete(false);
    }
  }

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
        category: category.trim(),
        dietType: 'veg',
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

  return createPortal(
    <div
      className="animate-fade-in fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="animate-fade-up flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-line bg-paper shadow-sheet"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 border-b border-line px-5 py-3.5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-ink">
              {initial ? 'Edit Dish' : 'Add New Dish'}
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

        <form
          onSubmit={handleSubmit}
          className="space-y-4 overflow-y-auto px-5 py-4"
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
                      ? 'border-ink bg-ink text-paper'
                      : 'border-line bg-surface text-muted'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
            <input
              type="text"
              required
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Or type a new category name"
              className="mt-2 w-full rounded-xl border border-line bg-paper px-3.5 py-2 text-base text-ink focus:border-vermilion focus:outline-none sm:text-sm"
            />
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
              Dish Photo (optional)
            </label>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />

            {image ? (
              <div className="relative mt-1.5 overflow-hidden rounded-2xl border border-line bg-paper">
                <img
                  src={image}
                  alt="Dish preview"
                  className="h-40 w-full object-cover"
                />
                <div className="absolute bottom-2 right-2 flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="rounded-full bg-white/95 px-3 py-1.5 text-xs font-bold text-ink shadow"
                  >
                    Change
                  </button>
                  <button
                    type="button"
                    onClick={() => setImage('')}
                    className="flex h-7 w-7 items-center justify-center rounded-full bg-white/95 text-red-700 shadow"
                    aria-label="Remove image"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                disabled={imageBusy}
                onClick={() => fileInputRef.current?.click()}
                className="mt-1.5 flex w-full flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-paper px-4 py-5 text-center transition active:scale-[0.99] hover:border-vermilion disabled:opacity-60"
              >
                <ImagePlus className="h-6 w-6 text-vermilion" />
                <span className="mt-1.5 text-xs font-bold text-ink">
                  {imageBusy ? 'Optimizing photo...' : 'Upload or take dish photo'}
                </span>
                <span className="mt-0.5 text-[11px] text-muted">
                  Auto-compressed for fast loading on the website
                </span>
              </button>
            )}

            <input
              type="text"
              value={image.startsWith('data:') ? '' : image}
              onChange={(e) => setImage(e.target.value)}
              placeholder="Or paste an image URL (https://...)"
              className="mt-2 w-full rounded-xl border border-line bg-paper px-3.5 py-2 text-base text-ink focus:border-vermilion focus:outline-none sm:text-sm"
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
            <div className="rounded-xl border border-red-300/50 bg-vermilion/10 px-3 py-2 text-xs font-medium text-vermilion">
              {error}
            </div>
          )}

          <div className="space-y-2.5 pt-1">
            <button
              type="submit"
              disabled={busy || deleting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-vermilion py-3.5 text-sm font-bold text-white shadow-sm transition active:scale-[0.99] disabled:opacity-60"
            >
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              {busy ? 'Saving...' : initial ? 'Save Changes' : 'Add Dish'}
            </button>

            {initial && onDelete && (
              confirmDelete ? (
                <div className="flex items-center gap-2 rounded-2xl border border-red-300/60 bg-vermilion/10 p-2.5">
                  <span className="flex-1 pl-1 text-xs font-semibold text-vermilion">
                    Delete this dish permanently?
                  </span>
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={() => setConfirmDelete(false)}
                    className="rounded-full bg-surface px-3 py-1.5 text-xs font-bold text-ink"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={handleDelete}
                    className="inline-flex items-center gap-1 rounded-full bg-red-600 px-3 py-1.5 text-xs font-bold text-white disabled:opacity-60"
                  >
                    {deleting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    {deleting ? 'Deleting...' : 'Delete'}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={busy || deleting}
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-vermilion/30 bg-vermilion/10 py-3 text-xs font-bold text-vermilion transition active:scale-[0.99] disabled:opacity-60"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete Dish
                </button>
              )
            )}
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
