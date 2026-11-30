import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { shop } from '../api/shop';
import { ReasonDialog } from './OrdersPage';
import { Spinner, useToast } from '../components/ui';
import { useT } from '../i18n';
import { useSession } from '../state/session';
import { SignInNeeded } from './CartPage';

type State = 'checking' | 'paid' | 'waiting' | 'failed';

/** Payme sends the customer back here (https://ninimum.uz/payment/order/<id>). Checks every 2 s for a minute. */
export function PaymentPage() {
  const { kind, id } = useParams();
  const orderId = Number(id);
  const { t } = useT();
  const { signedIn, userId } = useSession();
  const navigate = useNavigate();
  const toast = useToast();
  const [state, setState] = useState<State>('checking');
  const [reason, setReason] = useState<number | undefined>();
  const [number, setNumber] = useState('');
  const [busy, setBusy] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const tries = useRef(0);

  useEffect(() => {
    if (!signedIn || kind !== 'order') return;
    let stop = false;
    const check = async () => {
      const r = await shop.paymentStatus(userId, orderId);
      if (stop) return;
      const s = (r.data?.paymentStatus ?? '').toUpperCase();
      if (r.data?.orderNumber) setNumber(r.data.orderNumber);
      if (s === 'PAID') { setState('paid'); return; }
      if (s === 'FAILED' || s === 'CANCELLED') { setReason(r.data?.paymentReason); setState('failed'); return; }
      tries.current += 1;
      if (tries.current >= 30) { setState('waiting'); return; }
      if (tries.current >= 3) setState('waiting');
      window.setTimeout(check, 2000);
    };
    check();
    return () => { stop = true; };
  }, [signedIn, userId, orderId, kind]);

  if (!signedIn) return <SignInNeeded text={t('signInToSee')} />;

  if (kind !== 'order') {
    return (
      <div className="container empty">
        <h3>{t('paymentChecking')}</h3>
        <Link className="btn" to="/profile">{t('profile')}</Link>
      </div>
    );
  }

  const payAgain = async () => {
    setBusy(true);
    const link = await shop.paymeCheckout(orderId);
    setBusy(false);
    if (link.ok && link.data?.payment_url) window.location.assign(link.data.payment_url);
    else toast(link.message || t('CouldNotGetThePaymePaymentURL'));
  };

  const shownNumber = number ? `#${number.replace(/^#/, '')}` : `#${String(orderId).padStart(6, '0')}`;

  return (
    <div className="container" style={{ maxWidth: 560 }}>
      <div className="auth-card" style={{ marginTop: 40, alignItems: 'center', textAlign: 'center' }}>
        {state === 'checking' && <><Spinner /><h2>{t('paymentChecking')}</h2></>}
        {state === 'paid' && (
          <>
            <div style={{ width: 72, height: 72, borderRadius: '50%', background: 'var(--green-soft)', color: 'var(--green)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 38 }}>✓</div>
            <h2>{t('paymentPaid')}</h2>
            <p className="muted">{t('paymentPaidText', shownNumber)}</p>
            <button className="btn block" onClick={() => navigate(`/orders?open=${orderId}`)}>{t('toOrders')}</button>
            <Link className="btn block ghost" to="/">{t('toShopping')}</Link>
          </>
        )}
        {(state === 'waiting' || state === 'failed') && (
          <>
            <h2>{state === 'failed' ? t('paymentFailed') : t('paymentWaiting')}</h2>
            <p className="muted">{state === 'failed' && reason && reason >= 1 && reason <= 5 ? t(`reason${reason}`) : t('paymentWaitingText')}</p>
            {state === 'waiting' && <button className="btn block ghost" onClick={() => { tries.current = 0; setState('checking'); window.location.reload(); }}>{t('retry')}</button>}
            <button className="btn block" disabled={busy} onClick={payAgain}>{t('payAgain')}</button>
            <button className="btn block outline" onClick={() => setCancelling(true)}>{t('cancelOrder')}</button>
          </>
        )}
      </div>
      {cancelling && (
        <ReasonDialog
          title={t('cancelReasonTitle')}
          label={t('cancelReason')}
          minLetters={10}
          onClose={() => setCancelling(false)}
          onConfirm={async (text) => {
            const r = await shop.cancelUnpaidOrder(userId, orderId, text);
            if (!r.ok) { toast(r.message || t('errorGeneric')); return false; }
            navigate('/orders');
            return true;
          }}
        />
      )}
    </div>
  );
}
