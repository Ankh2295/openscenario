import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

export function Modal({
  open,
  title,
  onClose,
  children,
  id,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  id: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog?.open) dialog?.showModal();
    else if (!open && dialog?.open) dialog.close();
  }, [open]);
  return (
    <dialog ref={ref} className="modal" aria-labelledby={`${id}-title`} onClose={onClose}>
      <button
        className="icon-button modal-close"
        aria-label="Close dialog"
        onClick={() => ref.current?.close()}
      >
        <X size={19} />
      </button>
      <span className="eyebrow">YOUR NEXT CHAPTER</span>
      <h2 id={`${id}-title`}>{title}</h2>
      {children}
    </dialog>
  );
}
