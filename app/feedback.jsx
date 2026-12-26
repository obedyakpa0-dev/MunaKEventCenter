'use client';

import { useEffect, useRef } from 'react';

export function Spinner({ label = 'Loading' }) {
  return <span className="spinner" role="img" aria-label={label} />;
}

export function LoadingState({ label = 'Loading…' }) {
  return <div className="loading-state" role="status" aria-live="polite"><Spinner label={label} /><span>{label}</span></div>;
}

export function Feedback({ message, type = 'info' }) {
  if (!message) return null;
  return <p className={`feedback feedback-${type}`} role={type === 'error' ? 'alert' : 'status'} aria-live={type === 'error' ? 'assertive' : 'polite'}>{message}</p>;
}

export function ConfirmDialog({ open, title, description, confirmLabel = 'Confirm', busy = false, danger = false, onCancel, onConfirm }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  return <dialog ref={dialogRef} className="confirm-dialog" aria-labelledby="confirm-title" aria-describedby="confirm-description" onCancel={(event) => { event.preventDefault(); if (!busy) onCancel(); }} onClick={(event) => { if (event.target === event.currentTarget && !busy) onCancel(); }}>
    <h2 id="confirm-title">{title}</h2>
    <p id="confirm-description">{description}</p>
    <div className="confirm-actions">
      <button type="button" className="button button-outline" onClick={onCancel} disabled={busy}>Keep it</button>
      <button type="button" className={`button ${danger ? 'button-danger' : 'button-dark'}`} onClick={onConfirm} disabled={busy}>{busy && <Spinner label="Working" />}{busy ? 'Please wait…' : confirmLabel}</button>
    </div>
  </dialog>;
}
