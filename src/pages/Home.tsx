import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { shop } from '../api/shop';
import type { Banner } from '../api/types';
import { IconChevron, IconGrid } from '../components/Icons';
import { GridSkeleton, ProductGrid } from '../components/ProductCard';
import { money, useT } from '../i18n';
import { categoryName, roots, useCategories } from '../state/catalog';
import { useSession } from '../state/session';
import { usePaged } from '../state/usePaged';

const INTERVAL = 5000;

/**
 * Banner carousel that slides sideways like Coupang: endless loop (a copy of the first slide sits at the end),
 * auto-play every 5 s with a progress line, pauses under the mouse, arrows, dots and finger / mouse swipe.
 */
function Hero() {
  const { t } = useT();
  const [banners, setBanners] = useState<Banner[] | null>(null);
  const [pos, setPos] = useState(0); // 0..n (n = the copy of the first slide)
  const [animate, setAnimate] = useState(true);
  const [paused, setPaused] = useState(false);
  const [drag, setDrag] = useState(0);
  const start = useRef<{ x: number; moved: boolean } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { shop.banners().then((r) => setBanners(r.ok ? (r.data ?? []).filter((b) => b.image_url) : [])); }, []);
  const n = banners?.length ?? 0;

  useEffect(() => {
    if (n < 2 || paused || drag) return;
    const id = window.setTimeout(() => { setAnimate(true); setPos((p) => p + 1); }, INTERVAL);
    return () => window.clearTimeout(id);
  }, [n, pos, paused, drag]);

  // After sliding onto the copy of the first slide, jump back to the real one without animation.
  const onEnd = () => {
    if (pos === n) { setAnimate(false); setPos(0); }
    if (pos < 0) { setAnimate(false); setPos(n - 1); }
  };
  useEffect(() => { if (!animate) { const id = requestAnimationFrame(() => requestAnimationFrame(() => setAnimate(true))); return () => cancelAnimationFrame(id); } }, [animate]);

  if (banners === null) return <div className="hero skeleton" />;
  if (n === 0) {
    return (
      <div className="hero plain">
        <div className="text">
          <h2>{t('footerAbout')}</h2>
          <p>{t('deliveryNote')}</p>
        </div>
      </div>
    );
  }
  const go = (d: number) => { setAnimate(true); setPos((p) => (p >= n ? 0 : p) + d); };
  const index = ((pos % n) + n) % n;
  const width = box.current?.clientWidth || 1;
  const slides = n > 1 ? [banners[n - 1], ...banners, banners[0]] : banners;
  const offset = n > 1 ? pos + 1 : 0;

  const down = (e: React.PointerEvent) => { if (n < 2) return; start.current = { x: e.clientX, moved: false }; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); };
  const move = (e: React.PointerEvent) => {
    if (!start.current) return;
    const dx = e.clientX - start.current.x;
    if (Math.abs(dx) > 6) start.current.moved = true;
    setDrag(dx);
  };
  const up = () => {
    if (!start.current) return;
    const dx = drag;
    setDrag(0);
    if (Math.abs(dx) > width * 0.15) go(dx < 0 ? 1 : -1);
    window.setTimeout(() => { start.current = null; }, 0);
  };

  return (
    <div
      className={`hero${paused ? ' paused' : ''}`} ref={box}
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => { setPaused(false); up(); }}
      onClickCapture={(e) => { if (start.current?.moved) { e.preventDefault(); e.stopPropagation(); } }}
    >
      <div
        className={`track${!animate || drag ? ' dragging' : ''}`}
        style={{ transform: `translateX(calc(${-offset * 100}% + ${drag}px))` }}
        onTransitionEnd={onEnd}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
      >
        {slides.map((b, k) => {
          const on = k === offset;
          const body = (
            <>
              <div className="text">
                <h2>{b.short_description || b.name}</h2>
                {b.short_description && b.name && <p>{b.name}</p>}
                <span className="buy">{b.price ? `${t('Buy')} · ${money(b.price, t)}` : t('Buy')}</span>
              </div>
              <img className="pic" src={b.image_url} alt={b.name ?? ''} draggable={false} />
            </>
          );
          return b.product_id ? (
            <Link key={k} to={`/product/${b.product_id}`} className={`slide${on ? ' on' : ''}`} draggable={false} tabIndex={on ? 0 : -1}>{body}</Link>
          ) : (
            <div key={k} className={`slide${on ? ' on' : ''}`}>{body}</div>
          );
        })}
      </div>
      {n > 1 && (
        <>
          <button className="arrow l" onClick={() => go(-1)} aria-label="prev"><IconChevron dir="left" /></button>
          <button className="arrow r" onClick={() => go(1)} aria-label="next"><IconChevron /></button>
          <div className="dots">{banners.map((_, k) => <button key={k} className={k === index ? 'on' : ''} onClick={() => { setAnimate(true); setPos(k); }} aria-label={String(k + 1)} />)}</div>
          {!drag && <div key={pos} className="progress" style={{ animationDuration: `${INTERVAL}ms` }} />}
        </>
      )}
    </div>
  );
}

export function CategoryTiles() {
  const { lang, t } = useT();
  const top = roots(useCategories());
  if (top.length === 0) return null;
  return (
    <div className="cat-tiles">
      <Link to="/all" className="cat-tile"><span className="ph"><IconGrid size={30} /></span><span>{t('all')}</span></Link>
      {top.map((c) => (
        <Link key={c.categoryId} to={`/category/${c.categoryId}`} className="cat-tile">
          {c.categoryImageUrl ? <img src={c.categoryImageUrl} alt="" loading="lazy" /> : <span className="ph">{categoryName(c, lang).charAt(0)}</span>}
          <span>{categoryName(c, lang)}</span>
        </Link>
      ))}
    </div>
  );
}

export function HomePage() {
  const { t } = useT();
  const { userId } = useSession();
  const list = usePaged((offset) => shop.products(userId, null, offset), `home-${userId}`);
  useEffect(() => { document.title = 'Ninimum — onlayn supermarket'; }, []);

  return (
    <div className="container">
      <Hero />
      <section className="section">
        <div className="section-head"><h2>{t('popular')}</h2></div>
        {list.items.length === 0 && list.loading ? <GridSkeleton /> : <ProductGrid products={list.items} />}
        {list.error && list.items.length === 0 && (
          <div className="empty"><p>{t('errorNetwork')}</p><button className="btn" onClick={list.reload}>{t('retry')}</button></div>
        )}
        <div ref={list.sentinel} />
        {!list.done && list.items.length > 0 && (
          <div className="center" style={{ marginTop: 24 }}>
            <button className="btn ghost" disabled={list.loading} onClick={list.more}>{list.loading ? t('loading') : t('showMore')}</button>
          </div>
        )}
      </section>
    </div>
  );
}

/** Phone "Katalog" tab: every root category, then its subcategories. */
export function CatalogPage() {
  const { t } = useT();
  return (
    <div className="container">
      <h1 className="page-title">{t('catalog')}</h1>
      <CategoryTiles />
    </div>
  );
}
