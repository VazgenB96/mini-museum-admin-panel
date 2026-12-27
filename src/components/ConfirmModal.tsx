'use client';

import { AlertTriangle } from 'lucide-react';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  busy?: boolean;
  checkboxLabel?: string;
  checkboxDescription?: string;
  checkboxChecked?: boolean;
  onCheckboxChange?: (checked: boolean) => void;
  onCancel: () => void;
  onConfirm: () => void;
}

export default function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = 'Delete',
  busy = false,
  checkboxLabel,
  checkboxDescription,
  checkboxChecked = true,
  onCheckboxChange,
  onCancel,
  onConfirm,
}: ConfirmModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1C2B21]/45 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white rounded-2xl border border-[#2F4838]/15 w-full max-w-sm p-5 shadow-2xl animate-fade space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-ink-900">{title}</h3>
            <p className="text-xs text-ink-500 mt-1 leading-relaxed">{message}</p>
          </div>
        </div>

        {checkboxLabel && onCheckboxChange && (
          <label className="flex items-start gap-2.5 p-3 rounded-xl bg-[#F7F6F1] border border-[#2F4838]/12 cursor-pointer">
            <input
              type="checkbox"
              checked={checkboxChecked}
              onChange={(e) => onCheckboxChange(e.target.checked)}
              className="mt-0.5 w-4 h-4 accent-[#2F4838] rounded shrink-0"
            />
            <div className="min-w-0">
              <div className="text-xs font-medium text-ink-900">{checkboxLabel}</div>
              {checkboxDescription && (
                <div className="text-[11px] text-ink-500 mt-0.5">
                  {checkboxDescription}
                </div>
              )}
            </div>
          </label>
        )}

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#2F4838]/10">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="px-3.5 py-2 rounded-lg text-xs font-medium text-ink-700 hover:bg-[#F7F6F1] transition disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-sm transition disabled:opacity-60"
          >
            {busy ? 'Working...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
