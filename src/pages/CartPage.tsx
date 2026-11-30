import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { shop } from '../api/shop';
import { firstImage, priceOf, tariffPriceOf, type Product } from '../api/types';
import { IconTrash } from '../components/Icons';
import { Qty, Spinner, useToast } from '../components/ui';
import { money, useT } from '../i18n';
import { checkoutDraft, ticks, useSession } from '../state/session';

const idOf = (p: Product) => p.cart_id ?? p.id;

export function SignInNeeded({ text }: { text: string }) {
  const { t } = useT();
  return (
    <div className="container empty">
      <h3>{text}</h3>
      <Link className="btn" to={`/login?next=${encodeURIComponent(location.pathname)}`}>{t('signIn')}</Link>
    </div>
  );
}

export function CartPage() {
  const { t } = useT();
  const { signedIn, userId, subscription, refreshCart, refreshTariff } = useSession();
  const navigate = useNavigate();
  const toast = useToast();
  const [items, setItems] = useState<Product[] | null>(null);
  const [qty, setQty] = useState<Record<number, number>>({});
  const [ticked, setTicked] = useState<Set<number>>(() => ticks.get());

  const load = async () => {
    const r = await shop.cart(userId);
    if (!r.ok) { setItems((old) => old ?? []); toast(r.message || t('errorNetwork')); return; }
    const list = r.data ?? [];
    setItems(list);
    setQty((old) => {
      const next: Record<number, number> = {};
      list.forEach((p) => { next[idOf(p)] = old[idOf(p)] ?? Math.max(1, p.quantity ?? 1); });
      return next;
    });
    refreshCart();
  };
  useEffect(() => { document.title = `${t('cart')} — Ninimum`; if (signedIn) { load(); refreshTariff(); } /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [signedIn, userId]);
  useEffect(() => { ticks.set(ticked); }, [ticked]);

  if (!signedIn) return <SignInNeeded text={t('signInToBuy')} />;
  if (!items) return <div className="container"><Spinner /></div>;
  if (items.length === 0) {
    return (
      <div className="container empty">
        <h3>{t('cartEmpty')}</h3>
        <p>{t('cartEmptyHint')}</p>
        <Link className="btn" to="/">{t('toShopping')}</Link>
      </div>
    );
  }

  const hasTariff = !!subscription;
  const q = (p: Product) => qty[idOf(p)] ?? 1;
  const tariffPrice = (p: Product) => (tariffPriceOf(p) > 0 ? tariffPriceOf(p) : priceOf(p));
  const payPrice = (p: Product) => (hasTariff ? tariffPrice(p) : priceOf(p));
  const selected = items.filter((p) => ticked.has(idOf(p)));
  const pieces = selected.reduce((s, p) => s + q(p), 0);
  const regular = selected.reduce((s, p) => s + priceOf(p) * q(p), 0);
  const tariffTotal = selected.reduce((s, p) => s + tariffPrice(p) * q(p), 0);
  const total = selected.reduce((s, p) => s + payPrice(p) * q(p), 0);
  const allTicked = items.length > 0 && items.every((p) => ticked.has(idOf(p)));

  const tick = (p: Product, on: boolean) => setTicked((old) => { const n = new Set(old); if (on) n.add(idOf(p)); else n.delete(idOf(p)); return n; });
  const remove = async (list: Product[]) => {
    for (const p of list) await shop.removeFromCart(userId, idOf(p));
    setTicked((old) => { const n = new Set(old); list.forEach((p) => n.delete(idOf(p))); return n; });
    load();
  };
  const checkout = () => {
    if (selected.length === 0) return;
    checkoutDraft.set({
      lines: selected.map((p) => ({ productId: p.id, name: p.name ?? '', image: firstImage(p), quantity: q(p), price: payPrice(p) })),
      subscriptionId: hasTariff ? subscription!.subscriptionId : undefined,
    });
    navigate('/checkout');
  };

  return (
    <div className="container">
      <h1 className="page-title">{t('cart')} <span className="muted" style={{ fontSize: 18 }}>{items.length}</span></h1>
      <div className="two-col">
        <div className="panel">
          <div className="select-bar">
            <label><input type="checkbox" className="check" checked={allTicked} onChange={() => setTicked(allTicked ? new Set() : new Set(items.map(idOf)))} /> {t('selectAll')}</label>
            {selected.length > 0 && <button className="link" onClick={() => remove(selected)}>{t('deleteSelected')}</button>}
          </div>
          {items.map((p) => {
            const stock = p.stock_quantity ?? 0;
            const out = stock <= 0;
            return (
              <div key={idOf(p)} className="cart-row">
                <input type="checkbox" className="check" checked={ticked.has(idOf(p))} disabled={out} onChange={(e) => tick(p, e.target.checked)} style={{ marginTop: 4 }} />
                <Link to={`/product/${p.id}`}>{firstImage(p) && <img src={firstImage(p)} alt="" />}</Link>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0 }}>
                  <Link to={`/product/${p.id}`} className="name">{p.name}</Link>
                  <span className="muted" style={{ fontSize: 13 }}>{money(payPrice(p), t)} / {t('pieces')}</span>
                  {out ? <span className="stock out">{t('outOfStock')}</span> : stock < 10 && <span className="muted" style={{ fontSize: 13 }}>{t('inStock', stock)}</span>}
                </div>
                <div className="right">
                  <span className="p">{money(payPrice(p) * q(p), t)}</span>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    {!out && <Qty small value={Math.min(q(p), Math.max(stock, 1))} max={stock} onChange={(v) => setQty((o) => ({ ...o, [idOf(p)]: v }))} />}
                    <button className="icon-btn" onClick={() => remove([p])} aria-label={t('Delete')}><IconTrash /></button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        <aside className="panel summary">
          <h3>{t('yourOrder')}</h3>
          {selected.length === 0 ? (
            <p className="muted" style={{ margin: 0 }}>{t('selectProducts')}</p>
          ) : (
            <>
              <div className="row"><span>{t('itemsCount', pieces)}</span><span className={hasTariff && tariffTotal < regular ? 'strike' : ''}>{money(regular, t)}</span></div>
              {hasTariff && tariffTotal < regular && <div className="row"><span>{t('withTariff')} ({subscription!.tariffName})</span><span>{money(tariffTotal, t)}</span></div>}
              {hasTariff && regular - tariffTotal > 0 && <div className="row save"><span>{t('saving')}</span><span>−{money(regular - tariffTotal, t)}</span></div>}
              <div className="row"><span>{t('delivery')}</span><span className="save">{t('free')}</span></div>
              <div className="row total"><span>{t('total')}</span><span>{money(total, t)}</span></div>
            </>
          )}
          <button className="btn block" disabled={selected.length === 0} onClick={checkout}>{t('checkout')}</button>
        </aside>
      </div>
    </div>
  );
}
