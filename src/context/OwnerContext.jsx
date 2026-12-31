import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  addEarning as apiAddEarning,
  addExpense as apiAddExpense,
  addLoanTransaction as apiAddLoanTransaction,
  createDish as apiCreateDish,
  createInventory as apiCreateInventory,
  createLoanParty as apiCreateLoanParty,
  fetchBootstrap,
  fetchOwnerMe,
  getOwnerToken,
  removeDish as apiRemoveDish,
  removeEarning as apiRemoveEarning,
  removeExpense as apiRemoveExpense,
  removeInventory as apiRemoveInventory,
  removeLoanParty as apiRemoveLoanParty,
  removeLoanTransaction as apiRemoveLoanTransaction,
  sendTestPush as apiSendTestPush,
  setOwnerToken,
  updateDish as apiUpdateDish,
  updateInventory as apiUpdateInventory,
  updateLoanParty as apiUpdateLoanParty,
  updateOrder as apiUpdateOrder,
  updateSettings as apiUpdateSettings,
} from '../lib/api';
import {
  checkNotificationPermission,
  ensureWebPushSubscription,
  isWebPushSupported,
  registerOwnerServiceWorker,
  removeWebPushSubscription,
  requestOrderNotificationPermission,
  sendNewOrderNotification,
} from '../lib/notifications';
import { getSocket } from '../lib/socket';
import { playOrderChime, unlockOrderAudio } from '../lib/sound';

const OwnerContext = createContext(null);

