import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChefHat,
  Clock,
  Loader2,
  MapPin,
  Phone,
  Truck,
  X,
  XCircle,
} from 'lucide-react';
import BucketLoader from '../components/BucketLoader';
import { useOwner } from '../context/OwnerContext';
import { formatINR, formatTimeAgo } from '../lib/format';

const FILTERS = [
  { key: 'new', label: 'New' },
  { key: 'active', label: 'Active' },
  { key: 'done', label: 'Completed' },
  { key: 'all', label: 'All' },
];

const BADGE_STYLE = {
  pending: 'bg-amber-500/15 text-amber-800 dark:text-amber-300',
  accepted: 'bg-sky-500/15 text-sky-800 dark:text-sky-300',
  preparing: 'bg-orange-500/15 text-orange-800 dark:text-orange-300',
  out_for_delivery: 'bg-indigo-500/15 text-indigo-800 dark:text-indigo-300',
  delivered: 'bg-matcha/15 text-matcha',
  declined: 'bg-vermilion/15 text-vermilion',
};

export default function OrdersView() {
  const { orders, loading, updateOrder, pendingCount, activeCount } = useOwner();
  const [filter, setFilter] = useState('new');
  const [busyId, setBusyId] = useState('');
  const [declineTarget, setDeclineTarget] = useState(null);
  const [declineReason, setDeclineReason] = useState('');

  const filtered = useMemo(() => {
    return orders.filter((o) => {
      if (filter === 'new') return o.status === 'pending';
      if (filter === 'active')
        return ['accepted', 'preparing', 'out_for_delivery'].includes(o.status);
      if (filter === 'done') return ['delivered', 'declined'].includes(o.status);
      return true;
    });
  }, [orders, filter]);

  async function changeStatus(orderId, payload) {
    setBusyId(orderId);
    try {
      await updateOrder(orderId, payload);
    } finally {
      setBusyId('');
    }
  }

  return (
    <div className="pb-safe-page px-4 pt-3">
      {/* Filter Pills */}
      <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1">
        {FILTERS.map((f) => {
          const count =
            f.key === 'new'
              ? pendingCount
              : f.key === 'active'
              ? activeCount
              : null;
          const active = filter === f.key;
          return (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilter(f.key)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition active:scale-95 ${
                active
                  ? 'bg-ink text-paper shadow-pill'
                  : 'border border-line bg-surface text-muted hover:text-ink'
              }`}
            >
              <span>{f.label}</span>
              {count > 0 && (
                <span
                  key={count}
                  className={`animate-pop tabular-nums inline-flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[10px] font-bold ${
                    active
                      ? 'bg-vermilion text-white'
                      : 'bg-vermilion/15 text-vermilion'
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Orders List */}
      <div className="mt-4 space-y-3">
        {loading && orders.length === 0 ? (
          <div className="flex justify-center py-16">
            <BucketLoader size={68} label="Loading orders" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-3xl border border-line bg-surface p-10 text-center shadow-card">
            <ChefHat className="mx-auto h-8 w-8 text-muted" />
            <p className="mt-3 font-display text-lg font-bold text-ink">
              {filter === 'new' ? 'No new orders' : 'Nothing here yet'}
            </p>
            <p className="mt-1 text-xs text-muted">
              New orders appear here instantly with a chime.
            </p>
          </div>
        ) : (
          filtered.map((order, idx) => {
            const isBusy = busyId === order.id;
            const isPickup = order.fulfillment === 'pickup';
            return (
              <article
                key={order.id}
                style={{ animationDelay: `${Math.min(idx, 6) * 40}ms` }}
                className={`animate-fade-up rounded-3xl border bg-surface p-4 shadow-card transition ${
                  order.status === 'pending'
                    ? 'border-vermilion/60 ring-2 ring-vermilion/10'
                    : 'border-line'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="tabular-nums font-display text-lg font-extrabold text-ink">
                        #{order.id}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                          BADGE_STYLE[order.status] || 'bg-paper-deep text-ink'
                        }`}
                      >
                        {String(order.status || '').replace(/_/g, ' ')}
                      </span>
                      <span className="rounded-full bg-paper-deep px-2 py-0.5 text-[10px] font-semibold text-muted">
                        {isPickup
                          ? 'Pickup'
                          : order.distanceKm
                          ? `Delivery · ${order.distanceKm} km`
                          : 'Delivery'}
                      </span>
                      {order.paymentMethod === 'UPI' ? (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            order.paymentStatus === 'paid'
                              ? 'bg-matcha/15 text-matcha'
                              : 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                          }`}
                        >
                          {order.paymentStatus === 'paid'
                            ? 'UPI · Paid'
                            : 'UPI · Verify'}
                        </span>
                      ) : (
                        <span className="rounded-full bg-paper-deep px-2 py-0.5 text-[10px] font-semibold text-muted">
                          COD
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs font-medium text-muted">
                      <Clock className="mr-1 inline h-3 w-3" />
                      {formatTimeAgo(order.createdAt)}
                    </p>
                  </div>
                  <span className="tabular-nums font-display text-lg font-extrabold text-ink">
                    {formatINR(order.total)}
                  </span>
                </div>

                {/* Items */}
                <div className="mt-3 space-y-1.5 rounded-2xl bg-paper p-3">
                  {(order.items || []).map((item, idx2) => (
                    <div key={`${item.dishId}-${idx2}`} className="text-sm">
                      <div className="flex justify-between gap-2">
                        <span className="font-semibold text-ink">
                          <span className="tabular-nums">{item.qty}×</span> {item.name}
                        </span>
                        <span className="tabular-nums text-xs font-medium text-muted">
                          {formatINR(item.unitPrice * item.qty)}
                        </span>
                      </div>
                      {item.notes && (
                        <p className="text-xs italic text-vermilion">Note: {item.notes}</p>
                      )}
                    </div>
                  ))}
                  {Number(order.deliveryFee) > 0 && (
                    <div className="flex justify-between gap-2 border-t border-line/60 pt-1.5 text-xs text-muted">
                      <span>
                        Delivery fee
                        {order.distanceKm ? ` (${order.distanceKm} km)` : ''}
                      </span>
                      <span className="tabular-nums font-semibold text-ink">
                        {formatINR(order.deliveryFee)}
                      </span>
                    </div>
                  )}
                </div>

                {order.paymentMethod === 'UPI' && (
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300/60 bg-amber-50/70 px-3 py-2 text-xs dark:border-amber-500/30 dark:bg-amber-950/30">
                    <div className="min-w-0">
                      <span className="font-bold text-amber-950 dark:text-amber-200">
                        {order.paymentStatus === 'paid'
                          ? 'UPI payment verified'
                          : 'Manual UPI verification needed'}
                      </span>
                      {order.upiRef && (
                        <p className="tabular-nums truncate text-[11px] text-amber-900/80 dark:text-amber-300/80">
                          UTR / Ref: {order.upiRef}
                        </p>
                      )}
                    </div>
                    {order.paymentStatus !== 'paid' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          changeStatus(order.id, { paymentStatus: 'paid' })
                        }
                        className="shrink-0 rounded-full bg-matcha px-3 py-1 text-[11px] font-bold text-white transition active:scale-95 disabled:opacity-50"
                      >
                        Mark Paid
                      </button>
                    )}
                  </div>
                )}

                {/* Customer Info */}
                <div className="mt-3 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-ink">{order.customerName}</span>
                    <a
                      href={`tel:${order.customerPhone}`}
                      className="tabular-nums inline-flex items-center gap-1 rounded-full bg-matcha/15 px-2.5 py-1 font-semibold text-matcha transition active:scale-95"
                    >
                      <Phone className="h-3 w-3" />
                      {order.customerPhone}
                    </a>
                  </div>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                      order.deliveryAddress || ''
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-start gap-1.5 text-muted"
                  >
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-vermilion" />
                    <span className="line-clamp-2">{order.deliveryAddress}</span>
                  </a>
                </div>

                {order.status === 'declined' && order.declineReason && (
                  <p className="mt-2.5 rounded-xl bg-vermilion/10 px-3 py-1.5 text-xs font-medium text-vermilion">
                    Reason: {order.declineReason}
                  </p>
                )}

                {/* Action Buttons */}
                <div className="mt-4 flex gap-2">
                  {order.status === 'pending' && (
                    <>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          setDeclineTarget(order);
                          setDeclineReason('');
                        }}
                        className="inline-flex items-center justify-center gap-1 rounded-full border border-vermilion/30 bg-vermilion/10 px-4 py-2.5 text-xs font-bold text-vermilion transition active:scale-95 disabled:opacity-50"
                      >
                        <XCircle className="h-4 w-4" />
                        Decline
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          changeStatus(order.id, {
                            status: 'accepted',
                            estimatedDeliveryMins: 30,
                            ...(order.paymentMethod === 'UPI'
                              ? { paymentStatus: 'paid' }
                              : {}),
                          })
                        }
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-matcha py-2.5 text-xs font-bold text-white shadow-soft transition active:scale-[0.98] disabled:opacity-60"
                      >
                        {isBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                        {isBusy
                          ? 'Accepting...'
                          : order.paymentMethod === 'UPI' && order.paymentStatus !== 'paid'
                          ? 'Verify UPI & Accept'
                          : 'Accept Order (30m)'}
                      </button>
                    </>
                  )}

                  {order.status === 'accepted' && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => changeStatus(order.id, { status: 'preparing' })}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-vermilion py-2.5 text-xs font-bold text-white shadow-soft transition active:scale-[0.98] disabled:opacity-60"
                    >
                      {isBusy ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <ChefHat className="h-4 w-4" />
                      )}
                      {isBusy ? 'Updating...' : 'Start Preparing'}
                    </button>
                  )}

                  {order.status === 'preparing' && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        changeStatus(order.id, { status: 'out_for_delivery' })
                      }
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-ink py-2.5 text-xs font-bold text-paper shadow-soft transition active:scale-[0.98] disabled:opacity-60"
                    >
                      {isBusy ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Truck className="h-4 w-4" />
                      )}
                      {isBusy
                        ? 'Updating...'
                        : isPickup
                        ? 'Ready for Pickup'
                        : 'Out for Delivery'}
                    </button>
                  )}

                  {order.status === 'out_for_delivery' && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => changeStatus(order.id, { status: 'delivered' })}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-matcha py-2.5 text-xs font-bold text-white shadow-soft transition active:scale-[0.98] disabled:opacity-60"
                    >
                      {isBusy ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <CheckCircle2 className="h-4 w-4" />
                      )}
                      {isBusy
                        ? 'Updating...'
                        : isPickup
                        ? 'Mark Picked Up'
                        : 'Mark Delivered'}
                    </button>
                  )}
                </div>
              </article>
            );
          })
        )}
      </div>

      {/* Decline Reason Sheet */}
      {declineTarget && (
        <div
          className="animate-fade-in fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-[2px]"
          onClick={() => setDeclineTarget(null)}
        >
          <div
            className="animate-sheet-up pb-safe w-full max-w-md rounded-t-[28px] bg-paper p-5 shadow-sheet"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line" />
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-extrabold text-ink">
                Decline #{declineTarget.id}
              </h3>
              <button
                type="button"
                onClick={() => setDeclineTarget(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-paper-deep text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {['Out of stock', 'Kitchen busy', 'Closing soon', 'Outside area'].map(
                (reason) => (
                  <button
                    key={reason}
                    type="button"
                    onClick={() => setDeclineReason(reason)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                      declineReason === reason
                        ? 'border-vermilion bg-vermilion text-white'
                        : 'border-line bg-surface text-muted'
                    }`}
                  >
                    {reason}
                  </button>
                )
              )}
            </div>

            <input
              type="text"
              value={declineReason}
              onChange={(e) => setDeclineReason(e.target.value)}
              placeholder="Reason shown to customer"
              className="mt-3 w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-base text-ink focus:border-vermilion focus:outline-none"
            />

            <button
              type="button"
              onClick={async () => {
                const target = declineTarget;
                setDeclineTarget(null);
                await changeStatus(target.id, {
                  status: 'declined',
                  declineReason: declineReason.trim() || 'Unable to fulfill right now',
                });
              }}
              className="mt-4 w-full rounded-full bg-vermilion py-3 text-sm font-bold text-white transition active:scale-[0.98]"
            >
              Confirm Decline
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
