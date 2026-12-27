'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Loader2, RefreshCw, Trash2, X } from 'lucide-react';
import type { Category, ComponentDetail } from '@/types';
import { CATEGORIES } from '@/lib/constants';

interface EditDetailModalProps {
  component: ComponentDetail | null;
  onClose: () => void;
  onSaved: (updated: ComponentDetail, previousId: string) => void;
  onToast: (message: string, type?: 'success' | 'error') => void;
}

export default function EditDetailModal({
  component,
  onClose,
  onSaved,
  onToast,
}: EditDetailModalProps) {
  const [id, setId] = useState('');
  const [category, setCategory] = useState<Category>(CATEGORIES[0]);
  const [title, setTitle] = useState('');
  const [count, setCount] = useState('0');
  const [usedCount, setUsedCount] = useState('0');
  const [cost, setCost] = useState('0');
  const [note, setNote] = useState('');
  const [onWay, setOnWay] = useState(false);
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoPublicId, setPhotoPublicId] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!component) return;
    setId(component.id);
    setCategory(component.category);
    setTitle(component.title);
    setCount(String(component.count));
    setUsedCount(String(component.usedCount));
    setCost(String(component.cost));
    setNote(component.note || '');
    setOnWay(component.onWay);
    setPhotoUrl(component.photoUrl || '');
    setPhotoPublicId(component.photoPublicId || '');
  }, [component]);

  if (!component) return null;

  const prefix = id.split('-')[0] || id.slice(0, 2);

  async function handlePhotoChange(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/upload', { method: 'POST', body: formData });
      const data = (await res.json()) as {
        url?: string;
        publicId?: string;
        error?: string;
      };
      if (!res.ok || !data.url) {
        onToast(data.error || 'Failed to upload image', 'error');
        return;
      }
      setPhotoUrl(data.url);
      setPhotoPublicId(data.publicId || '');
      onToast('Photo updated — click Save Changes to apply');
    } catch {
      onToast('Network error while uploading photo', 'error');
    } finally {
      setUploading(false);
    }
  }

  function handleClearPhoto() {
    setPhotoUrl('');
    setPhotoPublicId('');
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!component) return;
    const normalizedId = id.trim().toUpperCase();
    if (!normalizedId || !title.trim()) {
      onToast('ID and Detail Name are required', 'error');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(
        `/api/components/${encodeURIComponent(component.id)}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: normalizedId,
            category,
            title: title.trim(),
            count: Math.max(0, parseInt(count || '0', 10) || 0),
            usedCount: Math.max(0, parseInt(usedCount || '0', 10) || 0),
            cost: Math.max(0, parseInt(cost || '0', 10) || 0),
            note: note.trim(),
            onWay,
            photoUrl,
            photoPublicId,
          }),
        }
      );

      const data = (await res.json()) as {
        component?: ComponentDetail;
        error?: string;
      };
      if (!res.ok || !data.component) {
        onToast(data.error || 'Failed to update detail', 'error');
        return;
      }

      onSaved(data.component, component.id);
    } catch {
      onToast('Network error while updating detail', 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1C2B21]/45 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white rounded-2xl border border-[#2F4838]/15 w-full max-w-lg max-h-[88vh] overflow-y-auto shadow-2xl animate-fade">
        <div className="sticky top-0 bg-white/95 backdrop-blur px-5 py-4 border-b border-[#2F4838]/10 flex items-center justify-between z-10">
          <div>
            <h2 className="text-base font-semibold text-ink-900">Edit Detail</h2>
            <p className="text-[11px] text-ink-500">
              Changing ID automatically updates references in past orders
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close edit modal"
            className="w-8 h-8 rounded-lg hover:bg-[#F7F6F1] text-ink-500 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Photo preview + Change / Remove */}
          <div className="flex items-center gap-3.5 p-3.5 rounded-xl bg-[#F7F6F1] border border-dashed border-[#2F4838]/25">
            <div className="w-16 h-16 rounded-xl bg-white border border-[#2F4838]/15 flex items-center justify-center overflow-hidden shrink-0 font-semibold text-[#2F4838]">
              {uploading ? (
                <Loader2 className="w-5 h-5 animate-spin text-[#2F4838]" />
              ) : photoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={photoUrl}
                  alt={title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="font-serif text-sm">{prefix}</span>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-semibold text-ink-900 mb-1.5">
                Detail Photo
              </div>
              <div className="flex flex-wrap gap-2">
                <label className="cursor-pointer px-2.5 py-1.5 rounded-lg bg-white border border-[#2F4838]/30 text-[#2F4838] hover:bg-[#2F4838] hover:text-white text-[11px] font-medium transition inline-flex items-center gap-1">
                  <RefreshCw className="w-3 h-3" />
                  <span>{uploading ? 'Uploading...' : 'Change'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    disabled={uploading}
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      void handlePhotoChange(file);
                      e.target.value = '';
                    }}
                  />
                </label>
                {photoUrl && (
                  <button
                    type="button"
                    onClick={handleClearPhoto}
                    className="px-2.5 py-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 text-[11px] font-medium transition inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Remove</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="edit-id"
                className="block text-[11px] font-medium text-ink-700 mb-1"
              >
                ID *
              </label>
              <input
                id="edit-id"
                required
                value={id}
                onChange={(e) => setId(e.target.value)}
                className="w-full h-9 px-3 text-xs font-semibold uppercase text-[#2F4838] rounded-lg bg-[#F7F6F1] border border-[#2F4838]/20 focus:bg-white focus:border-[#2F4838] focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="edit-cat"
                className="block text-[11px] font-medium text-ink-700 mb-1"
              >
                Category *
              </label>
              <select
                id="edit-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as Category)}
                className="w-full h-9 px-3 text-xs rounded-lg bg-[#F7F6F1] border border-[#2F4838]/15 focus:bg-white focus:border-[#2F4838] focus:outline-none"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="edit-title"
              className="block text-[11px] font-medium text-ink-700 mb-1"
            >
              Detail Name *
            </label>
            <input
              id="edit-title"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full h-9 px-3 text-xs rounded-lg bg-[#F7F6F1] border border-[#2F4838]/15 focus:bg-white focus:border-[#2F4838] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <label
                htmlFor="edit-count"
                className="block text-[10px] font-medium text-ink-500 mb-1"
              >
                Remaining Count
              </label>
              <input
                id="edit-count"
                type="number"
                min={0}
                value={count}
                onChange={(e) => setCount(e.target.value)}
                className="w-full h-9 px-2.5 text-xs tabular-nums rounded-lg bg-[#F7F6F1] border border-[#2F4838]/15 focus:bg-white focus:border-[#2F4838] focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="edit-used"
                className="block text-[10px] font-medium text-ink-500 mb-1"
              >
                Used Count
              </label>
              <input
                id="edit-used"
                type="number"
                min={0}
                value={usedCount}
                onChange={(e) => setUsedCount(e.target.value)}
                className="w-full h-9 px-2.5 text-xs tabular-nums rounded-lg bg-[#F7F6F1] border border-[#2F4838]/15 focus:bg-white focus:border-[#2F4838] focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="edit-cost"
                className="block text-[10px] font-medium text-ink-500 mb-1"
              >
                Unit Cost (֏)
              </label>
              <input
                id="edit-cost"
                type="number"
                min={0}
                value={cost}
                onChange={(e) => setCost(e.target.value)}
                className="w-full h-9 px-2.5 text-xs tabular-nums rounded-lg bg-[#F7F6F1] border border-[#2F4838]/15 focus:bg-white focus:border-[#2F4838] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="edit-note"
              className="block text-[11px] font-medium text-ink-700 mb-1"
            >
              Note
            </label>
            <textarea
              id="edit-note"
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full p-2.5 text-xs rounded-lg bg-[#F7F6F1] border border-[#2F4838]/15 focus:bg-white focus:border-[#2F4838] focus:outline-none resize-none"
            />
          </div>

          <label className="flex items-center justify-between p-3 rounded-xl bg-[#F7F6F1] border border-[#2F4838]/10 cursor-pointer">
            <span className="text-xs font-medium text-ink-900">On The Way</span>
            <input
              type="checkbox"
              checked={onWay}
              onChange={(e) => setOnWay(e.target.checked)}
              className="w-4 h-4 accent-[#2F4838] rounded"
            />
          </label>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#2F4838]/10">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-medium text-ink-700 hover:bg-[#F7F6F1] transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || uploading}
              className="px-5 py-2 rounded-lg bg-[#2F4838] hover:bg-[#23372A] text-white text-xs font-medium shadow-sm transition disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
