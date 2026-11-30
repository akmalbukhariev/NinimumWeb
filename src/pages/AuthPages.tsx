import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { isValidPhone, normalizePhone, store } from '../api/client';
import { auth, shop } from '../api/shop';
import type { User } from '../api/types';
import { IconEye } from '../components/Icons';
import { lazy, Suspense } from 'react';
import { inArea, type Picked } from '../components/area';
const MapPicker = lazy(() => import('../components/MapPicker'));
import { Modal } from '../components/ui';
import { dateTime, useT } from '../i18n';
import { useSession } from '../state/session';

/** "+998" fixed, the customer types the 9 digits. */
function PhoneInput({ value, onChange, autoFocus }: { value: string; onChange: (v: string) => void; autoFocus?: boolean }) {
  const { t } = useT();
  return (
    <div className="phone-input">
      <span>+998</span>
      <input
        inputMode="numeric" autoComplete="tel-national" autoFocus={autoFocus} placeholder="90 123 45 67" aria-label={t('phone')}
        value={value} onChange={(e) => onChange(e.target.value.replace(/[^\d ]/g, '').slice(0, 12))}
      />
    </div>
  );
}

function PasswordInput({ value, onChange, placeholder, autoComplete = 'current-password' }: { value: string; onChange: (v: string) => void; placeholder: string; autoComplete?: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="pass-input">
      <input className="input" type={show ? 'text' : 'password'} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} autoComplete={autoComplete} style={{ paddingRight: 48 }} />
      <button type="button" className="icon-btn" onClick={() => setShow((s) => !s)} aria-label="show"><IconEye off={show} /></button>
    </div>
  );
}

const shownPhone = (p: string) => `+${normalizePhone(p)}`;

function SmsDialog({ phone, onClose, onCode, onResend, error }: {
  phone: string; onClose: () => void; onCode: (code: string) => Promise<void>; onResend: () => Promise<void>; error?: string | null;
}) {
  const { t } = useT();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(60);
  useEffect(() => { const id = window.setInterval(() => setWait((w) => (w > 0 ? w - 1 : 0)), 1000); return () => window.clearInterval(id); }, []);
  const submit = async (c = code) => { if (c.length !== 4 || busy) return; setBusy(true); await onCode(c); setBusy(false); };
  return (
    <Modal title={t('smsTitle')} onClose={onClose}>
      <p className="muted" style={{ margin: 0 }}>{t('smsSentTo', shownPhone(phone))}</p>
      <input
        className="input" inputMode="numeric" autoComplete="one-time-code" autoFocus maxLength={4} value={code}
        style={{ fontSize: 28, letterSpacing: 16, textAlign: 'center', height: 60, fontWeight: 700 }}
        onChange={(e) => { const c = e.target.value.replace(/\D/g, '').slice(0, 4); setCode(c); if (c.length === 4) submit(c); }}
      />
      {error && <div className="alert">{error}</div>}
      <button className="btn block" disabled={code.length !== 4 || busy} onClick={() => submit()}>{t('confirm')}</button>
      <button className="link" disabled={wait > 0} style={{ opacity: wait > 0 ? 0.5 : 1 }} onClick={async () => { setWait(60); setCode(''); await onResend(); }}>
        {t('smsResend')}{wait > 0 ? ` (${wait})` : ''}
      </button>
      <p className="muted center" style={{ margin: 0, fontSize: 13 }}>{t('smsOnce')}</p>
    </Modal>
  );
}

function useFinishSignIn() {
  const { signIn } = useSession();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  return (user: User, token: string) => {
    signIn(user, token);
    const next = params.get('next');
    navigate(next && next.startsWith('/') && !next.startsWith('//') ? next : '/', { replace: true });
  };
}

