import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import { ChefHat, Package, ReceiptText, UtensilsCrossed } from 'lucide-react';
import PinLockScreen from './components/PinLockScreen';
import { OwnerProvider, useOwner } from './context/OwnerContext';
import InventoryView from './views/InventoryView';
import KitchenView from './views/KitchenView';
import MenuView from './views/MenuView';
import OrdersView from './views/OrdersView';

function OwnerShell() {
  const { unlocked, unlock, connected, pendingCount, lowStockCount, settings } =
    useOwner();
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

      <main className="mx-auto max-w-2xl">
        {tab === 'orders' && <OrdersView />}
        {tab === 'menu' && <MenuView />}
        {tab === 'inventory' && <InventoryView />}
        {tab === 'kitchen' && <KitchenView />}
      </main>

      {/* Safe-area bottom navigation */}
      <nav className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 backdrop-blur-md">
        <div className="mx-auto grid h-16 max-w-2xl grid-cols-4">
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
                    <span className="absolute -right-2.5 -top-1.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-vermilion px-1 text-[10px] font-bold leading-none text-white">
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
