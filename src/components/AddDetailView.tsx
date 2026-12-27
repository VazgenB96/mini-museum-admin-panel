'use client';

import { useState, type FormEvent } from 'react';
import { ArrowLeft, ImagePlus, Loader2, Trash2, Upload } from 'lucide-react';
import type { Category, ComponentDetail } from '@/types';
import { CATEGORIES } from '@/lib/constants';

interface AddDetailViewProps {
  onBack: () => void;
  onCreated: (component: ComponentDetail) => void;
  onToast: (message: string, type?: 'success' | 'error') => void;
}

export default function AddDetailView({
  onBack,
  onCreated,
  onToast,
}: AddDetailViewProps) {
  const [category, setCategory] = useState<Category>(CATEGORIES[0]);
  const [id, setId] = useState('');
  const [title, setTitle] = useState('');
  const [count, setCount] = useState('10');
  const [usedCount, setUsedCount] = useState('0');
  const [cost, setCost] = useState('0');
  const [note, setNote] = useState('');
  const [onWay, setOnWay] = useState(false);

  const [photoUrl, setPhotoUrl] = useState('');
  const [photoPublicId, setPhotoPublicId] = useState('');
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handlePhotoUpload(file: File | undefined) {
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

      // Clean up previously uploaded unsaved photo if replacing
      if (photoPublicId) {
        void fetch('/api/upload', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ publicId: photoPublicId }),
        });
      }

      setPhotoUrl(data.url);
      setPhotoPublicId(data.publicId || '');
      onToast('Photo uploaded');
    } catch {
      onToast('Network error while uploading photo', 'error');
    } finally {
      setUploading(false);
    }
  }

  async function handleRemovePhoto() {
    const oldPublicId = photoPublicId;
    setPhotoUrl('');
    setPhotoPublicId('');
    if (oldPublicId) {
      void fetch('/api/upload', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ publicId: oldPublicId }),
      });
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!id.trim() || !title.trim()) {
      onToast('Detail ID and Detail Name are required', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/components', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: id.trim().toUpperCase(),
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
      });

      const data = (await res.json()) as {
        component?: ComponentDetail;
        error?: string;
      };
      if (!res.ok || !data.component) {
        onToast(data.error || 'Failed to add detail', 'error');
        return;
      }

      onCreated(data.component);
    } catch {
      onToast('Network error while saving detail', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="animate-fade">
      <div className="bg-white rounded-2xl border border-[#2F4838]/12 p-5 sm:p-6 shadow-[0_2px_10px_rgba(47,72,56,0.03)]">
        <div className="flex items-center justify-between pb-4 mb-5 border-b border-[#2F4838]/10">
          <div>
            <h1 className="text-lg font-semibold text-ink-900">Add New Detail</h1>
            <p className="text-xs text-ink-500 mt-0.5">
              Register a new miniature component or material in Mini Museum stock
            </p>
          </div>
          <button
            type="button"
            onClick={onBack}
            className="text-xs font-medium text-ink-500 hover:text-[#2F4838] flex items-center gap-1 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Photo Upload with Live Preview & Remove */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-4 rounded-xl bg-[#F7F6F1] border border-dashed border-[#2F4838]/25">
            <div className="w-20 h-20 rounded-xl bg-white border border-[#2F4838]/15 flex items-center justify-center overflow-hidden shrink-0 text-[#2F4838]/40">
              {uploading ? (
                <Loader2 className="w-5 h-5 animate-spin text-[#2F4838]" />
              ) : photoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={photoUrl}
                  alt="Detail preview"
                  className="w-full h-full object-cover"
                />
              ) : (
                <ImagePlus className="w-6 h-6" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-semibold text-ink-900">Detail Photo</div>
              <p className="text-[11px] text-ink-500 mt-0.5 mb-2.5">
                PNG, JPG, WebP or GIF (max 5 MB) · Optional reference photo
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <label className="cursor-pointer px-3 py-1.5 rounded-lg bg-white border border-[#2F4838]/30 text-[#2F4838] hover:bg-[#2F4838] hover:text-white text-xs font-medium transition inline-flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploading ? 'Uploading...' : 'Choose Photo'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    disabled={uploading}
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      void handlePhotoUpload(file);
                      e.target.value = '';
                    }}
                  />
                </label>
                {photoUrl && (
                  <button
                    type="button"
                    onClick={handleRemovePhoto}
                    className="px-3 py-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 text-xs font-medium transition inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="add-cat"
                className="block text-[11px] font-medium text-ink-700 mb-1"
              >
                Category *
              </label>
              <select
                id="add-cat"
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
            <div>
              <label
                htmlFor="add-id"
                className="block text-[11px] font-medium text-ink-700 mb-1"
              >
                Detail ID *
              </label>
              <input
                id="add-id"
                required
                value={id}
                onChange={(e) => setId(e.target.value)}
                placeholder="e.g. FR-06"
                className="w-full h-9 px-3 text-xs font-semibold uppercase rounded-lg bg-[#F7F6F1] border border-[#2F4838]/15 text-[#2F4838] focus:bg-white focus:border-[#2F4838] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="add-title"
              className="block text-[11px] font-medium text-ink-700 mb-1"
            >
              Detail Name *
            </label>
            <input
              id="add-title"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. բրոնզագույն ռամկա"
              className="w-full h-9 px-3 text-xs rounded-lg bg-[#F7F6F1] border border-[#2F4838]/15 focus:bg-white focus:border-[#2F4838] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label
                htmlFor="add-count"
                className="block text-[11px] font-medium text-ink-700 mb-1"
              >
                Remaining Count
              </label>
              <input
                id="add-count"
                type="number"
                min={0}
                value={count}
                onChange={(e) => setCount(e.target.value)}
                className="w-full h-9 px-3 text-xs tabular-nums rounded-lg bg-[#F7F6F1] border border-[#2F4838]/15 focus:bg-white focus:border-[#2F4838] focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="add-used"
                className="block text-[11px] font-medium text-ink-700 mb-1"
              >
                Used Count
              </label>
              <input
                id="add-used"
                type="number"
                min={0}
                value={usedCount}
                onChange={(e) => setUsedCount(e.target.value)}
                className="w-full h-9 px-3 text-xs tabular-nums rounded-lg bg-[#F7F6F1] border border-[#2F4838]/15 focus:bg-white focus:border-[#2F4838] focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="add-cost"
                className="block text-[11px] font-medium text-ink-700 mb-1"
              >
                Unit Cost (AMD, Optional)
              </label>
              <input
                id="add-cost"
                type="number"
                min={0}
                value={cost}
                onChange={(e) => setCost(e.target.value)}
                placeholder="0"
                className="w-full h-9 px-3 text-xs tabular-nums rounded-lg bg-[#F7F6F1] border border-[#2F4838]/15 focus:bg-white focus:border-[#2F4838] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="add-note"
              className="block text-[11px] font-medium text-ink-700 mb-1"
            >
              Note <span className="text-ink-400 font-normal">(Optional)</span>
            </label>
            <textarea
              id="add-note"
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Supplier note, arrival date, or design remark..."
              className="w-full p-3 text-xs rounded-lg bg-[#F7F6F1] border border-[#2F4838]/15 focus:bg-white focus:border-[#2F4838] focus:outline-none resize-none"
            />
          </div>

          <label className="flex items-center justify-between p-3 rounded-xl bg-[#F7F6F1] border border-[#2F4838]/10 cursor-pointer">
            <div>
              <div className="text-xs font-medium text-ink-900">On The Way</div>
              <div className="text-[11px] text-ink-500">
                Mark this detail as currently ordered / in transit
              </div>
            </div>
            <input
              type="checkbox"
              checked={onWay}
              onChange={(e) => setOnWay(e.target.checked)}
              className="w-4 h-4 accent-[#2F4838] rounded"
            />
          </label>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#2F4838]/10">
            <button
              type="button"
              onClick={onBack}
              className="px-4 py-2 rounded-lg text-xs font-medium text-ink-700 hover:bg-[#F7F6F1] transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || uploading}
              className="px-5 py-2 rounded-lg bg-[#2F4838] hover:bg-[#23372A] text-white text-xs font-medium shadow-sm transition disabled:opacity-60"
            >
              {submitting ? 'Saving...' : 'Add Detail'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
