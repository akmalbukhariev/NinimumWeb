import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { shop } from '../api/shop';
import { firstImage, priceOf, tariffPriceOf, type Product, type Question, type Review } from '../api/types';
import { IconHeart, Star } from '../components/Icons';
import { ProductGrid, useAddToCart, useFavorite, useRequireLogin } from '../components/ProductCard';
import { Qty, Spinner, useToast } from '../components/ui';
import { dateTime, money, useT } from '../i18n';
import { categoryName, useCategories } from '../state/catalog';
import { checkoutDraft, useSession } from '../state/session';
import { baseName, colourOf, variantsAreColours } from '../components/variants';

export function ProductPage() {
  const { id } = useParams();
  const productId = Number(id);
  const { userId } = useSession();
  const { t } = useT();
  const [product, setProduct] = useState<Product | null | undefined>(undefined);

  useEffect(() => {
    setProduct(undefined);
    shop.product(userId, productId).then((r) => setProduct(r.ok && r.data ? r.data : null));
    window.scrollTo(0, 0);
  }, [productId, userId]);
  useEffect(() => { if (product?.name) document.title = `${product.name} — Ninimum`; }, [product]);

  if (product === undefined) return <div className="container"><Spinner /></div>;
  if (product === null) return <div className="container empty"><h3>{t('notFound')}</h3><Link className="btn" to="/">{t('home')}</Link></div>;
  return <ProductView key={product.id} product={product} />;
}

