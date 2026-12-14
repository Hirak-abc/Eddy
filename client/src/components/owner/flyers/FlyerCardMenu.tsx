import { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, MoreVertical, Trash2 } from 'lucide-react';

interface FlyerCardMenuProps {
  /** Omit when the flyer cannot be shared yet (still generating or failed). */
  shared?: boolean;
  disabled?: boolean;
  onToggleShare?: (shared: boolean) => void;
  onDelete: () => void;
}

/** Three-dot menu on a flyer card: share to the Eddy feed, or delete. */
export const FlyerCardMenu = ({ shared, disabled, onToggleShare, onDelete }: FlyerCardMenuProps) => {
  const [open, setOpen] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = () => {
      setOpen(false);
      setConfirmingDelete(false);
    };
    const handlePointer = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) close();
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    document.addEventListener('mousedown', handlePointer);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handlePointer);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const choose = (action: () => void) => {
    setOpen(false);
    setConfirmingDelete(false);
    action();
  };

  const itemClass =
    'flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors';

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-label="Flyer options"
        aria-haspopup="menu"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => setOpen((value) => !value)}
        className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-950/70 text-white shadow transition-colors hover:bg-slate-950/90 disabled:opacity-50"
      >
        <MoreVertical size={16} />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 z-20 mt-2 w-60 rounded-xl border border-slate-200 bg-white p-1.5 text-slate-700 shadow-xl"
        >
          {confirmingDelete ? (
            <div className="space-y-2 p-2">
              <p className="text-xs leading-relaxed text-slate-600">
                Delete this flyer? It disappears now and is permanently removed after 48 hours.
                Posts already on Facebook or Instagram stay there.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(false)}
                  className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => choose(onDelete)}
                  className="flex-1 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                >
                  Delete
                </button>
              </div>
            </div>
          ) : (
            <>
              {shared !== undefined && onToggleShare && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => choose(() => onToggleShare(!shared))}
                  className={`${itemClass} hover:bg-slate-50`}
                >
                  {shared ? <EyeOff size={15} /> : <Eye size={15} />}
                  {shared ? 'Remove from Eddy feed' : 'Publish to Eddy feed'}
                </button>
              )}
              <button
                type="button"
                role="menuitem"
                onClick={() => setConfirmingDelete(true)}
                className={`${itemClass} text-rose-600 hover:bg-rose-50`}
              >
                <Trash2 size={15} />
                Delete flyer
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
};