export function OwnerProvider({ children }) {
  const [owner, setOwner] = useState(null);
  const [authChecking, setAuthChecking] = useState(() => Boolean(getOwnerToken()));
  const [pushConfigured, setPushConfigured] = useState(false);
  const [pushSubscribed, setPushSubscribed] = useState(false);
  const [pushError, setPushError] = useState('');

  const [dishes, setDishes] = useState([]);
  const [orders, setOrders] = useState([]);
  const [settings, setSettings] = useState(null);
  const [earnings, setEarnings] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [loanParties, setLoanParties] = useState([]);
  const [loanTransactions, setLoanTransactions] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState('');
  const [newOrderToast, setNewOrderToast] = useState(null);
  const [notifPermission, setNotifPermission] = useState('default');

  const seenPendingRef = useRef(new Set());
  const initializedRef = useRef(false);
  const toastTimerRef = useRef(null);

  const unlocked = Boolean(owner);

  const dismissOrderToast = useCallback(() => {
    setNewOrderToast(null);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
  }, []);

  const signOut = useCallback(async () => {
    await removeWebPushSubscription();
    setOwnerToken('');
    setOwner(null);
    setPushSubscribed(false);
    setPushError('');
    setDishes([]);
    setOrders([]);
    setSettings(null);
    setEarnings([]);
    setExpenses([]);
    setLoanParties([]);
    setLoanTransactions([]);
    setInventory([]);
    initializedRef.current = false;
    seenPendingRef.current = new Set();
  }, []);

  const completeGoogleSignIn = useCallback((token, nextOwner, isPushConfigured) => {
    setOwnerToken(token);
    setOwner(nextOwner);
    setPushConfigured(Boolean(isPushConfigured));
    setAuthChecking(false);
  }, []);

  // Restore session on startup
  useEffect(() => {
    const token = getOwnerToken();
    if (!token) {
      setAuthChecking(false);
      return;
    }
    let cancelled = false;
    fetchOwnerMe()
      .then((data) => {
        if (cancelled) return;
        setOwner(data.owner);
        setPushConfigured(Boolean(data.pushConfigured));
      })
      .catch(() => {
        if (cancelled) return;
        setOwnerToken('');
        setOwner(null);
      })
      .finally(() => {
        if (!cancelled) setAuthChecking(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Unlock browser Web Audio on first user gesture
  useEffect(() => {
    const unlock = () => {
      unlockOrderAudio();
    };
    window.addEventListener('pointerdown', unlock, { once: true, passive: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  // Register Service Worker early on web
  useEffect(() => {
    registerOwnerServiceWorker();
    checkNotificationPermission().then((state) => {
      setNotifPermission(state);
    });
  }, []);

  const syncPushSubscription = useCallback(async () => {
    if (!isWebPushSupported()) {
      setPushSubscribed(false);
      return { ok: false, reason: 'unsupported' };
    }
    setPushError('');
    const result = await ensureWebPushSubscription();
    if (result.ok) {
      setPushSubscribed(true);
    } else {
      setPushSubscribed(false);
      if (result.reason === 'vapid_missing') {
        setPushError('Server VAPID keys not configured yet.');
      } else if (result.reason === 'error') {
        setPushError(result.error || 'Could not enable background push.');
      }
    }
    return result;
  }, []);

  const requestNotifPermission = useCallback(async () => {
    unlockOrderAudio();
    const result = await requestOrderNotificationPermission();
    setNotifPermission(result);
    if (result === 'granted') {
      await syncPushSubscription();
    }
    return result;
  }, [syncPushSubscription]);

  // Keep Web Push subscription synced whenever owner signs in and permission is granted
  useEffect(() => {
    if (!unlocked) return;
    checkNotificationPermission().then((state) => {
      setNotifPermission(state);
      if (state === 'granted') {
        syncPushSubscription();
      }
    });
  }, [unlocked, syncPushSubscription]);

  const sendTestNotification = useCallback(async () => {
    unlockOrderAudio();
    playOrderChime();
    if (notifPermission !== 'granted') {
      await requestNotifPermission();
    }
    return apiSendTestPush();
  }, [notifPermission, requestNotifPermission]);

  const checkNewPendingOrders = useCallback((nextOrders) => {
    if (!Array.isArray(nextOrders)) return;
    const pendingList = nextOrders.filter((o) => o.status === 'pending');
    const currentPending = new Set(pendingList.map((o) => o.id));
    if (initializedRef.current) {
      const brandNew = pendingList.filter((o) => !seenPendingRef.current.has(o.id));
      if (brandNew.length > 0) {
        playOrderChime();
        const latest = brandNew[0];
        sendNewOrderNotification(latest);
        setNewOrderToast(latest);
        if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
        toastTimerRef.current = window.setTimeout(() => {
          setNewOrderToast(null);
        }, 7000);
      }
    }
    seenPendingRef.current = currentPending;
    initializedRef.current = true;
  }, []);

  const loadAll = useCallback(
    async ({ silent = false } = {}) => {
      if (!getOwnerToken()) return;
      if (!silent) setLoading(true);
      setError('');
      try {
        const data = await fetchBootstrap();
        setDishes(data.dishes || []);
        setOrders(data.orders || []);
        setSettings(data.settings || null);
        setEarnings(data.earnings || []);
        setExpenses(data.expenses || []);
        setLoanParties(data.loanParties || []);
        setLoanTransactions(data.loanTransactions || []);
        setInventory(data.inventory || []);
        checkNewPendingOrders(data.orders || []);
      } catch (err) {
        if (err?.status === 401 || err?.status === 403) {
          setOwnerToken('');
          setOwner(null);
          return;
        }
        if (!silent) setError(err.message || 'Could not reach server.');
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [checkNewPendingOrders]
  );

  // Load data once signed in
  useEffect(() => {
    if (!unlocked) return;
    loadAll();
  }, [unlocked, loadAll]);

  // Listen for Service Worker push messages while tab is open
  useEffect(() => {
    if (!unlocked || !('serviceWorker' in navigator)) return;
    const onSwMessage = (event) => {
      if (event?.data?.type === 'PUSH_ORDER_RECEIVED') {
        playOrderChime();
        loadAll({ silent: true });
      }
    };
    navigator.serviceWorker.addEventListener('message', onSwMessage);
    return () => {
      navigator.serviceWorker.removeEventListener('message', onSwMessage);
    };
  }, [unlocked, loadAll]);

  useEffect(() => {
    if (!unlocked) return;
    const socket = getSocket();

    const onConnect = () => {
      setConnected(true);
      loadAll({ silent: true });
    };
    const onDisconnect = () => setConnected(false);
    const onOrders = (next) => {
      if (Array.isArray(next)) {
        setOrders(next);
        checkNewPendingOrders(next);
      }
    };
    const onDishes = (next) => Array.isArray(next) && setDishes(next);
    const onSettings = (next) => next && setSettings(next);
    const onEarnings = (next) => Array.isArray(next) && setEarnings(next);
    const onExpenses = (next) => Array.isArray(next) && setExpenses(next);
    const onLoans = (payload) => {
      if (payload && typeof payload === 'object') {
        if (Array.isArray(payload.parties)) setLoanParties(payload.parties);
        if (Array.isArray(payload.transactions)) setLoanTransactions(payload.transactions);
      }
    };
    const onInventory = (next) => Array.isArray(next) && setInventory(next);

    setConnected(socket.connected);
    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('orders:updated', onOrders);
    socket.on('dishes:updated', onDishes);
    socket.on('settings:updated', onSettings);
    socket.on('earnings:updated', onEarnings);
    socket.on('expenses:updated', onExpenses);
    socket.on('loans:updated', onLoans);
    socket.on('inventory:updated', onInventory);

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('orders:updated', onOrders);
      socket.off('dishes:updated', onDishes);
      socket.off('settings:updated', onSettings);
      socket.off('earnings:updated', onEarnings);
      socket.off('expenses:updated', onExpenses);
      socket.off('loans:updated', onLoans);
      socket.off('inventory:updated', onInventory);
    };
  }, [unlocked, loadAll, checkNewPendingOrders]);

  // Background sync every 12s while visible so orders never stall
  useEffect(() => {
    if (!unlocked) return;
    const sync = () => {
      if (document.visibilityState === 'visible') {
        loadAll({ silent: true });
      }
    };
    window.addEventListener('focus', sync);
    document.addEventListener('visibilitychange', sync);
    const t = window.setInterval(sync, 12000);
    return () => {
      window.removeEventListener('focus', sync);
      document.removeEventListener('visibilitychange', sync);
      window.clearInterval(t);
    };
  }, [unlocked, loadAll]);

  const pendingCount = useMemo(
    () => orders.filter((o) => o.status === 'pending').length,
    [orders]
  );

  const activeCount = useMemo(
    () =>
      orders.filter((o) =>
        ['accepted', 'preparing', 'out_for_delivery'].includes(o.status)
      ).length,
    [orders]
  );

  const lowStockCount = useMemo(
    () => inventory.filter((i) => Number(i.stock) <= Number(i.parLevel || 0)).length,
    [inventory]
  );

  const value = {
    owner,
    authChecking,
    unlocked,
    completeGoogleSignIn,
    signOut,
    lock: signOut,
    dishes,
    orders,
    settings,
    earnings,
    expenses,
    loanParties,
    loanTransactions,
    inventory,
    lowStockCount,
    loading,
    connected,
    error,
    pendingCount,
    activeCount,
    newOrderToast,
    dismissOrderToast,
    notifPermission,
    pushConfigured,
    pushSubscribed,
    pushError,
    requestNotifPermission,
    syncPushSubscription,
    sendTestNotification,
    reload: () => loadAll({ silent: false }),
    createDish: apiCreateDish,
    updateDish: apiUpdateDish,
    removeDish: apiRemoveDish,
    updateOrder: apiUpdateOrder,
    updateSettings: apiUpdateSettings,
    addEarning: apiAddEarning,
    removeEarning: apiRemoveEarning,
    addExpense: apiAddExpense,
    removeExpense: apiRemoveExpense,
    createLoanParty: apiCreateLoanParty,
    updateLoanParty: apiUpdateLoanParty,
    removeLoanParty: apiRemoveLoanParty,
    addLoanTransaction: apiAddLoanTransaction,
    removeLoanTransaction: apiRemoveLoanTransaction,
    createInventory: apiCreateInventory,
    updateInventory: apiUpdateInventory,
    removeInventory: apiRemoveInventory,
  };

  return <OwnerContext.Provider value={value}>{children}</OwnerContext.Provider>;
}

export function useOwner() {
  const ctx = useContext(OwnerContext);
  if (!ctx) throw new Error('useOwner must be used inside OwnerProvider');
  return ctx;
}