function ProductView({ product }: { product: Product }) {
  const { t, lang } = useT();
  const { userId, subscription } = useSession();
  const navigate = useNavigate();
  const add = useAddToCart();
  const requireLogin = useRequireLogin();
  const { liked, toggle } = useFavorite(product);
  const categories = useCategories();
  const category = categories.find((c) => c.categoryId === product.category_id);
  const images = [...(product.images ?? [])].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)).map((i) => i.image_url).filter(Boolean) as string[];
  if (images.length === 0 && firstImage(product)) images.push(firstImage(product)!);
  const [shown, setShown] = useState(0);
  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<'about' | 'reviews' | 'questions'>('about');
  const price = priceOf(product);
  const tariff = tariffPriceOf(product);
  const stock = product.stock_quantity ?? 0;
  const out = stock <= 0;
  const hasTariff = !!subscription;
  const variants = product.variants ?? [];

  const buyNow = () => {
    if (!requireLogin()) return;
    const unit = hasTariff && tariff > 0 ? tariff : price;
    checkoutDraft.set({
      lines: [{ productId: product.id, name: product.name ?? '', image: firstImage(product), quantity: qty, price: unit }],
      subscriptionId: hasTariff ? subscription!.subscriptionId : undefined,
    });
    navigate('/checkout');
  };

  const spec: [string, string | undefined][] = [
    [t('brand'), product.brand],
    [t('weight'), product.weight_gram ? `${product.weight_gram} g` : undefined],
    [t('ageRange'), product.age_range],
    [t('shelfLife'), product.shelf_life_days ? t('days', product.shelf_life_days) : undefined],
    [t('storage'), product.storage_temperature],
    [t('ingredients'), product.ingredients],
  ];

  return (
    <div className="container">
      <div className="crumbs">
        <Link to="/">{t('home')}</Link><span>/</span>
        {category && <><Link to={`/category/${category.categoryId}`}>{categoryName(category, lang)}</Link><span>/</span></>}
        <span>{baseName(product)}</span>
      </div>
      <div className="product">
        <div className="gallery">
          <div className="thumbs">
            {images.length > 1 && images.map((src, i) => (
              <button key={src + i} className={i === shown ? 'on' : ''} onMouseEnter={() => setShown(i)} onClick={() => setShown(i)}><img src={src} alt="" /></button>
            ))}
          </div>
          <div className="main-img">{images[shown] && <img src={images[shown]} alt={product.name ?? ''} />}</div>
        </div>

        <div className="product-info">
          <h1>{baseName(product)}</h1>
          <div className="meta">
            {(product.review_count ?? 0) > 0 && <span><Star /> <b style={{ color: 'var(--ink)' }}>{(product.average_rating ?? 0).toFixed(1)}</b> · {t('reviewsCount', product.review_count ?? 0)}</span>}
            {product.sku && <span>SKU: {product.sku}</span>}
          </div>
          {product.short_description && <p style={{ marginTop: 0 }}>{product.short_description}</p>}
          <dl className="spec">
            {spec.filter(([, v]) => v && String(v).trim()).map(([k, v]) => <div key={k} style={{ display: 'contents' }}><dt>{k}</dt><dd>{v}</dd></div>)}
          </dl>
        </div>

        <aside className="buy-box">
          {tariff > 0 && tariff < price ? (
            <div className="price-pair">
              <div className="tar"><small>{t('withTariff')}</small><b>{money(tariff, t)}</b></div>
              <div><small>{t('withoutTariff')}</small><b>{money(price, t)}</b></div>
            </div>
          ) : (
            <div className="big">{money(price, t)}</div>
          )}
          {variants.length > 1 && (
            <div className="variants">
              <div className="variants-title">{variantsAreColours(variants) ? t('colour') : t('variant')}: <b>{product.variant_label}</b></div>
              <div className="variants-list">
                {variants.map((v) => {
                  const soldOut = (v.stock_quantity ?? 0) <= 0, on = v.id === product.id, dot = colourOf(v.variant_label);
                  return (
                    <button key={v.id} className={`variant${on ? ' on' : ''}${soldOut ? ' sold' : ''}`} disabled={soldOut && !on}
                      title={soldOut ? `${v.variant_label} — ${t('outOfStock')}` : v.variant_label}
                      onClick={() => { if (!on) navigate(`/product/${v.id}`, { replace: true }); }}>
                      {dot && <span className="dot" style={{ background: dot }} />}{v.variant_label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          <div className={`stock${out ? ' out' : ''}`}>{out ? t('outOfStock') : t('inStock', stock)}</div>
          {!out && <Qty value={qty} max={stock} onChange={setQty} />}
          <button className="btn block" disabled={out || busy} onClick={async () => { setBusy(true); await add(product, qty); setBusy(false); }}>{t('addToCart')}</button>
          <button className="btn block outline" disabled={out} onClick={buyNow}>{t('buyNow')}</button>
          <button className="btn block ghost" onClick={toggle}><IconHeart size={18} filled={liked} /> {t('favorites')}</button>
          <div className="muted" style={{ fontSize: 13 }}>{t('courierFree')} · {t('deliveryNote')}</div>
        </aside>
      </div>

      <div className="tabs">
        <button className={tab === 'about' ? 'on' : ''} onClick={() => setTab('about')}>{t('description')}</button>
        <button className={tab === 'reviews' ? 'on' : ''} onClick={() => setTab('reviews')}>{t('reviews')} {product.review_count ? `(${product.review_count})` : ''}</button>
        <button className={tab === 'questions' ? 'on' : ''} onClick={() => setTab('questions')}>{t('questions')}</button>
      </div>
      {tab === 'about' && <p style={{ whiteSpace: 'pre-line', maxWidth: 820 }}>{product.description || product.short_description || '—'}</p>}
      {tab === 'reviews' && <Reviews productId={product.id} />}
      {tab === 'questions' && <Questions productId={product.id} />}

      <Similar productId={product.id} userId={userId} />
    </div>
  );
}

function Reviews({ productId }: { productId: number }) {
  const { t } = useT();
  const [list, setList] = useState<Review[] | null>(null);
  useEffect(() => { shop.reviews(productId).then((r) => setList(r.ok ? r.data ?? [] : [])); }, [productId]);
  if (!list) return <Spinner />;
  return (
    <div style={{ maxWidth: 820 }}>
      {list.length === 0 && <p className="muted">{t('noReviews')}</p>}
      {list.map((r, i) => (
        <div key={r.id ?? i} className="review">
          <div className="head">
            <b style={{ color: 'var(--ink)' }}>{r.customer_name || '—'}</b>
            <span className="muted">{dateTime(r.created_at)}</span>
          </div>
          <div>{'★★★★★'.slice(0, r.rating ?? 0).split('').map((s, k) => <span key={k} className="star">{s}</span>)}</div>
          {r.comment && <p style={{ margin: '6px 0 0' }}>{r.comment}</p>}
          {(r.images ?? []).length > 0 && <div className="photos">{r.images!.map((im, k) => im.image_url && <a key={k} href={im.image_url} target="_blank" rel="noreferrer"><img src={im.image_url} alt="" /></a>)}</div>}
        </div>
      ))}
      <p className="muted" style={{ fontSize: 13 }}>{t('reviewInApp')}</p>
    </div>
  );
}

function Questions({ productId }: { productId: number }) {
  const { t } = useT();
  const { signedIn } = useSession();
  const requireLogin = useRequireLogin();
  const toast = useToast();
  const [list, setList] = useState<Question[] | null>(null);
  const [text, setText] = useState('');
  const [complaint, setComplaint] = useState(false);
  const [busy, setBusy] = useState(false);
  const load = () => shop.questions(productId).then((r) => setList(r.ok ? r.data ?? [] : []));
  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [productId]);

  const send = async () => {
    if (!requireLogin() || !text.trim()) return;
    setBusy(true);
    const r = await shop.askQuestion(productId, complaint ? 'COMPLAINT' : 'QUESTION', text.trim());
    setBusy(false);
    if (!r.ok) { toast(r.message || t('errorGeneric')); return; }
    setText('');
    toast(t('sent'));
    load();
  };

  return (
    <div style={{ maxWidth: 820 }} className="qa">
      <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 12 }}>
        <textarea className="input" placeholder={t('askQuestion')} value={text} onChange={(e) => setText(e.target.value)} maxLength={500} onFocus={() => { if (!signedIn) requireLogin(); }} />
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 14 }}>
            <input type="checkbox" className="check" checked={complaint} onChange={(e) => setComplaint(e.target.checked)} /> {t('complaint')}
          </label>
          <button className="btn small" disabled={busy || !text.trim()} onClick={send}>{t('send')}</button>
        </div>
      </div>
      {!list ? <Spinner /> : list.length === 0 ? <p className="muted">{t('noQuestions')}</p> : list.map((q, i) => (
        <div key={q.id ?? i} className="review">
          <div className="head">
            <b style={{ color: 'var(--ink)' }}>{q.customer_name || '—'} {q.kind === 'COMPLAINT' && <span style={{ color: 'var(--red)', fontWeight: 600 }}>· {t('complaint')}</span>}</b>
            <span className="muted">{dateTime(q.created_at)}</span>
          </div>
          <p style={{ margin: '6px 0 0' }}>{q.question}</p>
          {q.answer && <div className="a"><b>{t('answer')}:</b> {q.answer}</div>}
        </div>
      ))}
    </div>
  );
}

function Similar({ productId, userId }: { productId: number; userId: number }) {
  const { t } = useT();
  const [list, setList] = useState<Product[]>([]);
  useEffect(() => { shop.similar(userId, productId).then((r) => setList(r.ok ? (r.data ?? []).filter((p) => p.id !== productId) : [])); }, [productId, userId]);
  if (list.length === 0) return null;
  return (
    <section className="section">
      <div className="section-head"><h2>{t('similar')}</h2></div>
      <ProductGrid products={list.slice(0, 10)} />
    </section>
  );
}
