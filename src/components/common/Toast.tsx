import { memo } from 'react';

interface ToastProps {
  message: string | null;
}

export const Toast = memo(function Toast({ message }: ToastProps) {
  if (!message) return null;
  return (
    <div className="toast" role="status" aria-live="polite">
      {message}
    </div>
  );
});
