import { useEffect } from 'react';
import { CheckCircle2, Info, X } from 'lucide-react';

export interface ToastMessage {
  id: number;
  message: string;
  tone?: 'success' | 'info';
  actionLabel?: string;
  onAction?: () => void;
}

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  useEffect(() => {
    if (!toast) return;
    const duration = toast.onAction ? 6000 : 3500;
    const timer = window.setTimeout(onDismiss, duration);
    return () => window.clearTimeout(timer);
  }, [toast, onDismiss]);

  if (!toast) return null;

  const isSuccess = toast.tone !== 'info';

  return (
    <div
      className="fixed bottom-4 right-4 left-4 sm:left-auto z-50 flex justify-center sm:justify-end pointer-events-none"
      role="status"
      aria-live="polite"
    >
      <div className="pointer-events-auto max-w-md w-full sm:w-auto flex items-center gap-3 px-4 py-3 rounded-xl bg-slate-900 text-white border border-slate-700 shadow-lg text-sm">
        {isSuccess ? (
          <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" aria-hidden="true" />
        ) : (
          <Info className="w-4 h-4 text-slate-300 shrink-0" aria-hidden="true" />
        )}
        <span className="flex-1 min-w-0 leading-snug">{toast.message}</span>
        {toast.actionLabel && toast.onAction && (
          <button
            type="button"
            onClick={() => {
              toast.onAction?.();
              onDismiss();
            }}
            className="min-h-[36px] px-2.5 py-1 rounded-md text-xs font-semibold text-teal-300 hover:text-teal-200 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-teal-400 transition-colors whitespace-nowrap shrink-0"
          >
            {toast.actionLabel}
          </button>
        )}
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-md text-slate-400 hover:text-white hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-teal-400 transition-colors shrink-0"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
