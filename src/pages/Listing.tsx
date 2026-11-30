import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { shop } from '../api/shop';
import { GridSkeleton, ProductGrid } from '../components/ProductCard';
import { useT } from '../i18n';
import { categoryName, childrenOf, isRoot, useCategories } from '../state/catalog';
import { useSession } from '../state/session';
import { usePaged } from '../state/usePaged';

function Results({ list }: { list: ReturnType<typeof usePaged<import('../api/types').Product>> }) {
  const { t } = useT();
  return (
    <>
      {list.items.length === 0 && list.loading ? <GridSkeleton count={10} /> : <ProductGrid products={list.items} />}
      {!list.loading && list.items.length === 0 && !list.error && <div className="empty"><h3>{t('nothingFound')}</h3></div>}
      {list.error && list.items.length === 0 && (
        <div className="empty"><p>{t('errorNetwork')}</p><button className="btn" onClick={list.reload}>{t('retry')}</button></div>
      )}
      <div ref={list.sentinel} />
      {!list.done && list.items.length > 0 && (
        <div className="center" style={{ marginTop: 24 }}>
          <button className="btn ghost" disabled={list.loading} onClick={list.more}>{list.loading ? t('loading') : t('showMore')}</button>
        </div>
      )}
    </>
  );
}

export function CategoryPage() {
  const { id } = useParams();
  const categoryId = Number(id);
  const { t, lang } = useT();
  const { userId } = useSession();
  const all = useCategories();
  const current = all.find((c) => c.categoryId === categoryId);
  const parent = current && !isRoot(current) ? all.find((c) => c.categoryId === current.parentId) : undefined;
  const kids = childrenOf(all, categoryId);
  // A sub-category shows its brothers in the side list; a root shows its own children.
  const side = kids.length > 0 ? kids : parent ? childrenOf(all, parent.categoryId) : [];
  const list = usePaged((offset) => shop.products(userId, categoryId, offset), `cat-${categoryId}-${userId}`);
  useEffect(() => { if (current) document.title = `${categoryName(current, lang)} — Ninimum`; }, [current, lang]);

  return (
    <div className="container">
      <div className="crumbs">
        <Link to="/">{t('home')}</Link><span>/</span>
        {parent && <><Link to={`/category/${parent.categoryId}`}>{categoryName(parent, lang)}</Link><span>/</span></>}
        <span>{categoryName(current, lang)}</span>
      </div>
      <h1 className="page-title" style={{ marginTop: 6 }}>{categoryName(current, lang) || '…'}</h1>
      <div className={side.length > 0 ? 'listing' : ''}>
        {side.length > 0 && (
          <aside className="sidebar">
            <div>
              <h4 className="desktop-only">{categoryName(parent ?? current, lang)}</h4>
              <div className="sub-list">
                <Link to={`/category/${(parent ?? current)?.categoryId}`} className={!parent ? 'on' : ''}>{t('allCategories')}</Link>
                {side.map((c) => (
                  <Link key={c.categoryId} to={`/category/${c.categoryId}`} className={c.categoryId === categoryId ? 'on' : ''}>{categoryName(c, lang)}</Link>
                ))}
              </div>
            </div>
          </aside>
        )}
        <div><Results list={list} /></div>
      </div>
    </div>
  );
}

/** "Hammasi": every product, newest pages first like the home page list. */
export function AllProductsPage() {
  const { t } = useT();
  const { userId } = useSession();
  const list = usePaged((offset) => shop.products(userId, null, offset), `all-${userId}`);
  useEffect(() => { document.title = `${t('allProducts')} — Ninimum`; }, [t]);
  return (
    <div className="container">
      <div className="crumbs"><Link to="/">{t('home')}</Link><span>/</span><span>{t('allProducts')}</span></div>
      <h1 className="page-title" style={{ marginTop: 6 }}>{t('allProducts')}</h1>
      <Results list={list} />
    </div>
  );
}

const SORTS = [
  { v: '', k: 'sortDefault' },
  { v: 'cheap', k: 'sortCheap' },
  { v: 'expensive', k: 'sortExpensive' },
  { v: 'newest', k: 'sortNew' },
];

export function SearchPage() {
  const { t } = useT();
  const { userId } = useSession();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const q = params.get('q') ?? '';
  const sort = params.get('sort') ?? '';
  const min = params.get('min') ?? '';
  const max = params.get('max') ?? '';
  const [minInput, setMin] = useState(min);
  const [maxInput, setMax] = useState(max);
  useEffect(() => { setMin(min); setMax(max); }, [min, max]);
  useEffect(() => { document.title = `${q} — Ninimum`; }, [q]);

  const list = usePaged(
    (offset) => shop.search(userId, q, offset, { sort, minPrice: min ? Number(min) : undefined, maxPrice: max ? Number(max) : undefined }),
    `s-${q}-${sort}-${min}-${max}-${userId}`,
  );
  const set = (changes: Record<string, string>) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    navigate(`/search?${next.toString()}`, { replace: true });
  };

  return (
    <div className="container">
      <h1 className="page-title">{q ? t('resultsFor', q) : t('find')}</h1>
      <div className="listing">
        <aside className="sidebar">
          <div>
            <h4>{t('price')}, {t('sum')}</h4>
            <form className="price-filter" onSubmit={(e) => { e.preventDefault(); set({ min: minInput.replace(/\D/g, ''), max: maxInput.replace(/\D/g, '') }); }}>
              <input className="input" inputMode="numeric" placeholder={t('priceFrom')} value={minInput} onChange={(e) => setMin(e.target.value)} />
              <input className="input" inputMode="numeric" placeholder={t('priceTo')} value={maxInput} onChange={(e) => setMax(e.target.value)} />
              <button className="btn small" type="submit">{t('apply')}</button>
            </form>
          </div>
        </aside>
        <div>
          <div className="toolbar">
            <div className="chips">
              {SORTS.map((s) => <button key={s.v} className={`chip${sort === s.v ? ' on' : ''}`} onClick={() => set({ sort: s.v })}>{t(s.k)}</button>)}
            </div>
          </div>
          {q ? <Results list={list} /> : <div className="empty"><h3>{t('searchPlaceholder')}</h3></div>}
        </div>
      </div>
    </div>
  );
}
