import { useMemo, useState } from 'react';
import { Eye, EyeOff, Loader2, Pencil, Plus, Search, Trash2, UtensilsCrossed } from 'lucide-react';
import DishFormModal from '../components/DishFormModal';
import { useOwner } from '../context/OwnerContext';
import { formatINR } from '../lib/format';

export default function MenuView() {
  const { dishes, createDish, updateDish, removeDish } = useOwner();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState('');
  const [deletingId, setDeletingId] = useState('');
  const [actionError, setActionError] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return dishes;
    return dishes.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        (d.category || '').toLowerCase().includes(q)
    );
  }, [dishes, search]);

  async function handleSave(payload) {
    setActionError('');
    if (editing) {
      await updateDish(editing.id, payload);
    } else {
      await createDish(payload);
    }
  }

  async function handleDelete(id) {
    setActionError('');
    setDeletingId(id);
    try {
      await removeDish(id);
      setConfirmDeleteId('');
    } catch (err) {
      setActionError(err.message || 'Could not delete dish.');
    } finally {
      setDeletingId('');
    }
  }

  return (
    <div className="pb-safe-page px-4 pt-3">
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search menu..."
            className="w-full rounded-full border border-line bg-surface py-2.5 pl-10 pr-4 text-base text-ink focus:border-vermilion focus:outline-none sm:text-sm"
          />
        </div>
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
          className="inline-flex h-11 shrink-0 items-center gap-1 rounded-full bg-vermilion px-4 text-xs font-bold text-white shadow-soft transition active:scale-95"
        >
          <Plus className="h-4 w-4" />
          Add Dish
        </button>
      </div>

      {actionError && (
        <div className="mt-3 rounded-2xl border border-red-300/60 bg-vermilion/10 px-3.5 py-2.5 text-xs font-semibold text-vermilion">
          {actionError}
        </div>
      )}

      <div className="mt-4 space-y-3">
        {filtered.length === 0 ? (
          <div className="rounded-3xl border border-line bg-surface p-10 text-center shadow-card">
            <UtensilsCrossed className="mx-auto h-8 w-8 text-muted" />
            <p className="mt-3 font-display text-lg font-bold text-ink">
              {dishes.length === 0 ? 'No dishes yet' : 'No matching dishes'}
            </p>
            <p className="mt-1 text-xs text-muted">
              Tap &ldquo;Add Dish&rdquo; to publish items live to your website.
            </p>
          </div>
        ) : (
          filtered.map((dish, idx) => (
            <article
              key={dish.id}
              style={{ animationDelay: `${Math.min(idx, 7) * 35}ms` }}
              className="animate-fade-up rounded-3xl border border-line bg-surface p-3.5 shadow-card"
            >
              <div className="flex items-start gap-3">
                {dish.image ? (
                  <img
                    src={dish.image}
                    alt={dish.name}
                    className={`h-16 w-16 shrink-0 rounded-2xl object-cover ${
                      !dish.inStock ? 'grayscale opacity-65' : ''
                    }`}
                  />
                ) : (
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-paper-deep text-muted">
                    <UtensilsCrossed className="h-5 w-5" />
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="truncate font-display text-base font-bold text-ink">
                      {dish.name}
                    </h3>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(dish);
                          setModalOpen(true);
                        }}
                        className="rounded-full bg-paper-deep p-1.5 text-muted transition hover:text-ink"
                        aria-label="Edit dish"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmDeleteId((prev) => (prev === dish.id ? '' : dish.id))
                        }
                        className="rounded-full bg-vermilion/10 p-1.5 text-vermilion transition hover:bg-vermilion/20"
                        aria-label="Delete dish"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="mt-0.5 flex items-center gap-2 text-xs text-muted">
                    <span>{dish.category}</span>
                    <span>·</span>
                    <span className="tabular-nums font-bold text-ink">
                      {formatINR(dish.sellingPrice)}
                    </span>
                    <span>·</span>
                    <span className="tabular-nums">{dish.prepTimeMins || 15}m</span>
                  </div>
                </div>
              </div>

              {/* Inline Delete Confirmation */}
              {confirmDeleteId === dish.id && (
                <div className="mt-3 flex items-center gap-2 rounded-2xl border border-red-300/60 bg-vermilion/10 p-2.5">
                  <span className="flex-1 pl-1 text-xs font-semibold text-vermilion">
                    Delete &ldquo;{dish.name}&rdquo;?
                  </span>
                  <button
                    type="button"
                    disabled={deletingId === dish.id}
                    onClick={() => setConfirmDeleteId('')}
                    className="rounded-full bg-surface px-3 py-1.5 text-xs font-bold text-ink"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={deletingId === dish.id}
                    onClick={() => handleDelete(dish.id)}
                    className="inline-flex items-center gap-1 rounded-full bg-red-600 px-3 py-1.5 text-xs font-bold text-white disabled:opacity-60"
                  >
                    {deletingId === dish.id && (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    )}
                    {deletingId === dish.id ? 'Deleting...' : 'Delete'}
                  </button>
                </div>
              )}

              {/* Instant Live Toggles */}
              <div className="mt-3 flex items-center gap-2 border-t border-line/70 pt-3">
                <button
                  type="button"
                  onClick={() => updateDish(dish.id, { inStock: !dish.inStock })}
                  className={`flex-1 rounded-full py-2 text-xs font-bold transition active:scale-[0.98] ${
                    dish.inStock
                      ? 'bg-matcha/15 text-matcha'
                      : 'bg-vermilion/15 text-vermilion'
                  }`}
                >
                  {dish.inStock ? 'In Stock' : 'Sold Out'}
                </button>
                <button
                  type="button"
                  onClick={() => updateDish(dish.id, { isVisible: !dish.isVisible })}
                  className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-full py-2 text-xs font-bold transition active:scale-[0.98] ${
                    dish.isVisible
                      ? 'bg-paper-deep text-ink'
                      : 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                  }`}
                >
                  {dish.isVisible ? (
                    <>
                      <Eye className="h-3.5 w-3.5" />
                      Visible
                    </>
                  ) : (
                    <>
                      <EyeOff className="h-3.5 w-3.5" />
                      Hidden
                    </>
                  )}
                </button>
              </div>
            </article>
          ))
        )}
      </div>

      <DishFormModal
        open={modalOpen}
        initial={editing}
        onClose={() => setModalOpen(false)}
        onSave={handleSave}
        onDelete={handleDelete}
      />
    </div>
  );
}
