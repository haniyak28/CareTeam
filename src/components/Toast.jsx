import { useEffect } from 'react';
import { useStore } from '../state/store';
import { Icon } from './ui';

/**
 * Always-mounted live region so confirmations and errors are announced. Sits above the tab bar
 * (never over controls). Errors use role=alert; confirmations may carry an Undo action.
 */
export default function Toast() {
  const { toast, dismissToast } = useStore();

  useEffect(() => {
    if (!toast) return undefined;
    const id = setTimeout(dismissToast, toast.duration ?? (toast.tone === 'error' ? 12000 : 9000));
    return () => clearTimeout(id);
  }, [toast, dismissToast]);

  return (
    <div className="toast-region" role={toast?.tone === 'error' ? 'alert' : 'status'} aria-live={toast?.tone === 'error' ? 'assertive' : 'polite'} aria-atomic="true">
      {toast && (
        <div className={`toast toast--${toast.tone}`} key={toast.id}>
          <Icon name={toast.tone === 'error' ? 'alert' : toast.tone === 'info' ? 'bell' : 'check'} size={20} strokeWidth={toast.tone === 'ok' ? 3 : 2} />
          <span>{toast.text}</span>
          {toast.action && (
            <button type="button" className="toast__action" onClick={() => { dismissToast(); toast.action.run(); }}>{toast.action.label}</button>
          )}
          <button type="button" className="toast__close" onClick={dismissToast} aria-label="Dismiss message"><Icon name="x" size={18} /></button>
        </div>
      )}
    </div>
  );
}
