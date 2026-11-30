import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { IconClose } from './Icons';

type Toast = { text: string; link?: { to: string; label: string } };
const ToastContext = createContext<(t: Toast | string) => void>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);
  const timer = useRef<number>(0);
  const show = useCallback((t: Toast | string) => {
    setToast(typeof t === 'string' ? { text: t } : t);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setToast(null), 3500);
  }, []);
  return (
    <ToastContext.Provider value={show}>
      {children}
      {toast && (
        <div className="toast" role="status">
          <span>{toast.text}</span>
          {toast.link && <Link to={toast.link.to} onClick={() => setToast(null)}>{toast.link.label}</Link>}
        </div>
      )}
    </ToastContext.Provider>
  );
}
export const useToast = () => useContext(ToastContext);

export function Modal({ title, onClose, children, wide }: { title?: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', key);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', key); document.body.style.overflow = overflow; };
  }, [onClose]);
  return (
    <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={`modal${wide ? ' wide' : ''}`} role="dialog" aria-modal="true">
        <div className="head">
          <h3>{title}</h3>
          <button className="icon-btn" onClick={onClose} aria-label="close"><IconClose /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Qty({ value, max, onChange, small }: { value: number; max?: number; onChange: (v: number) => void; small?: boolean }) {
  const limit = max != null && max > 0 ? max : 999;
  return (
    <div className={`qty${small ? ' small' : ''}`}>
      <button type="button" disabled={value <= 1} onClick={() => onChange(value - 1)} aria-label="−">−</button>
      <span>{value}</span>
      <button type="button" disabled={value >= limit} onClick={() => onChange(value + 1)} aria-label="+">+</button>
    </div>
  );
}

export const Spinner = () => <div className="spinner" aria-label="loading" />;

/** Removes the Uzbek apostrophe variants so names compare well. */
export const initials = (name?: string) => (name ?? '?').trim().charAt(0).toUpperCase() || '?';
