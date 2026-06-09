import { useEffect } from 'react';
import { useToast } from '../context/ToastContext';
import '../styles/toast.css';

export default function Toast() {
  const { toasts, removeToast, error, warning, info } = useToast();

  useEffect(() => {
    // Listen for API errors
    const handleApiError = (event) => {
      const { message, type = 'error' } = event.detail;
      if (type === 'error') {
        error(message);
      } else if (type === 'warning') {
        warning(message);
      } else {
        info(message);
      }
    };

    window.addEventListener('api-error', handleApiError);

    return () => {
      window.removeEventListener('api-error', handleApiError);
    };
  }, [error, warning, info]);

  return (
    <div className="toast-container">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast toast-${toast.type}`}>
          <div className="toast-content">
            <span className="toast-message">{toast.message}</span>
            <button 
              className="toast-close" 
              onClick={() => removeToast(toast.id)}
              aria-label="Close notification"
            >
              ×
            </button>
          </div>
          <div className="toast-progress" style={{animationDuration: `${toast.duration}ms`}} />
        </div>
      ))}
    </div>
  );
}
