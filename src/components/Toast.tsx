'use client';

import { AlertCircle, CheckCircle2, X } from 'lucide-react';

export interface ToastState {
  id: number;
  message: string;
  type: 'success' | 'error';
}

interface ToastProps {
  toast: ToastState | null;
  onDismiss: () => void;
}

export default function Toast({ toast, onDismiss }: ToastProps) {
  if (!toast) return null;

  const isError = toast.type === 'error';

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 lg:bottom-6 right-4 left-4 sm:left-auto z-50 flex items-center justify-between gap-2.5 bg-[#1C2B21] text-white text-xs font-medium px-4 py-2.5 rounded-xl shadow-lg border border-[#B59150]/30 animate-fade max-w-md"
    >
      <div className="flex items-center gap-2 min-w-0">
        {isError ? (
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
        ) : (
          <CheckCircle2 className="w-4 h-4 text-[#B59150] shrink-0" />
        )}
        <span className="truncate">{toast.message}</span>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="text-white/60 hover:text-white transition shrink-0"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
