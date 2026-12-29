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
  removeEarning as apiRemoveEarning,
  removeExpense as apiRemoveExpense,
  removeInventory as apiRemoveInventory,
  removeLoanParty as apiRemoveLoanParty,
  removeLoanTransaction as apiRemoveLoanTransaction,
  updateDish as apiUpdateDish,
  updateInventory as apiUpdateInventory,
  updateLoanParty as apiUpdateLoanParty,
  updateOrder as apiUpdateOrder,
  updateSettings as apiUpdateSettings,
} from '../lib/api';
import {
  checkNotificationPermission,
  requestOrderNotificationPermission,
  sendNewOrderNotification,
} from '../lib/notifications';
import { getSocket } from '../lib/socket';
import { playOrderChime } from '../lib/sound';

const OwnerContext = createContext(null);
const UNLOCK_KEY = 'oishii_owner_unlocked_v1';

export function OwnerProvider({ children }) {
  const [unlocked, setUnlocked] = useState(() => {
    try {
      return localStorage.getItem(UNLOCK_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const [dishes, setDishes] = useState([]);
  const [orders, setOrders] = useState([]);
  const [settings, setSettings] = useState(null);
  const [earnings, setEarnings] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [loanParties, setLoanParties] = useState([]);
  const [loanTransactions, setLoanTransactions] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState('');
  const [newOrderToast, setNewOrderToast] = useState(null);
  const [notifPermission, setNotifPermission] = useState('default');

  const seenPendingRef = useRef(new Set());
  const initializedRef = useRef(false);
  const toastTimerRef = useRef(null);

  const dismissOrderToast = useCallback(() => {
    setNewOrderToast(null);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
  }, []);

  const requestNotifPermission = useCallback(async () => {
    const result = await requestOrderNotificationPermission();
    setNotifPermission(result);
    return result;
  }, []);

  useEffect(() => {
    checkNotificationPermission().then((state) => {
      setNotifPermission(state);
    });
  }, []);

  // Automatically ask for notification permission once unlocked
  useEffect(() => {
    if (!unlocked) return;
    requestNotifPermission();
  }, [unlocked, requestNotifPermission]);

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
        if (!silent) setError(err.message || 'Could not reach server.');
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [checkNewPendingOrders]
  );

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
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
  }, [loadAll, checkNewPendingOrders]);

  // Background sync every 12s while visible so orders never stall
  useEffect(() => {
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
  }, [loadAll]);

  const unlock = useCallback(() => {
    setUnlocked(true);
    try {
      localStorage.setItem(UNLOCK_KEY, 'true');
    } catch {
      // ignore
    }
  }, []);

  const lock = useCallback(() => {
    setUnlocked(false);
    try {
      localStorage.removeItem(UNLOCK_KEY);
    } catch {
      // ignore
    }
  }, []);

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
    unlocked,
    unlock,
    lock,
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
    requestNotifPermission,
    reload: () => loadAll({ silent: false }),
    createDish: apiCreateDish,
    updateDish: apiUpdateDish,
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