export function LoginPage() {
  const { t } = useT();
  const { signedIn } = useSession();
  const navigate = useNavigate();
  const finish = useFinishSignIn();
  const [params] = useSearchParams();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sms, setSms] = useState(false);
  const [smsError, setSmsError] = useState<string | null>(null);

  useEffect(() => { document.title = `${t('signIn')} — Ninimum`; if (signedIn) navigate('/', { replace: true }); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  const attempt = async (code?: string) => {
    const r = await auth.login(phone, password, code, code ? undefined : store.device);
    if (r.code === 'SMS_CODE_SENT') { setSms(true); setSmsError(null); return; }
    const token = r.headers?.get('access-token') ?? '';
    if (r.ok && r.data && token) { setSms(false); finish(r.data, token); return; }
    const msg = r.code === 'NETWORK_ERROR' ? t('errorNetwork') : r.message || t('errorGeneric');
    if (code) setSmsError(msg); else setError(msg);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidPhone(phone)) { setError(t('invalidPhone')); return; }
    if (!password) { setError(t('password')); return; }
    setBusy(true); setError(null);
    await attempt();
    setBusy(false);
  };

  return (
    <div className="container auth-wrap">
      <form className="auth-card" onSubmit={submit}>
        <h1>{t('signIn')}</h1>
        <div className="field"><label>{t('phone')}</label><PhoneInput value={phone} onChange={setPhone} autoFocus /></div>
        <div className="field"><label>{t('password')}</label><PasswordInput value={password} onChange={setPassword} placeholder={t('password')} /></div>
        {error && <div className="alert">{error}</div>}
        <button className="btn block" disabled={busy}>{busy ? t('loading') : t('signIn')}</button>
        <Link to="/forgot" className="link center">{t('forgot')}</Link>
        <p className="center muted" style={{ margin: 0 }}>{t('noAccount')} <Link className="link" to={`/register${params.get('next') ? `?next=${encodeURIComponent(params.get('next')!)}` : ''}`}>{t('register')}</Link></p>
      </form>
      {sms && <SmsDialog phone={phone} error={smsError} onClose={() => setSms(false)} onCode={(c) => attempt(c)} onResend={async () => { await auth.login(phone, password); }} />}
    </div>
  );
}

