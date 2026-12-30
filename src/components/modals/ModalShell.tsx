import type { ReactNode } from 'react';
import { CloseIcon } from '../../config/icons';

interface ModalShellProps {
  title?: string;
  onClose: () => void;
  children: ReactNode;
}

export function ModalShell({ title, onClose, children }: ModalShellProps) {
  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-box">
        {title && (
          <div className="row">
            <h3>{title}</h3>
            <button type="button" className="icon-btn" aria-label="Zamknij" onClick={onClose}>
              <CloseIcon />
            </button>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
