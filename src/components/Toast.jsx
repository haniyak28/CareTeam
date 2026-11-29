import { useEffect } from 'react';
import { useStore } from '../state/store';
import { Icon } from './ui';

/** Always-mounted status region so screen readers announce messages when they appear. */
export default function Toast() {
  const { state, dispatch } = useStore();
  const message = state.message;

  useEffect(() => {
    if (!message) return undefined;
    const id = setTimeout(() => dispatch({ type: 'CLEAR_MESSAGE' }), 9000);
    return () => clearTimeout(id);
  }, [message, dispatch]);

  return (
    <div className="toast-region" role="status" aria-live="polite" aria-atomic="true">
      {message && (
        <div className="toast" key={message.id}>
          <Icon name="check" size={20} strokeWidth={3} />
          <span>{message.text}</span>
          <button type="button" className="toast__close" onClick={() => dispatch({ type: 'CLEAR_MESSAGE' })} aria-label="Dismiss message">
            <Icon name="x" size={18} />
          </button>
        </div>
      )}
    </div>
  );
}
