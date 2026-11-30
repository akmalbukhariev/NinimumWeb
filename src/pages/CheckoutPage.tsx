import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { shop } from '../api/shop';
import type { CreateOrderRequest, Quote } from '../api/types';
import { lazy, Suspense } from 'react';
import { inArea, type Picked } from '../components/area';
const MapPicker = lazy(() => import('../components/MapPicker'));
import { IconPin } from '../components/Icons';
import { Spinner } from '../components/ui';
import { money, useT } from '../i18n';
import { checkoutDraft, useSession, type CheckoutLine } from '../state/session';
import { SignInNeeded } from './CartPage';

/**
 * Rasmiylashtirish, same steps as the app: server quote → price check → stock check per product →
 * Shahrisabz address check → create order → Payme link (the browser goes to Payme and comes back to /payment/order/<id>).
 */
export function CheckoutPage() {
  const { t } = useT();
  const { signedIn, user, userId } = useSession();
  const [draft] = useState(() => checkoutDraft.get());
  const [lines, setLines] = useState<CheckoutLine[]>(draft?.lines ?? []);
  const [address, setAddress] = useState<Picked | null>(() =>
    user?.address && user.location_latitude != null && user.location_longitude != null
      ? { address: user.address, latitude: user.location_latitude, longitude: user.location_longitude }
      : null,
  );
  const [picking, setPicking] = useState(false);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const request = (total = 0, quoted?: number): CreateOrderRequest => ({
    userId,
    deliveryAddress: (address?.address ?? '').trim(),
    deliveryLatitude: address?.latitude,
    deliveryLongitude: address?.longitude,
    totalPrice: total,
    quotedTotal: quoted,
    tariffSubscriptionId: draft?.subscriptionId,
    deliveryMethod: 'COURIER',
    products: lines.map((l) => ({ productId: l.productId, price: l.price, quantity: l.quantity })),
  });

  /** Today's prices from the server, written into the lines. */
  const refreshQuote = async (current = lines) => {
    const r = await shop.quote({ ...request(), products: current.map((l) => ({ productId: l.productId, price: l.price, quantity: l.quantity })) });
    const q = r.data;
    if (!r.ok || !q || q.total <= 0 || q.products.length !== current.length) {
      setError(r.message || t('OrderCouldNotBeCreated'));
      return null;
    }
    const priced = current.map((l, i) => ({ ...l, price: q.products[i].price }));
    setLines(priced);
    setQuote(q);
    setError(null);
    return { q, priced };
  };

  useEffect(() => { document.title = `${t('checkoutTitle')} — Ninimum`; if (signedIn && lines.length) refreshQuote(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [signedIn]);
  useEffect(() => {
    if (!address && user?.address && user.location_latitude != null && user.location_longitude != null) {
      setAddress({ address: user.address, latitude: user.location_latitude, longitude: user.location_longitude });
    }
  }, [user, address]);

  if (!signedIn) return <SignInNeeded text={t('signInToBuy')} />;
  if (!draft || lines.length === 0) {
    return <div className="container empty"><h3>{t('checkoutEmpty')}</h3><Link className="btn" to="/cart">{t('backToCart')}</Link></div>;
  }

  const shown = lines.reduce((s, l) => s + l.price * l.quantity, 0);
  const pieces = lines.reduce((s, l) => s + l.quantity, 0);

  const place = async () => {
    setBusy(true);
    setError(null);
    try {
      const before = shown;
      const res = await refreshQuote();
      if (!res) return;
      if (res.q.total !== before) { setError(t('CheckoutPriceChanged')); return; }
      for (const line of res.priced) {
        const d = await shop.product(userId, line.productId);
        const stock = d.data?.stock_quantity;
        if (!d.ok || stock == null) { setError(t('stockCheckFailed')); return; }
        if (stock === 0) { setError(`${line.name}: ${t('CheckoutOutOfStock')}`); return; }
        if (line.quantity > stock) { setError(`${line.name}: ${t('CheckoutInsufficientStock', stock)}`); return; }
      }
      if (!address || !address.address.trim() || !inArea(address.latitude, address.longitude)) { setError(t('PleaseSelectADeliveryAddress')); return; }
      const created = await shop.createOrder({ ...request(res.q.total, res.q.total), products: res.priced.map((l) => ({ productId: l.productId, price: l.price, quantity: l.quantity })) });
      const orderId = created.data;
      if (!created.ok || !orderId || orderId <= 0) { setError(created.message || t('OrderCouldNotBeCreated')); return; }
      const link = await shop.paymeCheckout(orderId);
      const url = link.data?.payment_url;
      if (!link.ok || !url) {
        await shop.cancelUnpaidOrder(userId, orderId, 'Payme havolasi olinmadi (web)');
        setError(link.message || t('CouldNotGetThePaymePaymentURL'));
        return;
      }
      checkoutDraft.set(null);
      window.location.assign(url);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container">
      <h1 className="page-title">{t('checkoutTitle')}</h1>
      <div className="two-col">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <section className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h3>{t('deliveryAddress')}</h3>
            <div className="address-box">
              <div style={{ display: 'flex', gap: 10 }}>
                <span style={{ color: 'var(--red)', marginTop: 2 }}><IconPin /></span>
                <span style={{ color: 'var(--ink)', fontWeight: 600 }}>{address?.address || t('PleaseSelectADeliveryAddress')}</span>
              </div>
              <button className="link" onClick={() => setPicking(true)}>{address ? t('change') : t('chooseOnMap')}</button>
            </div>
            {address && !inArea(address.latitude, address.longitude) && <div className="alert">{t('addressOutside')}</div>}
            <div className="option"><span style={{ fontWeight: 700, color: 'var(--ink)' }}>{t('courierFree')}</span></div>
          </section>

          <section className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h3>{t('itemsCount', pieces)}</h3>
            <div className="mini-lines">
              {lines.map((l) => (
                <div key={l.productId} className="mini-line">
                  {l.image ? <img src={l.image} alt="" /> : <span />}
                  <div><div style={{ color: 'var(--ink)' }}>{l.name}</div><div className="muted">{l.quantity} × {money(l.price, t)}</div></div>
                  <b>{money(l.price * l.quantity, t)}</b>
                </div>
              ))}
            </div>
          </section>

          <section className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h3>{t('paymentMethod')}</h3>
            <div className="option">
              <span className="logo-pay">Payme</span>
              <div><div style={{ fontWeight: 700, color: 'var(--ink)' }}>{t('paymePay')}</div><div className="muted" style={{ fontSize: 13 }}>{t('paymeHint')}</div></div>
            </div>
          </section>
        </div>

        <aside className="panel summary">
          <h3>{t('yourOrder')}</h3>
          {!quote && !error ? <Spinner /> : (
            <>
              <div className="row"><span>{t('itemsCount', pieces)}</span><span>{money(quote?.subtotal ?? shown, t)}</span></div>
              {(quote?.discount ?? 0) > 0 && <div className="row save"><span>{t('saving')}</span><span>−{money(quote!.discount, t)}</span></div>}
              <div className="row"><span>{t('delivery')}</span><span className="save">{t('free')}</span></div>
              <div className="row total"><span>{t('total')}</span><span>{money(quote?.total ?? shown, t)}</span></div>
            </>
          )}
          {error && <div className="alert">{error}</div>}
          <button className="btn block" disabled={busy || !quote || !address} onClick={place}>{busy ? t('placing') : t('placeOrder')}</button>
          <span className="muted" style={{ fontSize: 12 }}>{t('paymeHint')}</span>
        </aside>
      </div>
      {picking && (
        <Suspense fallback={null}><MapPicker
          initial={address ?? undefined}
          onClose={() => setPicking(false)}
          onPick={(p) => { setAddress(p); setPicking(false); }}
        /></Suspense>
      )}
    </div>
  );
}
