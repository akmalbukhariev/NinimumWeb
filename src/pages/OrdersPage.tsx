import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { shop } from '../api/shop';
import { canCancel, canConfirm, isCompleted, isTaxi, type OrderItem, type OrderSummary } from '../api/types';
import { IconCheck } from '../components/Icons';
import { Modal, Spinner, useToast } from '../components/ui';
import { dateTime, money, useT } from '../i18n';
import { useSession } from '../state/session';
import { SignInNeeded } from './CartPage';

const STATUS: Record<string, string> = {
  PENDING: 'OrderReceived', CONFIRMED: 'OrderConfirmed', PREPARING: 'BeingPrepared', READY: 'OrderReady',
  ON_THE_WAY: 'OutForDelivery', DELIVERED: 'Delivered', RETURNING: 'OrderReturning', RETURNED: 'OrderReturned', CANCELLED: 'OrderCancelled',
};
const STEPS = ['OrderStepPaid', 'OrderStepPacking', 'OrderStepReady', 'OrderStepOnTheWay', 'OrderStepDelivered'];
/** Which step (1–5) the order has reached; 0 for cancelled / returned orders (same as the app). */
const stepOf = (s?: string) => ({ PENDING: 1, CONFIRMED: 1, PREPARING: 2, READY: 3, ON_THE_WAY: 4, DELIVERED: 5 } as Record<string, number>)[s ?? ''] ?? 0;
const letters = (s: string) => (s.match(/\p{L}/gu) ?? []).length;

/** Asks for a written reason; "Tasdiqlash" works only after [minLetters] letters (same rule as the server). */
export function ReasonDialog({ title, label, minLetters, onClose, onConfirm, confirmText }: {
  title: string; label: string; minLetters: number; onClose: () => void; onConfirm: (text: string) => Promise<boolean>; confirmText?: string;
}) {
  const { t } = useT();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const enough = letters(text) >= minLetters;
  return (
    <Modal title={title} onClose={onClose}>
      <div className="field">
        <label>{label}</label>
        <textarea className="input" value={text} onChange={(e) => setText(e.target.value)} maxLength={500} autoFocus />
        {!enough && <span className="muted" style={{ fontSize: 13 }}>{t('min10').replace('10', String(minLetters))}</span>}
      </div>
      <div className="actions">
        <button className="btn ghost" onClick={onClose}>{t('back')}</button>
        <button className="btn" disabled={!enough || busy} onClick={async () => { setBusy(true); const ok = await onConfirm(text.trim()); setBusy(false); if (ok) onClose(); }}>{confirmText ?? t('confirm')}</button>
      </div>
    </Modal>
  );
}

function Timeline({ status }: { status?: string }) {
  const { t } = useT();
  const step = stepOf(status);
  if (step === 0) return null;
  return (
    <div className="timeline">
      {STEPS.map((k, i) => (
        <div key={k} className={`step${i < step ? ' on' : ''}`}>
          <span className="dot">{i < step && <IconCheck size={13} />}</span>
          <span>{t(k)}</span>
        </div>
      ))}
    </div>
  );
}

