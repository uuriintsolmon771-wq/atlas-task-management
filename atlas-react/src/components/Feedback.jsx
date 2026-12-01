import { createContext, useCallback, useContext, useState } from "react";

export function Spinner() {
  return <div className="spinner" role="status" aria-label="Loading" />;
}

export function ErrorBox({ message, onRetry }) {
  return (
    <div className="state-box">
      <p>{message}</p>
      {onRetry && <button className="btn-outline" onClick={onRetry}>Дахин оролдох</button>}
    </div>
  );
}

// ---- Notification (toast) ----
const ToastCtx = createContext(null);
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const push = useCallback((message, type = "success") => {
    const id = Math.random().toString(36).slice(2);
    setItems((l) => [...l, { id, message, type }]);
    setTimeout(() => setItems((l) => l.filter((t) => t.id !== id)), 3500);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toasts" aria-live="polite">
        {items.map((t) => <div key={t.id} className={`toast ${t.type}`}>{t.message}</div>)}
      </div>
    </ToastCtx.Provider>
  );
}

// ---- Баталгаажуулах цонх (FR-07) ----
export function ConfirmDialog({ title, message, confirmText = "Устгах", busy, onConfirm, onCancel }) {
  return (
    <div className="modal-bg" onClick={onCancel}>
      <div className="modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <h3>{title}</h3>
        <p>{message}</p>
        <div className="modal-actions">
          <button className="btn-outline" onClick={onCancel} disabled={busy}>Болих</button>
          <button className="btn-primary" style={{ background: "#dc2626" }} onClick={onConfirm} disabled={busy}>
            {busy ? "..." : confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
