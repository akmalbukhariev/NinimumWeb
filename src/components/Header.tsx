import { useEffect, useRef, useState } from 'react';
import type { Category } from '../api/types';
import { Link, NavLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { LANGS, useT } from '../i18n';
import { useSession } from '../state/session';
import { categoryName, isRoot, roots, useCategories } from '../state/catalog';
import { IconBag, IconBox, IconChevron, IconGrid, IconHeart, IconHome, IconPin, IconSearch, IconUser } from './Icons';

export function Header() {
  const { t, lang, setLang } = useT();
  const { signedIn, user, cartCount } = useSession();
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const [query, setQuery] = useState(params.get('q') ?? '');
  useEffect(() => { if (location.pathname === '/search') setQuery(params.get('q') ?? ''); }, [location.pathname, params]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (q) navigate(`/search?q=${encodeURIComponent(q)}`);
  };

  return (
    <>
      <div className="topbar">
        <div className="container">
          <span className="city"><IconPin size={16} /> {t('deliveryCity')} <span className="muted" style={{ fontWeight: 400 }}>· {t('deliveryNote')}</span></span>
          <div className="right">
            {signedIn && <Link to="/orders">{t('myOrders')}</Link>}
            <div className="lang-switch">
              {LANGS.map((l) => (
                <button key={l} className={l === lang ? 'on' : ''} onClick={() => setLang(l)}>{l.toUpperCase()}</button>
              ))}
            </div>
          </div>
        </div>
      </div>
      <header className="main">
        <div className="container bar">
          <Link to="/" className="logo" aria-label="Ninimum"><img src="/logo.svg" alt="" />ninimum<span>.</span></Link>
          <form className="search" onSubmit={submit} role="search">
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('searchPlaceholder')} aria-label={t('searchPlaceholder')} />
            <button type="submit" aria-label={t('find')}><IconSearch /></button>
          </form>
          <nav className="header-actions desktop-only">
            <Link className="header-action" to={signedIn ? '/profile' : '/login'}>
              <IconUser /><span>{signedIn ? (user?.first_name || t('profile')) : t('signIn')}</span>
            </Link>
            <Link className="header-action" to="/favorites"><IconHeart /><span>{t('favorites')}</span></Link>
            <Link className="header-action" to="/cart">
              <IconBag /><span>{t('cart')}</span>
              {cartCount > 0 && <span className="badge">{cartCount > 99 ? '99+' : cartCount}</span>}
            </Link>
          </nav>
        </div>
      </header>
      <CategoryBar />
    </>
  );
}

/**
 * Category bar under the header: round pictures like Uzum/Coupang. "Hammasi" (every product) comes first.
 * The bar scrolls sideways; the arrows appear when there is more to see.
 */
function CategoryBar() {
  const { t, lang } = useT();
  const location = useLocation();
  const all = useCategories();
  const top = roots(all);
  const strip = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ left: false, right: false });

  const currentId = Number(location.pathname.match(/^\/category\/(\d+)/)?.[1] ?? 0);
  const current = all.find((c) => c.categoryId === currentId);
  const activeRoot = current ? (isRoot(current) ? current.categoryId : current.parentId) : 0;
  const allActive = location.pathname === '/all';

  const measure = () => {
    const el = strip.current;
    if (!el) return;
    setEdges({ left: el.scrollLeft > 4, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 });
  };
  useEffect(() => {
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [top.length]);
  const scroll = (d: number) => strip.current?.scrollBy({ left: d * strip.current.clientWidth * 0.7, behavior: 'smooth' });

  const chip = (to: string, label: string, on: boolean, pic: React.ReactNode, key: string | number) => (
    <Link key={key} to={to} className={`cat-chip${on ? ' on' : ''}`}>
      <span className="pic">{pic}</span>
      <span className="label">{label}</span>
    </Link>
  );
  const picOf = (c: Category) => (c.categoryImageUrl ? <img src={c.categoryImageUrl} alt="" loading="lazy" /> : <b>{categoryName(c, lang).charAt(0).toUpperCase()}</b>);

  if (top.length === 0) return null;
  return (
    <nav className="cat-bar" aria-label={t('catalog')}>
      <div className="container" style={{ position: 'relative' }}>
        {edges.left && <button className="cat-arrow l" onClick={() => scroll(-1)} aria-label="prev"><IconChevron dir="left" /></button>}
        <div className="cat-strip" ref={strip} onScroll={measure}>
          {chip('/all', t('all'), allActive, <IconGrid size={26} />, 'all')}
          {top.map((c) => chip(`/category/${c.categoryId}`, categoryName(c, lang), activeRoot === c.categoryId, picOf(c), c.categoryId))}
        </div>
        {edges.right && <button className="cat-arrow r" onClick={() => scroll(1)} aria-label="next"><IconChevron /></button>}
      </div>
    </nav>
  );
}

export function BottomNav() {
  const { t } = useT();
  const { cartCount, signedIn } = useSession();
  return (
    <div className="bottom-nav">
      <nav>
        <NavLink to="/" end className={({ isActive }) => (isActive ? 'on' : '')}><IconHome /><span>{t('home')}</span></NavLink>
        <NavLink to="/catalog" className={({ isActive }) => (isActive ? 'on' : '')}><IconGrid /><span>{t('catalog')}</span></NavLink>
        <NavLink to="/cart" className={({ isActive }) => (isActive ? 'on' : '')}>
          <IconBag /><span>{t('cart')}</span>{cartCount > 0 && <span className="badge">{cartCount > 99 ? '99+' : cartCount}</span>}
        </NavLink>
        <NavLink to="/orders" className={({ isActive }) => (isActive ? 'on' : '')}><IconBox /><span>{t('orders')}</span></NavLink>
        <NavLink to={signedIn ? '/profile' : '/login'} className={({ isActive }) => (isActive ? 'on' : '')}><IconUser /><span>{signedIn ? t('profile') : t('signIn')}</span></NavLink>
      </nav>
    </div>
  );
}

export function Footer() {
  const { t } = useT();
  return (
    <footer className="site">
      <div className="container cols">
        <div>
          <Link to="/" className="logo" style={{ fontSize: 22, marginBottom: 10 }}><img src="/logo.svg" alt="" />ninimum<span>.</span></Link>
          <p>{t('footerAbout')}</p>
          <p>{t('legalName')}</p>
          <p>{t('legalAddress')}</p>
        </div>
        <div>
          <h4>{t('forCustomers')}</h4>
          <p><Link to="/catalog">{t('catalog')}</Link></p>
          <p><Link to="/orders">{t('myOrders')}</Link></p>
          <p><a href="/privacy">{t('privacy')}</a></p>
          <p><a href="/delete-account">{t('deleteAccount')}</a></p>
        </div>
        <div>
          <h4>{t('contacts')}</h4>
          <p><a href="tel:+998973841111">+998 97 384 11 11</a></p>
          <p><a href="tel:+998906672221">+998 90 667 22 21</a></p>
          <p><a href="mailto:ninimum1993@gmail.com">ninimum1993@gmail.com</a></p>
        </div>
      </div>
      <div className="container bottom">© {new Date().getFullYear()} Ninimum · {t('legalName')}</div>
    </footer>
  );
}
