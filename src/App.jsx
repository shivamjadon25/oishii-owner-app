import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import {
  BellRing,
  ChefHat,
  Package,
  ReceiptText,
  UtensilsCrossed,
  Wallet,
  X,
} from 'lucide-react';
import PinLockScreen from './components/PinLockScreen';
import { OwnerProvider, useOwner } from './context/OwnerContext';
import { formatINR } from './lib/format';
import InventoryView from './views/InventoryView';
import KitchenView from './views/KitchenView';
import MenuView from './views/MenuView';
import MoneyView from './views/MoneyView';
import OrdersView from './views/OrdersView';

function OwnerShell() {
  const {
    unlocked,
    unlock,
    connected,
    pendingCount,
    lowStockCount,
    settings,
    newOrderToast,
    dismissOrderToast,
    notifPermission,
    requestNotifPermission,
  } = useOwner();
  const [tab, setTab] = useState('orders');

  useEffect(() => {
    if (Capacitor.isNativePlatform()) {
      StatusBar.setOverlaysWebView({ overlay: false }).catch(() => {});
      StatusBar.setStyle({ style: Style.Light }).catch(() => {});
      StatusBar.setBackgroundColor({ color: '#FAF7F2' }).catch(() => {});
    }
  }, []);

  if (!unlocked) {
    return <PinLockScreen onUnlock={unlock} />;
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
      {/* Safe-area top bar (never overlaps Android/iOS notification bar) */}
      <header className="pt-safe-header sticky top-0 z-40 border-b border-line/80 bg-paper/95 backdrop-blur-md">
        <div className="flex h-14 items-center justify-between px-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <img
              src="/logo.jpg"
              alt="Oishii Cloud Box"
              className="h-9 w-9 shrink-0 rounded-xl bg-[#fbf8f3] object-contain shadow-sm"
            />
            <div className="min-w-0 leading-tight">
              <div className="truncate font-display text-base font-bold text-ink">
                Oishii Owner
              </div>
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    connected ? 'bg-matcha animate-pulse' : 'bg-amber-500'
                  }`}
                />
                <span>{connected ? 'Live' : 'Reconnecting…'}</span>
              </div>
            </div>
          </div>

          <span
            className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold ${
              isOpen ? 'bg-matcha/10 text-matcha' : 'bg-red-100 text-red-700'
            }`}
          >
            {isOpen ? 'Open' : 'Closed'}
          </span>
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
            className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-vermilion/40 bg-ink px-4 py-3 text-white shadow-2xl"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-vermilion text-white animate-pulse">
                <BellRing className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <div className="truncate text-sm font-bold">
                  New Order #{newOrderToast.id} · {formatINR(newOrderToast.total)}
                </div>
                <div className="truncate text-[11px] text-white/75">
                  {newOrderToast.customerName} — tap to view &amp; accept
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                dismissOrderToast();
              }}
              className="rounded-full p-1 text-white/70 hover:bg-white/10 hover:text-white"
              aria-label="Dismiss"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Optional Enable Notifications Banner */}
      {notifPermission !== 'granted' && notifPermission !== 'unsupported' && (
        <div className="mx-auto max-w-2xl px-4 pt-3 animate-fade-in">
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-amber-300/70 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950">
            <div className="flex items-center gap-2">
              <BellRing className="h-4 w-4 shrink-0 text-amber-700" />
              <span className="font-medium">
                Enable notifications to hear new orders immediately.
              </span>
            </div>
            <button
              type="button"
              onClick={requestNotifPermission}
              className="shrink-0 rounded-full bg-amber-700 px-3 py-1 text-[11px] font-bold text-white active:scale-95"
            >
              Allow
            </button>
          </div>
        </div>
      )}

      <main key={tab} className="mx-auto max-w-2xl animate-fade-up">
        {tab === 'orders' && <OrdersView />}
        {tab === 'menu' && <MenuView />}
        {tab === 'inventory' && <InventoryView />}
        {tab === 'money' && <MoneyView />}
        {tab === 'kitchen' && <KitchenView />}
      </main>

      {/* Safe-area bottom navigation */}
      <nav className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 backdrop-blur-md">
        <div className="mx-auto grid h-16 max-w-2xl grid-cols-5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={`relative flex flex-col items-center justify-center gap-1 text-[11px] font-bold transition ${
                  active ? 'text-vermilion' : 'text-muted'
                }`}
              >
                <span className="relative">
                  <Icon className="h-5 w-5" strokeWidth={active ? 2.4 : 1.9} />
                  {item.badge > 0 && (
                    <span className="animate-pop absolute -right-2.5 -top-1.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-vermilion px-1 text-[10px] font-bold leading-none text-white">
                      {item.badge}
                    </span>
                  )}
                </span>
                <span>{item.label}</span>
                {active && (
                  <span className="absolute top-0 h-[2px] w-10 rounded-full bg-vermilion" />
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