export function RegisterPage() {
  const { t } = useT();
  const finish = useFinishSignIn();
  const [step, setStep] = useState<1 | 2>(1);
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [sms, setSms] = useState(false);
  const [smsError, setSmsError] = useState<string | null>(null);
  const [first, setFirst] = useState('');
  const [last, setLast] = useState('');
  const [address, setAddress] = useState<Picked | null>(null);
  const [picking, setPicking] = useState(false);
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [promo, setPromo] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [welcome, setWelcome] = useState<string | null>(null);
  const signedIn = useRef<{ user: User; token: string } | null>(null);

  useEffect(() => { document.title = `${t('register')} — Ninimum`; }, [t]);

  const sendCode = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!isValidPhone(phone)) { setError(t('invalidPhone')); return; }
    setBusy(true); setError(null);
    const r = await auth.sendCode(phone);
    setBusy(false);
    if (r.ok) { setSms(true); setSmsError(null); } else setError(r.message || t('SMSWasNotSent'));
  };

  const register = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!first.trim()) { setError(t('firstName')); return; }
    if (!address) { setError(t('PleaseSelectADeliveryAddress')); return; }
    if (password.length < 6) { setError(t('passwordMin')); return; }
    if (password !== password2) { setError(t('passwordsDiffer')); return; }
    setBusy(true); setError(null);
    const r = await auth.register({
      first_name: first.trim(), last_name: last.trim(), location_latitude: address.latitude, location_longitude: address.longitude,
      address: address.address, phone_number: phone, password, referral_code: promo.trim() || undefined, sms_code: code,
    });
    if (!r.ok) { setBusy(false); setError(r.message || t('errorGeneric')); return; }
    const login = await auth.login(phone, password, undefined, r.data?.device_token);
    const token = login.headers?.get('access-token') ?? '';
    setBusy(false);
    if (!login.ok || !login.data || !token) { setError(login.message || t('errorGeneric')); return; }
    const user = { ...login.data, device_token: login.data.device_token ?? r.data?.device_token };
    // A free month (promo period) is announced like in the app.
    store.token = token;
    const sub = await shop.activeSubscription(user.id);
    if (sub.ok && (sub.data?.subscriptionStatus ?? '').toUpperCase() === 'ACTIVE') {
      signedIn.current = { user, token };
      setWelcome(t('welcomeMonth', sub.data!.tariffName ?? '', dateTime(sub.data!.endDate).slice(0, 10)));
      return;
    }
    finish(user, token);
  };

  return (
    <div className="container auth-wrap">
      {step === 1 ? (
        <form className="auth-card" onSubmit={sendCode}>
          <h1>{t('register')}</h1>
          <div className="field"><label>{t('phone')}</label><PhoneInput value={phone} onChange={setPhone} autoFocus /></div>
          {error && <div className="alert">{error}</div>}
          <button className="btn block" disabled={busy}>{busy ? t('loading') : t('next')}</button>
          <p className="center muted" style={{ margin: 0 }}>{t('haveAccount')} <Link className="link" to="/login">{t('signIn')}</Link></p>
        </form>
      ) : (
        <form className="auth-card" onSubmit={register}>
          <h1>{t('register')}</h1>
          <p className="muted" style={{ margin: 0 }}>{shownPhone(phone)}</p>
          <input className="input" placeholder={t('firstName')} value={first} onChange={(e) => setFirst(e.target.value)} autoComplete="given-name" autoFocus />
          <input className="input" placeholder={t('lastName')} value={last} onChange={(e) => setLast(e.target.value)} autoComplete="family-name" />
          <button type="button" className="input" style={{ textAlign: 'left', color: address ? 'var(--ink)' : 'var(--hint)' }} onClick={() => setPicking(true)}>
            {address?.address || `${t('address')} — ${t('chooseOnMap')}`}
          </button>
          <PasswordInput value={password} onChange={setPassword} placeholder={`${t('password')} *`} autoComplete="new-password" />
          <PasswordInput value={password2} onChange={setPassword2} placeholder={`${t('passwordRepeat')} *`} autoComplete="new-password" />
          <input className="input" placeholder={t('promoCode')} value={promo} onChange={(e) => setPromo(e.target.value)} />
          {error && <div className="alert">{error}</div>}
          <button className="btn block" disabled={busy}>{busy ? t('loading') : t('register')}</button>
        </form>
      )}
      {sms && (
        <SmsDialog
          phone={phone} error={smsError} onClose={() => setSms(false)}
          onResend={async () => { await auth.sendCode(phone); }}
          onCode={async (c) => {
            const r = await auth.checkCode(phone, c);
            if (r.ok) { setCode(c); setSms(false); setStep(2); setError(null); } else setSmsError(r.message || t('IncorrectCode'));
          }}
        />
      )}
      {picking && (
        <Suspense fallback={null}><MapPicker initial={address ?? undefined} onClose={() => setPicking(false)} onPick={(p) => { if (inArea(p.latitude, p.longitude)) { setAddress(p); setPicking(false); } }} /></Suspense>
      )}
      {welcome && (
        <Modal title={t('thanks')} onClose={() => signedIn.current && finish(signedIn.current.user, signedIn.current.token)}>
          <p style={{ margin: 0 }}>{welcome}</p>
          <button className="btn block" onClick={() => signedIn.current && finish(signedIn.current.user, signedIn.current.token)}>{t('next')}</button>
        </Modal>
      )}
    </div>
  );
}

export function ForgotPage() {
  const { t } = useT();
  const [phone, setPhone] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidPhone(phone)) { setMsg({ ok: false, text: t('invalidPhone') }); return; }
    setBusy(true);
    const r = await shop.sendTemporaryPassword(phone);
    setBusy(false);
    setMsg(r.ok ? { ok: true, text: t('tempPasswordSent') } : { ok: false, text: r.message || t('errorGeneric') });
  };
  return (
    <div className="container auth-wrap">
      <form className="auth-card" onSubmit={submit}>
        <h1>{t('forgot')}</h1>
        <div className="field"><label>{t('phone')}</label><PhoneInput value={phone} onChange={setPhone} autoFocus /></div>
        {msg && <div className={`alert${msg.ok ? ' ok' : ''}`}>{msg.text}</div>}
        <button className="btn block" disabled={busy}>{t('sendTempPassword')}</button>
        <Link to="/login" className="link center">{t('signIn')}</Link>
      </form>
    </div>
  );
}
