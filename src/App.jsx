import { useState } from 'react';
import {
  BellRing,
  ChefHat,
  Package,
  ReceiptText,
  UtensilsCrossed,
  Wallet,
  X,
} from 'lucide-react';
import BucketLoader from './components/BucketLoader';
import OwnerLoginScreen from './components/OwnerLoginScreen';
import ThemeToggle from './components/ThemeToggle';
import { OwnerProvider, useOwner } from './context/OwnerContext';
import { formatINR } from './lib/format';
import InventoryView from './views/InventoryView';
import KitchenView from './views/KitchenView';
import MenuView from './views/MenuView';
import MoneyView from './views/MoneyView';
import OrdersView from './views/OrdersView';

function OwnerShell() {
  const {
    owner,
    authChecking,
    unlocked,
    completeGoogleSignIn,
    connected,
    pendingCount,
    lowStockCount,
    settings,
    loading,
    newOrderToast,
    dismissOrderToast,
    notifPermission,
    pushSubscribed,
    requestNotifPermission,
  } = useOwner();
  const [tab, setTab] = useState('orders');

  if (authChecking) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-paper">
        <BucketLoader size={80} label="Checking session" />
      </div>
    );
  }

  if (!unlocked) {
    return <OwnerLoginScreen onSignedIn={completeGoogleSignIn} />;
  }

  const isOpen = settings ? Boolean(settings.manualKitchenOpen) : true;

  const navItems = [
    { key: 'orders', label: 'Orders', icon: ReceiptText, badge: pendingCount },
    { key: 'menu', label: 'Menu', icon: UtensilsCrossed },
    { key: 'inventory', label: 'Stock', icon: Package, badge: lowStockCount },
    { key: 'money', label: 'Money', icon: Wallet },
    { key: 'kitchen', label: 'Kitchen', icon: ChefHat },
  ];

  return (
    <div className="min-h-[100dvh] bg-paper text-ink">
      {/* Safe-area frosted header matching customer website */}
      <header className="pt-safe-header sticky top-0 z-40 border-b border-line/80 bg-paper/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-2xl items-center justify-between gap-2 px-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <img
              src="/logo.jpg"
              alt="Oishii Cloud Box"
              className="h-9 w-9 shrink-0 rounded-xl bg-[#fbf8f3] object-contain shadow-sm"
            />
            <div className="min-w-0 leading-none">
              <div className="truncate font-display text-[17px] font-extrabold tracking-tight text-ink">
                Oishii<span className="text-vermilion">.</span>{' '}
                <span className="text-xs font-semibold text-muted">Owner</span>
              </div>
              <div className="mt-0.5 flex items-center gap-1.5 text-[11px] font-medium text-muted">
                <span className="relative flex h-1.5 w-1.5 shrink-0">
                  {connected && (
                    <span className="animate-ping-soft absolute inline-flex h-full w-full rounded-full bg-matcha" />
                  )}
                  <span
                    className={`relative inline-flex h-1.5 w-1.5 rounded-full ${
                      connected ? 'bg-matcha' : 'bg-amber-500'
                    }`}
                  />
                </span>
                <span>{connected ? 'Live' : 'Reconnecting…'}</span>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span
              className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                isOpen
                  ? 'bg-matcha/15 text-matcha'
                  : 'bg-vermilion/15 text-vermilion'
              }`}
            >
              {isOpen ? 'Open' : 'Closed'}
            </span>
            {owner?.avatar ? (
              <img
                src={owner.avatar}
                alt={owner.name || 'Owner'}
                title={owner.email}
                className="h-8 w-8 rounded-full border border-line object-cover"
              />
            ) : null}
            <ThemeToggle className="h-8 w-8 border border-line bg-surface" />
          </div>
        </div>
      </header>

      {/* Live Incoming Order Toast */}
      {newOrderToast && (
        <div className="fixed inset-x-3 top-[calc(max(env(safe-area-inset-top),8px)+3.8rem)] z-50 mx-auto max-w-md animate-toast-down">
          <div
            onClick={() => {
              setTab('orders');
              dismissOrderToast();
            }}
            className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl bg-ink px-4 py-3 text-paper shadow-lift"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-vermilion text-white">
                <BellRing className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <div className="tabular-nums truncate text-sm font-bold">
                  New Order #{newOrderToast.id} · {formatINR(newOrderToast.total)}
                </div>
                <div className="truncate text-[11px] opacity-75">
                  {newOrderToast.customerName} · Tap to view &amp; accept
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                dismissOrderToast();
              }}
              className="rounded-full p-1 opacity-70 transition hover:bg-paper/10 hover:opacity-100"
              aria-label="Dismiss"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Optional Enable Notifications & Background Push Banner */}
      {notifPermission !== 'granted' && notifPermission !== 'unsupported' && (
        <div className="animate-fade-in mx-auto max-w-2xl px-4 pt-3">
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-amber-300/60 bg-amber-50/90 px-3.5 py-2.5 text-xs text-amber-950 dark:border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-200">
            <div className="flex items-center gap-2">
              <BellRing className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span className="font-medium">
                Enable alerts &amp; background push to hear new orders even when closed.
              </span>
            </div>
            <button
              type="button"
              onClick={requestNotifPermission}
              className="shrink-0 rounded-full bg-amber-600 px-3 py-1 text-[11px] font-bold text-white transition active:scale-95"
            >
              Enable
            </button>
          </div>
        </div>
      )}
      {notifPermission === 'granted' && !pushSubscribed && (
        <div className="animate-fade-in mx-auto max-w-2xl px-4 pt-3">
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-amber-300/60 bg-amber-50/90 px-3.5 py-2.5 text-xs text-amber-950 dark:border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-200">
            <div className="flex items-center gap-2">
              <BellRing className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span className="font-medium">
                Background push is not active yet. Check Alerts in Kitchen tab.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setTab('kitchen')}
              className="shrink-0 rounded-full bg-amber-600 px-3 py-1 text-[11px] font-bold text-white transition active:scale-95"
            >
              Setup
            </button>
          </div>
        </div>
      )}

      {loading && !settings ? (
        <div className="flex min-h-[60dvh] items-center justify-center">
          <BucketLoader size={80} label="Loading Oishii Owner" />
        </div>
      ) : (
        <main key={tab} className="mx-auto max-w-2xl animate-fade-up">
          {tab === 'orders' && <OrdersView />}
          {tab === 'menu' && <MenuView />}
          {tab === 'inventory' && <InventoryView />}
          {tab === 'money' && <MoneyView />}
          {tab === 'kitchen' && <KitchenView />}
        </main>
      )}

      {/* Safe-area bottom navigation matching website */}
      <nav className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-line/90 bg-paper/95 backdrop-blur-md">
        <div className="mx-auto grid h-16 max-w-2xl grid-cols-5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={`relative flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition active:scale-90 ${
                  active ? 'text-vermilion' : 'text-muted'
                }`}
              >
                <span className="relative">
                  <Icon className="h-5 w-5" strokeWidth={active ? 2.4 : 1.8} />
                  {item.badge > 0 && (
                    <span
                      key={item.badge}
                      className="animate-pop tabular-nums absolute -right-2.5 -top-1.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-vermilion px-1 text-[10px] font-bold leading-none text-white"
                    >
                      {item.badge}
                    </span>
                  )}
                </span>
                <span>{item.label}</span>
                {active && (
                  <span className="absolute top-0 h-[2.5px] w-8 rounded-full bg-vermilion" />
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

export default function App() {
  return (
    <OwnerProvider>
      <OwnerShell />
    </OwnerProvider>
  );
}