function OrderCard({ order, open, onChanged }: { order: OrderSummary; open: boolean; onChanged: () => void }) {
  const { t } = useT();
  const { userId } = useSession();
  const toast = useToast();
  const [items, setItems] = useState<OrderItem[] | null>(null);
  const [showItems, setShowItems] = useState(open);
  const [dialog, setDialog] = useState<'cancel' | 'problem' | 'delete' | null>(null);
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const number = `#${(order.orderNumber ?? String(order.orderId).padStart(6, '0')).replace(/^#/, '')}`;
  const unpaid = (order.paymentStatus ?? '').toUpperCase() !== 'PAID' && order.status === 'PENDING';
  const status = order.status ?? '';
  const pill = status === 'DELIVERED' ? 'done' : ['CANCELLED', 'RETURNED', 'RETURNING'].includes(status) ? 'bad' : '';

  useEffect(() => { if (open) ref.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, [open]);
  useEffect(() => {
    if (showItems && !items) shop.orderItems(userId, order.orderId).then((r) => setItems(r.ok ? r.data ?? [] : []));
  }, [showItems, items, userId, order.orderId]);

  const act = async (fn: () => Promise<{ ok: boolean; message?: string }>, done?: string) => {
    setBusy(true);
    const r = await fn();
    setBusy(false);
    if (!r.ok) { toast(r.message || t('errorGeneric')); return false; }
    if (done) toast(done);
    onChanged();
    return true;
  };

  const payAgain = async () => {
    setBusy(true);
    const link = await shop.paymeCheckout(order.orderId);
    setBusy(false);
    if (link.ok && link.data?.payment_url) window.location.assign(link.data.payment_url);
    else toast(link.message || t('CouldNotGetThePaymePaymentURL'));
  };

  return (
    <div className="order-card" ref={ref} style={open ? { borderColor: 'var(--red)' } : undefined}>
      <div className="top">
        <div>
          <div className="num">{t('orderNo', number)}</div>
          <div className="muted" style={{ fontSize: 13 }}>{dateTime(order.orderedAt)} · {order.productCount} {t('pieces')}</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span className={`status-pill ${pill}`}>{t(STATUS[status] ?? status)}</span>
          <b style={{ fontSize: 18, color: 'var(--ink)' }}>{money(order.totalPrice, t)}</b>
        </div>
      </div>

      {!isCompleted(order) && !unpaid && <Timeline status={status} />}

      {isTaxi(order) && (order.taxiCarNumber || order.taxiDriverPhone) && (
        <div className="panel" style={{ fontSize: 14 }}>
          <b>{t('taxiInfo')}</b>{order.taxiCompany ? ` · ${order.taxiCompany}` : ''} {order.taxiCarNumber ? ` · ${order.taxiCarNumber}` : ''}
          {order.taxiDriverPhone && <> · <a className="link" href={`tel:${order.taxiDriverPhone}`}>{order.taxiDriverPhone}</a></>}
        </div>
      )}
      {(order.partialRefundAmount ?? 0) > 0 && <div className="alert info">{t('partialRefund', money(order.partialRefundAmount, t))}</div>}

      {canConfirm(order) && (
        <div className="confirm-box">
          <b style={{ color: 'var(--ink)' }}>{t('receivedAsk')}</b>
          <div className="btns">
            <button className="btn green" disabled={busy} onClick={() => act(() => shop.deliveryReceived(order.orderId, isTaxi(order)), t('thanks'))}>{t('received')}</button>
            <button className="btn outline" disabled={busy} onClick={() => setDialog('problem')}>{t('problem')}</button>
          </div>
        </div>
      )}

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <button className="btn small ghost" onClick={() => setShowItems((s) => !s)}>{showItems ? t('hideProducts') : t('showProducts')}</button>
        {unpaid && <button className="btn small" disabled={busy} onClick={payAgain}>{t('payAgain')}</button>}
        {canCancel(order) && <button className="btn small outline" onClick={() => setDialog('cancel')}>{t('cancelOrder')}</button>}
        {isCompleted(order) && <button className="btn small light" onClick={() => setDialog('delete')}>{t('removeFromHistory')}</button>}
      </div>

      {showItems && (
        <div className="order-items">
          {!items ? <Spinner /> : items.map((it) => (
            <Link key={it.orderItemId ?? it.productId} to={`/product/${it.productId}`} className="mini-line">
              {it.productImageUrl ? <img src={it.productImageUrl} alt="" /> : <span />}
              <div><div style={{ color: 'var(--ink)' }}>{it.productName}</div><div className="muted">{it.quantity} × {money(it.unitPrice, t)}</div></div>
              <b>{money(it.totalPrice, t)}</b>
            </Link>
          ))}
        </div>
      )}

      {dialog === 'cancel' && (
        <ReasonDialog
          title={t('cancelReasonTitle')} label={t('cancelReason')} minLetters={10} onClose={() => setDialog(null)}
          onConfirm={(text) => act(() => (unpaid ? shop.cancelUnpaidOrder(userId, order.orderId, text) : shop.cancelOrder(userId, order.orderId, text)))}
        />
      )}
      {dialog === 'problem' && (
        <ReasonDialog
          title={t('problemTitle')} label={t('problemTitle')} minLetters={3} confirmText={t('send')} onClose={() => setDialog(null)}
          onConfirm={(text) => act(() => shop.deliveryProblem(order.orderId, isTaxi(order), text), t('sent'))}
        />
      )}
      {dialog === 'delete' && (
        <Modal title={t('removeFromHistory')} onClose={() => setDialog(null)}>
          <p style={{ margin: 0 }}>{t('removeAsk')}</p>
          <div className="actions">
            <button className="btn ghost" onClick={() => setDialog(null)}>{t('back')}</button>
            <button className="btn" disabled={busy} onClick={async () => { if (await act(() => shop.deleteOrderHistory(userId, order.orderId))) setDialog(null); }}>{t('confirm')}</button>
          </div>
        </Modal>
      )}
    </div>
  );
}

export function OrdersPage() {
  const { t } = useT();
  const { signedIn, userId } = useSession();
  const [params] = useSearchParams();
  const openId = Number(params.get('open') ?? 0);
  const [orders, setOrders] = useState<OrderSummary[] | null>(null);
  const [tab, setTab] = useState<'active' | 'done'>('active');
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    const r = await shop.orders(userId);
    if (r.ok) { setOrders(r.data ?? []); setError(false); } else { setError(true); setOrders((o) => o ?? []); }
  }, [userId]);

  useEffect(() => {
    document.title = `${t('orders')} — Ninimum`;
    if (!signedIn) return;
    load();
    const id = window.setInterval(() => { if (document.visibilityState === 'visible') load(); }, 15000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signedIn, load]);

  useEffect(() => {
    if (openId && orders) {
      const o = orders.find((x) => x.orderId === openId);
      if (o && isCompleted(o)) setTab('done');
    }
  }, [openId, orders]);

  if (!signedIn) return <SignInNeeded text={t('signInToSee')} />;

  const list = (orders ?? []).filter((o) => (tab === 'done' ? isCompleted(o) : !isCompleted(o)));
  return (
    <div className="container" style={{ maxWidth: 900 }}>
      <h1 className="page-title">{t('orders')}</h1>
      <div className="seg">
        <button className={tab === 'active' ? 'on' : ''} onClick={() => setTab('active')}>{t('active')}</button>
        <button className={tab === 'done' ? 'on' : ''} onClick={() => setTab('done')}>{t('completed')}</button>
      </div>
      {!orders ? <Spinner /> : (
        <>
          {error && <div className="alert" style={{ marginBottom: 12 }}>{t('errorNetwork')}</div>}
          {list.length === 0 ? (
            <div className="empty"><h3>{t('noOrders')}</h3><Link className="btn" to="/">{t('toShopping')}</Link></div>
          ) : (
            <div className="orders-list">
              {list.map((o) => <OrderCard key={o.orderId} order={o} open={o.orderId === openId} onChanged={load} />)}
            </div>
          )}
        </>
      )}
    </div>
  );
}
