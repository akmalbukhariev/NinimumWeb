import { baseName } from './variants';
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { shop } from '../api/shop';
import { firstImage, flag, priceOf, tariffPriceOf, type Product } from '../api/types';
import { money, useT } from '../i18n';
import { useSession } from '../state/session';
import { IconHeart, Star } from './Icons';
import { useToast } from './ui';

/** Sends a guest to the sign-in page and back here afterwards. */
export function useRequireLogin() {
  const { signedIn } = useSession();
  const navigate = useNavigate();
  const location = useLocation();
  return () => {
    if (signedIn) return true;
    navigate(`/login?next=${encodeURIComponent(location.pathname + location.search)}`);
    return false;
  };
}

/** "Savatchaga": adds on the server (the same product again adds to its quantity), updates the badge. */
export function useAddToCart() {
  const { userId, refreshCart } = useSession();
  const requireLogin = useRequireLogin();
  const toast = useToast();
  const { t } = useT();
  return async (product: Product, quantity = 1) => {
    if (!requireLogin()) return false;
    const r = await shop.addToCart(userId, product.id, quantity);
    if (!r.ok) { toast(r.message || t('errorGeneric')); return false; }
    await refreshCart();
    toast({ text: t('added'), link: { to: '/cart', label: t('goToCart') } });
    return true;
  };
}

export function useFavorite(product: Product) {
  const { userId } = useSession();
  const requireLogin = useRequireLogin();
  const [liked, setLiked] = useState(flag(product.liked));
  const toggle = async () => {
    if (!requireLogin()) return;
    const next = !liked;
    setLiked(next);
    const r = next ? await shop.addFavorite(userId, product.id) : await shop.removeFavorite(userId, product.id);
    if (!r.ok) setLiked(!next);
  };
  return { liked, toggle };
}

export function ProductCard({ product, onUnliked }: { product: Product; onUnliked?: () => void }) {
  const { t } = useT();
  const add = useAddToCart();
  const { liked, toggle } = useFavorite(product);
  const [busy, setBusy] = useState(false);
  const price = priceOf(product);
  const tariff = tariffPriceOf(product);
  const out = (product.stock_quantity ?? 1) <= 0;
  const img = firstImage(product);

  return (
    <div className="card">
      <div className="img">
        <Link to={`/product/${product.id}`} style={{ display: 'block', width: '100%', height: '100%' }}>
          {img ? <img src={img} alt={product.name ?? ''} loading="lazy" /> : null}
        </Link>
        {out && <span className="sold">{t('outOfStock')}</span>}
        <button
          className={`fav${liked ? ' on' : ''}`}
          onClick={async () => { const was = liked; await toggle(); if (was) onUnliked?.(); }}
          aria-label={t('favorites')}
        >
          <IconHeart size={20} filled={liked} />
        </button>
      </div>
      <div className="price">{money(price, t)}</div>
      {tariff > 0 && tariff < price && <span className="tariff">{money(tariff, t)} · {t('withTariff').toLowerCase()}</span>}
      <Link to={`/product/${product.id}`} className="name" title={baseName(product)}>{baseName(product)}</Link>
      <div className="rating">
        {(product.review_count ?? 0) > 0 && <><Star /><b>{(product.average_rating ?? 0).toFixed(1)}</b> ({t('reviewsCount', product.review_count ?? 0)})</>}
      </div>
      <button
        className="btn small light add"
        disabled={out || busy}
        onClick={async () => { setBusy(true); await add(product); setBusy(false); }}
      >
        {t('addToCart')}
      </button>
    </div>
  );
}

export function ProductGrid({ products, onUnliked }: { products: Product[]; onUnliked?: (id: number) => void }) {
  return (
    <div className="grid-products">
      {products.map((p) => <ProductCard key={p.id} product={p} onUnliked={onUnliked ? () => onUnliked(p.id) : undefined} />)}
    </div>
  );
}

export function GridSkeleton({ count = 10 }: { count?: number }) {
  return (
    <div className="grid-products">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="card">
          <div className="skeleton" style={{ aspectRatio: '3 / 4' }} />
          <div className="skeleton" style={{ height: 18, width: '60%' }} />
          <div className="skeleton" style={{ height: 14 }} />
        </div>
      ))}
    </div>
  );
}
