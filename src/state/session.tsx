import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { setSignedOutListener, store } from '../api/client';
import { shop } from '../api/shop';
import type { Subscription, User } from '../api/types';

type Session = {
  user: User | null;
  /** 0 for guests (the catalog endpoints accept it). */
  userId: number;
  signedIn: boolean;
  signIn: (user: User, token: string) => void;
  signOut: (callServer?: boolean) => Promise<void>;
  setUser: (u: User) => void;
  cartCount: number;
  refreshCart: () => Promise<void>;
  subscription: Subscription | null;
  refreshTariff: () => Promise<void>;
  /** Shown once after the server ended the session (token no longer valid, blocked, deleted). */
  notice: string | null;
  clearNotice: () => void;
};

const SessionContext = createContext<Session>(null as unknown as Session);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<User | null>(() => (store.token ? (store.user as User | null) : null));
  const [cartCount, setCartCount] = useState(0);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const userRef = useRef(user);
  userRef.current = user;

  const clearLocal = useCallback(() => {
    store.token = '';
    store.user = null;
    setUserState(null);
    setCartCount(0);
    setSubscription(null);
    try { sessionStorage.removeItem('nm_ticks'); } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    setSignedOutListener((code, message) => {
      if (!userRef.current) return;
      clearLocal();
      setNotice(code === '157' || code === '158' ? message ?? 'signedOutMsg' : 'signedOutMsg');
    });
  }, [clearLocal]);

  const setUser = useCallback((u: User) => { store.user = u; setUserState(u); }, []);

  const signIn = useCallback((u: User, token: string) => {
    store.token = token;
    if (u.device_token) store.device = u.device_token;
    setUser(u);
  }, [setUser]);

  const signOut = useCallback(async (callServer = true) => {
    if (callServer && store.token) await shop.logout();
    clearLocal();
  }, [clearLocal]);

  const refreshCart = useCallback(async () => {
    const u = userRef.current;
    if (!u) { setCartCount(0); return; }
    const r = await shop.cart(u.id);
    if (r.ok) setCartCount((r.data ?? []).length);
  }, []);

  const refreshTariff = useCallback(async () => {
    const u = userRef.current;
    if (!u) { setSubscription(null); return; }
    const r = await shop.activeSubscription(u.id);
    setSubscription(r.ok && r.data && (r.data.subscriptionStatus ?? '').toUpperCase() === 'ACTIVE' ? r.data : null);
  }, []);

  // A signed-in browser refreshes the account, cart and tariff when the site opens.
  useEffect(() => {
    if (!user) return;
    shop.userInfo().then((r) => { if (r.ok && r.data) setUser({ ...r.data, id: r.data.id ?? user.id }); });
    refreshCart();
    refreshTariff();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const value = useMemo<Session>(() => ({
    user, userId: user?.id ?? 0, signedIn: !!user, signIn, signOut, setUser,
    cartCount, refreshCart, subscription, refreshTariff, notice, clearNotice: () => setNotice(null),
  }), [user, signIn, signOut, setUser, cartCount, refreshCart, subscription, refreshTariff, notice]);

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export const useSession = () => useContext(SessionContext);

/** Cart ticks are kept for the browser tab session, like the app keeps them for the app session. Items start unticked. */
export const ticks = {
  get(): Set<number> {
    try { return new Set(JSON.parse(sessionStorage.getItem('nm_ticks') ?? '[]')); } catch { return new Set(); }
  },
  set(ids: Set<number>) {
    try { sessionStorage.setItem('nm_ticks', JSON.stringify([...ids])); } catch { /* ignore */ }
  },
};

/** Lines handed from the cart (or "Hozir sotib olish") to the checkout page. */
export type CheckoutLine = { productId: number; name: string; image?: string; quantity: number; price: number };
export const checkoutDraft = {
  get(): { lines: CheckoutLine[]; subscriptionId?: number } | null {
    try { return JSON.parse(sessionStorage.getItem('nm_checkout') ?? 'null'); } catch { return null; }
  },
  set(v: { lines: CheckoutLine[]; subscriptionId?: number } | null) {
    try { if (v) sessionStorage.setItem('nm_checkout', JSON.stringify(v)); else sessionStorage.removeItem('nm_checkout'); } catch { /* ignore */ }
  },
};
