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
  useEffect(() => { shop.banners().then((r) => setBanners(r.ok ? (r.data ?? []).filter((b) => b.image_url || b.banner_image) : [])); }, []);
  const n = banners?.length ?? 0;

  useEffect(() => {
    if (n < 2 || paused || drag) return;
    const id = window.setTimeout(() => { setAnimate(true); setPos((p) => clamp(p) + 1); }, INTERVAL);
    return () => window.clearTimeout(id);
  }, [n, pos, paused, drag]);

  // Positions run 0..n-1; n is the copy of the first slide (after the last), -1 the copy of the last (before the first).
  // Anything outside -1..n would show an empty (white) slot, so it is pulled back first.
  const clamp = (p: number) => (n < 2 ? 0 : p >= n ? 0 : p < 0 ? n - 1 : p);
  // After sliding onto a copy, jump to the real slide without animation once the 0.7 s slide is over.
  // A timer, not transitionend: that event also comes from the pictures inside and is skipped in background tabs.
  useEffect(() => {
    if (n < 2 || (pos !== n && pos !== -1)) return;
    const id = window.setTimeout(() => { setAnimate(false); setPos(pos === n ? 0 : n - 1); }, 750);
    return () => window.clearTimeout(id);
  }, [pos, n]);
  // Coming back to the tab: never stay on a copy or outside the strip.
  useEffect(() => {
    const fix = () => { if (document.visibilityState === 'visible') setPos((p) => { const c = clamp(p); if (c !== p) setAnimate(false); return c; }); };
    document.addEventListener('visibilitychange', fix);
    return () => document.removeEventListener('visibilitychange', fix);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n]);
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
  const go = (d: number) => { setAnimate(true); setPos((p) => clamp(p) + d); };
  const index = ((pos % n) + n) % n;
  const width = box.current?.clientWidth || 1;
  const slides = n > 1 ? [banners[n - 1], ...banners, banners[0]] : banners;
  const offset = n > 1 ? pos + 1 : 0;

  // No pointer capture: it would move the click off the banner link, so the banner could not be opened.
  const down = (e: React.PointerEvent) => { if (n < 2 || e.button !== 0) return; start.current = { x: e.clientX, moved: false }; };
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
      className={`hero${paused ? ' paused' : ''}${banners.some((b) => b.banner_image) ? ' with-art' : ''}`} ref={box}
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => { setPaused(false); up(); }}
      onClickCapture={(e) => { if (start.current?.moved) { e.preventDefault(); e.stopPropagation(); } }}
    >
      <div
        className={`track${!animate || drag ? ' dragging' : ''}`}
        style={{ transform: `translateX(calc(${-offset * 100}% + ${drag}px))` }}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
      >
        {slides.map((b, k) => {
          const on = k === offset;
          const body = b.banner_image ? (
            <img className="art" src={b.banner_image} alt={b.name ?? ''} draggable={false} />
          ) : (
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
            <Link key={k} to={`/product/${b.product_id}`} className={`slide${b.banner_image ? ' has-art' : ''}${on ? ' on' : ''}`} draggable={false} tabIndex={on ? 0 : -1} aria-label={b.name ?? ''}>{body}</Link>
          ) : (
            <div key={k} className={`slide${b.banner_image ? ' has-art' : ''}${on ? ' on' : ''}`}>{body}</div>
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
