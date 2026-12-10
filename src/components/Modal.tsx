import { useEffect, useRef, type ReactNode } from 'react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  labelledBy: string;
  className?: string;
  children: ReactNode;
}

/** Diálogo modal nativo (<dialog>): foco atrapado, Esc para cerrar y clic fuera para cerrar. */
export function Modal({ open, onClose, labelledBy, className = '', children }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className={`modal ${className}`}
      aria-labelledby={labelledBy}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      {open && <div className="modal__content">{children}</div>}
    </dialog>
  );
}

export interface ConfirmRequest {
  title: string;
  message: ReactNode;
  confirmLabel: string;
  tone: 'primary' | 'danger';
  icon: ReactNode;
  onConfirm: () => void;
}

/** Pantalla de "¿Estás seguro?" antes de acciones que cambian mucho progreso. */
export function ConfirmDialog({ request, onClose }: { request: ConfirmRequest | null; onClose: () => void }) {
  return (
    <Modal open={request !== null} onClose={onClose} labelledBy="confirm-title" className="modal--confirm">
      {request && (
        <>
          <div className={`modal__icon modal__icon--${request.tone}`} aria-hidden="true">
            {request.icon}
          </div>
          <h2 id="confirm-title" className="modal__title">
            {request.title}
          </h2>
          <p className="modal__text">{request.message}</p>
          <div className="modal__actions">
            <button type="button" className="btn btn--ghost" onClick={onClose} autoFocus>
              Cancelar
            </button>
            <button
              type="button"
              className={request.tone === 'danger' ? 'btn btn--danger-solid' : 'btn btn--primary'}
              onClick={() => {
                request.onConfirm();
                onClose();
              }}
            >
              {request.confirmLabel}
            </button>
          </div>
        </>
      )}
    </Modal>
  );
}
