import { X } from 'lucide-react';

interface ConfirmModalProps {
  title: string;
  message: string;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  title,
  message,
  confirmLabel,
  danger = true,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div
        role="dialog"
        aria-label={title}
        className="w-[min(360px,92vw)] rounded-2xl border border-[var(--border)] bg-[var(--surface-solid)] text-[var(--ink)] p-5 shadow-2xl flex flex-col gap-3"
      >
        <h3 className="font-display text-lg font-bold">{title}</h3>
        <p className="text-xs text-[var(--ink-muted)] leading-relaxed">{message}</p>
        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="h-9 px-4 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] text-xs font-semibold hover:bg-[var(--surface-hover)] cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`h-9 px-4 rounded-xl text-xs font-semibold cursor-pointer ${
              danger
                ? 'bg-[var(--danger)] text-white hover:opacity-90'
                : 'bg-[var(--accent)] text-[var(--accent-ink)] hover:opacity-90'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function BlockListModal({
  total,
  items,
  onClose,
}: {
  total: number;
  items: Array<{ name: string; count: number }>;
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-label="Lista de peças"
        className="w-[min(380px,92vw)] max-h-[70vh] rounded-2xl border border-[var(--border)] bg-[var(--surface-solid)] text-[var(--ink)] p-4 shadow-2xl flex flex-col gap-3"
      >
        <div className="flex items-center justify-between border-b border-[var(--border)] pb-2">
          <div>
            <h3 className="font-display text-lg font-bold leading-none">Lista de peças</h3>
            <span className="text-[11px] text-[var(--ink-muted)] tabular-nums">
              {total} peças no total
            </span>
          </div>
          <button
            type="button"
            aria-label="Fechar lista"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="overflow-y-auto panel-scroll flex flex-col gap-1">
          {items.length === 0 ? (
            <p className="text-xs text-[var(--ink-muted)] py-6 text-center">
              Nenhuma peça no mapa ainda.
            </p>
          ) : (
            items.map((it) => (
              <div
                key={it.name}
                className="flex items-center justify-between py-1.5 px-2.5 rounded-lg bg-[var(--surface-muted)] text-xs"
              >
                <span>{it.name}</span>
                <span className="font-bold tabular-nums">{it.count}×</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
