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
import { useOwner } from '../context/OwnerContext';
import { formatINR, formatTimeAgo } from '../lib/format';

const FILTERS = [
  { key: 'new', label: 'New' },
  { key: 'active', label: 'Active' },
  { key: 'done', label: 'Completed' },
  { key: 'all', label: 'All' },
];

const BADGE_STYLE = {
  pending: 'bg-amber-100 text-amber-900',
  accepted: 'bg-blue-100 text-blue-900',
  preparing: 'bg-orange-100 text-orange-900',
  out_for_delivery: 'bg-indigo-100 text-indigo-900',
  delivered: 'bg-emerald-100 text-emerald-900',
  declined: 'bg-red-100 text-red-900',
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
      <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
        {FILTERS.map((f) => {
          const count =
            f.key === 'new'
              ? pendingCount
              : f.key === 'active'
              ? activeCount
              : null;
          return (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilter(f.key)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition ${
                filter === f.key
                  ? 'bg-ink text-white shadow-sm'
                  : 'border border-line bg-surface text-muted'
              }`}
            >
              <span>{f.label}</span>
              {count > 0 && (
                <span
                  className={`inline-flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[10px] font-bold ${
                    filter === f.key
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
          [1, 2].map((n) => (
            <div
              key={n}
              className="h-36 animate-pulse rounded-2xl border border-line bg-surface"
            />
          ))
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-line bg-surface p-10 text-center">
            <ChefHat className="mx-auto h-8 w-8 text-muted" />
            <p className="mt-2 font-display text-lg font-semibold text-ink">
              {filter === 'new' ? 'No new orders' : 'Nothing here yet'}
            </p>
            <p className="mt-1 text-xs text-muted">
              New orders from the website appear here instantly with a chime.
            </p>
          </div>
        ) : (
          filtered.map((order) => {
            const isBusy = busyId === order.id;
            const isPickup = order.fulfillment === 'pickup';
            return (
              <article
                key={order.id}
                className={`animate-fade-up rounded-2xl border bg-surface p-4 shadow-card transition ${
                  order.status === 'pending'
                    ? 'border-vermilion/60 ring-2 ring-vermilion/10'
                    : 'border-line'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-base font-bold text-ink">
                        #{order.id}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                          BADGE_STYLE[order.status] || 'bg-line text-ink'
                        }`}
                      >
                        {String(order.status || '').replace(/_/g, ' ')}
                      </span>
                      <span className="rounded-full bg-paper px-2 py-0.5 text-[10px] font-semibold text-muted">
                        {isPickup ? 'Pickup' : 'Delivery'}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-medium text-muted">
                      <Clock className="mr-1 inline h-3 w-3" />
                      {formatTimeAgo(order.createdAt)} · Offline ({formatINR(order.total)})
                    </p>
                  </div>
                  <span className="text-base font-extrabold text-ink">
                    {formatINR(order.total)}
                  </span>
                </div>

                {/* Items */}
                <div className="mt-3 space-y-1.5 rounded-xl bg-paper p-3">
                  {(order.items || []).map((item, idx) => (
                    <div key={`${item.dishId}-${idx}`} className="text-sm">
                      <div className="flex justify-between gap-2">
                        <span className="font-semibold text-ink">
                          {item.qty}× {item.name}
                        </span>
                        <span className="text-xs font-medium text-muted">
                          {formatINR(item.unitPrice * item.qty)}
                        </span>
                      </div>
                      {item.notes && (
                        <p className="text-xs italic text-vermilion">Note: {item.notes}</p>
                      )}
                    </div>
                  ))}
                </div>

                {/* Customer Info */}
                <div className="mt-3 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-ink">{order.customerName}</span>
                    <a
                      href={`tel:${order.customerPhone}`}
                      className="inline-flex items-center gap-1 rounded-full bg-matcha/10 px-2.5 py-1 font-semibold text-matcha"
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
                  <p className="mt-2 rounded-lg bg-red-50 px-3 py-1.5 text-xs text-red-800">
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
                        className="inline-flex items-center justify-center gap-1 rounded-full border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-bold text-red-700 active:scale-95 disabled:opacity-50"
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
                          })
                        }
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-matcha py-2.5 text-xs font-bold text-white shadow-sm active:scale-[0.99] disabled:opacity-60"
                      >
                        {isBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                        {isBusy ? 'Accepting...' : 'Accept Order (30m)'}
                      </button>
                    </>
                  )}

                  {order.status === 'accepted' && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => changeStatus(order.id, { status: 'preparing' })}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-vermilion py-2.5 text-xs font-bold text-white active:scale-[0.99] disabled:opacity-60"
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
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-ink py-2.5 text-xs font-bold text-white active:scale-[0.99] disabled:opacity-60"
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
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-matcha py-2.5 text-xs font-bold text-white active:scale-[0.99] disabled:opacity-60"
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
          className="animate-fade-in fixed inset-0 z-50 flex items-end justify-center bg-ink/50"
          onClick={() => setDeclineTarget(null)}
        >
          <div
            className="animate-sheet-up pb-safe w-full max-w-md rounded-t-3xl bg-surface p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-ink">
                Decline #{declineTarget.id}
              </h3>
              <button
                type="button"
                onClick={() => setDeclineTarget(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-paper"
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
                    className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                      declineReason === reason
                        ? 'border-red-600 bg-red-600 text-white'
                        : 'border-line bg-paper text-muted'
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
              className="mt-3 w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-base text-ink focus:border-vermilion focus:outline-none"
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
              className="mt-4 w-full rounded-full bg-red-600 py-3 text-sm font-bold text-white"
            >
              Confirm Decline
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
