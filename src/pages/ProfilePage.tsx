import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { shop } from '../api/shop';
import { flag, type Referral } from '../api/types';
import { GridSkeleton, ProductGrid } from '../components/ProductCard';
import { Modal, initials, useToast } from '../components/ui';
import { dateTime, LANGS, useT } from '../i18n';
import { useSession } from '../state/session';
import { usePaged } from '../state/usePaged';
import { SignInNeeded } from './CartPage';

export function ProfilePage() {
  const { t, lang, setLang } = useT();
  const { signedIn, user, userId, subscription, refreshTariff, signOut } = useSession();
  const navigate = useNavigate();
  const toast = useToast();
  const [referral, setReferral] = useState<Referral | null>(null);
  const [asking, setAsking] = useState(false);
  const [pw, setPw] = useState(false);

  useEffect(() => {
    document.title = `${t('profile')} — Ninimum`;
    if (!signedIn) return;
    refreshTariff();
    shop.referralSettings().then((s) => {
      if (s.ok && flag(s.data?.promo_mode)) shop.referral().then((r) => setReferral(r.ok && r.data ? { ...r.data, promo_mode: true } : null));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signedIn]);

  if (!signedIn || !user) return <SignInNeeded text={t('signInToSee')} />;
  const name = [user.first_name, user.last_name].filter(Boolean).join(' ');

  return (
    <div className="container">
      <div className="profile">
        <aside className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
            <div className="avatar">{initials(user.first_name)}</div>
            <div><b style={{ color: 'var(--ink)', fontSize: 17 }}>{name}</b><div className="muted">+{(user.phone_number ?? '').replace(/^\+/, '')}</div></div>
          </div>
          <nav className="profile-nav">
            <Link to="/orders">{t('myOrders')}</Link>
            <Link to="/favorites">{t('favorites')}</Link>
            <Link to="/cart">{t('cart')}</Link>
            <button onClick={() => setPw(true)}>{t('changePassword')}</button>
            <a href="/delete-account">{t('deleteAccount')}</a>
            <button onClick={() => setAsking(true)} style={{ color: 'var(--red)' }}>{t('signOut')}</button>
          </nav>
        </aside>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <section className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <h3>{t('myTariff')}</h3>
            {subscription ? (
              <div className="alert ok">{t('tariffActiveUntil', subscription.tariffName ?? '', dateTime(subscription.endDate).slice(0, 10))}</div>
            ) : <p className="muted" style={{ margin: 0 }}>{t('noTariff')}</p>}
          </section>

          {referral && referral.code && (
            <section className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <h3>{t('inviteFriends')}</h3>
              <p style={{ margin: 0 }}>{t('inviteText', referral.code, referral.friends_needed ?? 0)}</p>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                <code style={{ fontSize: 22, fontWeight: 800, letterSpacing: 2, color: 'var(--red)', background: 'var(--red-soft)', padding: '6px 14px', borderRadius: 10 }}>{referral.code}</code>
                <button className="btn small ghost" onClick={() => { navigator.clipboard?.writeText(referral.code!).then(() => toast(t('copied'))); }}>{t('copy')}</button>
                <span className="muted">{t('invited', referral.friends_count ?? 0)}</span>
              </div>
            </section>
          )}

          <section className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <h3>{t('language')}</h3>
            <div className="chips">
              {LANGS.map((l) => (
                <button key={l} className={`chip${lang === l ? ' on' : ''}`} onClick={() => setLang(l)}>{l === 'uz' ? 'O‘zbekcha' : l === 'ru' ? 'Русский' : 'English'}</button>
              ))}
            </div>
          </section>

          <section className="panel">
            <h3 style={{ marginBottom: 6 }}>{t('appPromo')}</h3>
            <p className="muted" style={{ margin: 0 }}>{t('appPromoText')}</p>
          </section>
        </div>
      </div>

      {asking && (
        <Modal title={t('signOut')} onClose={() => setAsking(false)}>
          <p style={{ margin: 0 }}>{t('signOutAsk')}</p>
          <div className="actions">
            <button className="btn ghost" onClick={() => setAsking(false)}>{t('back')}</button>
            <button className="btn" onClick={async () => { await signOut(); navigate('/'); }}>{t('signOut')}</button>
          </div>
        </Modal>
      )}
      {pw && <PasswordDialog userId={userId} onClose={() => setPw(false)} />}
    </div>
  );
}

function PasswordDialog({ userId, onClose }: { userId: number; onClose: () => void }) {
  const { t } = useT();
  const toast = useToast();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [repeat, setRepeat] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const save = async () => {
    if (next.length < 6) { setError(t('passwordMin')); return; }
    if (next !== repeat) { setError(t('passwordsDiffer')); return; }
    setBusy(true);
    const r = await shop.changePassword(userId, current, next);
    setBusy(false);
    if (!r.ok) { setError(r.message || t('errorGeneric')); return; }
    toast(t('saved'));
    onClose();
  };
  return (
    <Modal title={t('changePassword')} onClose={onClose}>
      <input className="input" type="password" placeholder={t('currentPassword')} value={current} onChange={(e) => setCurrent(e.target.value)} autoComplete="current-password" />
      <input className="input" type="password" placeholder={t('newPassword')} value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" />
      <input className="input" type="password" placeholder={t('passwordRepeat')} value={repeat} onChange={(e) => setRepeat(e.target.value)} autoComplete="new-password" />
      {error && <div className="alert">{error}</div>}
      <div className="actions">
        <button className="btn ghost" onClick={onClose}>{t('back')}</button>
        <button className="btn" disabled={busy || !current || !next} onClick={save}>{t('save')}</button>
      </div>
    </Modal>
  );
}

export function FavoritesPage() {
  const { t } = useT();
  const { signedIn, userId } = useSession();
  const list = usePaged((offset) => (signedIn ? shop.favorites(userId, offset) : Promise.resolve({ ok: true, code: '100', data: [] })), `fav-${userId}`);
  useEffect(() => { document.title = `${t('favorites')} — Ninimum`; }, [t]);
  if (!signedIn) return <SignInNeeded text={t('signInToSee')} />;
  // Favourite rows come back liked; unliking removes the card at once.
  const items = list.items.map((p) => ({ ...p, liked: true }));
  return (
    <div className="container">
      <h1 className="page-title">{t('favorites')}</h1>
      {items.length === 0 && list.loading ? <GridSkeleton /> : items.length === 0 ? (
        <div className="empty"><h3>{t('nothingFound')}</h3><Link className="btn" to="/">{t('toShopping')}</Link></div>
      ) : (
        <ProductGrid products={items} onUnliked={(id) => list.setItems((old) => old.filter((p) => p.id !== id))} />
      )}
      <div ref={list.sentinel} />
    </div>
  );
}
