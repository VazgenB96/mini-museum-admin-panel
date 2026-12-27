'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Layers, Plus, Search, X } from 'lucide-react';
import type { ComponentDetail, Order } from '@/types';
import {
  CATEGORIES,
  SALE_PRESETS,
  formatAMD,
  formatNumber,
  getLocalDateString,
} from '@/lib/constants';
import { ComponentThumb } from './StatusBadge';

export interface BuilderItem {
  componentId: string;
  qty: number;
}

interface NewSaleViewProps {
  components: ComponentDetail[];
  builderItems: BuilderItem[];
  setBuilderItems: React.Dispatch<React.SetStateAction<BuilderItem[]>>;
  onBack: () => void;
  onOrderCreated: (order: Order) => Promise<void>;
  onToast: (message: string, type?: 'success' | 'error') => void;
}

export default function NewSaleView({
  components,
  builderItems,
  setBuilderItems,
  onBack,
  onOrderCreated,
  onToast,
}: NewSaleViewProps) {
  const [title, setTitle] = useState('');
  const [salePrice, setSalePrice] = useState('16900');
  const [extraCost, setExtraCost] = useState('0');
  const [customer, setCustomer] = useState('');
  const [phone, setPhone] = useState('');
  const [date, setDate] = useState(() => getLocalDateString());
  const [note, setNote] = useState('');

  const [pickerCat, setPickerCat] = useState('All');
  const [pickerSearch, setPickerSearch] = useState('');
  const [selectedDetailId, setSelectedDetailId] = useState('');
  const [pickerQty, setPickerQty] = useState('1');
  const [submitting, setSubmitting] = useState(false);

  const salePriceInputRef = useRef<HTMLInputElement | null>(null);

  const componentMap = useMemo(() => {
    const map = new Map<string, ComponentDetail>();
    for (const c of components) map.set(c.id, c);
    return map;
  }, [components]);

  const availableDetails = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    return components.filter((d) => {
      if (d.count <= 0 || d.onWay) return false;
      if (pickerCat !== 'All' && d.category !== pickerCat) return false;
      if (q) {
        const hay = `${d.id} ${d.category} ${d.title}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [components, pickerCat, pickerSearch]);

  useEffect(() => {
    if (availableDetails.length === 0) {
      setSelectedDetailId('');
    } else if (!availableDetails.some((d) => d.id === selectedDetailId)) {
      setSelectedDetailId(availableDetails[0].id);
    }
  }, [availableDetails, selectedDetailId]);

  const numericSalePrice = Math.max(0, parseInt(salePrice || '0', 10) || 0);
  const numericExtraCost = Math.max(0, parseInt(extraCost || '0', 10) || 0);

  const activePreset =
    numericSalePrice === 13900
      ? '13900'
      : numericSalePrice === 16900
        ? '16900'
        : 'custom';

  const summary = useMemo(() => {
    let totalPieces = 0;
    let compCost = 0;
    for (const bi of builderItems) {
      const comp = componentMap.get(bi.componentId);
      if (!comp) continue;
      totalPieces += bi.qty;
      compCost += comp.cost * bi.qty;
    }
    const netIncome = numericSalePrice - compCost - numericExtraCost;
    const margin =
      numericSalePrice > 0 ? Math.round((netIncome / numericSalePrice) * 100) : 0;

    return { totalPieces, compCost, netIncome, margin };
  }, [builderItems, componentMap, numericSalePrice, numericExtraCost]);

  function applyPreset(preset: number | 'custom') {
    if (preset === 'custom') {
      salePriceInputRef.current?.focus();
      salePriceInputRef.current?.select();
      return;
    }
    setSalePrice(String(preset));
  }

  function handleAddDetail() {
    if (!selectedDetailId) {
      onToast('Please select an available detail', 'error');
      return;
    }
    const comp = componentMap.get(selectedDetailId);
    if (!comp) return;

    const qty = Math.max(1, parseInt(pickerQty || '1', 10) || 1);
    const existing = builderItems.find((b) => b.componentId === selectedDetailId);
    const nextQty = (existing ? existing.qty : 0) + qty;

    if (nextQty > comp.count) {
      onToast(`Only ${comp.count} pcs available for ${comp.title}`, 'error');
      return;
    }

    setBuilderItems((prev) => {
      if (existing) {
        return prev.map((b) =>
          b.componentId === selectedDetailId ? { ...b, qty: nextQty } : b
        );
      }
      return [...prev, { componentId: selectedDetailId, qty }];
    });
    setPickerQty('1');
  }

  function stepQty(componentId: string, delta: number) {
    const comp = componentMap.get(componentId);
    if (!comp) return;

    setBuilderItems((prev) => {
      const item = prev.find((b) => b.componentId === componentId);
      if (!item) return prev;
      const next = item.qty + delta;
      if (next <= 0) {
        return prev.filter((b) => b.componentId !== componentId);
      }
      if (next > comp.count) {
        onToast(`Max available stock (${comp.count}) reached`, 'error');
        return prev;
      }
      return prev.map((b) =>
        b.componentId === componentId ? { ...b, qty: next } : b
      );
    });
  }

  function removeItem(componentId: string) {
    setBuilderItems((prev) => prev.filter((b) => b.componentId !== componentId));
  }

  async function handleCompleteSale() {
    if (numericSalePrice <= 0) {
      onToast('Please enter a valid Sale Price', 'error');
      return;
    }
    if (builderItems.length === 0) {
      onToast('Add at least one used detail to complete the sale', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date: date || getLocalDateString(),
          title:
            title.trim() ||
            `Custom Mini Museum (${builderItems.length} detail types)`,
          customer: customer.trim() || 'No Name',
          phone: phone.trim(),
          salePrice: numericSalePrice,
          extraCost: numericExtraCost,
          note: note.trim(),
          items: builderItems.map((b) => ({
            componentId: b.componentId,
            qty: b.qty,
          })),
        }),
      });

      const data = (await res.json()) as { order?: Order; error?: string };
      if (!res.ok || !data.order) {
        onToast(data.error || 'Failed to complete sale', 'error');
        return;
      }

      // Reset form
      setBuilderItems([]);
      setTitle('');
      setCustomer('');
      setPhone('');
      setExtraCost('0');
      setNote('');
      setSalePrice('16900');
      setDate(getLocalDateString());

      await onOrderCreated(data.order);
    } catch {
      onToast('Network error while completing sale', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="animate-fade">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Museum Order & Used Details */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-[#2F4838]/12 p-5 shadow-[0_2px_10px_rgba(47,72,56,0.03)] space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#2F4838]/10">
            <div>
              <h1 className="text-base sm:text-lg font-semibold text-ink-900">
                New Sale — Museum Builder
              </h1>
              <p className="text-[11px] text-ink-500">
                Assemble a custom Mini Museum and deduct every used component from stock
              </p>
            </div>
            <button
              type="button"
              onClick={onBack}
              className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-ink-500 hover:text-[#2F4838] hover:bg-[#F7F6F1] flex items-center gap-1 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>
          </div>

          {/* Museum Theme / Title */}
          <div>
            <label
              htmlFor="sale-title"
              className="block text-[11px] font-medium text-ink-700 mb-1"
            >
              Museum Title / Theme{' '}
              <span className="text-ink-400 font-normal">(Optional)</span>
            </label>
            <input
              id="sale-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. 7 Photos + Statue — Classic Gold Gallery"
              className="w-full h-9 px-3 text-xs rounded-lg bg-[#F7F6F1] border border-[#2F4838]/15 focus:bg-white focus:border-[#2F4838] focus:outline-none"
            />
          </div>

          {/* Quick Price Presets + Sale Price & Extra Cost */}
          <div className="p-3.5 rounded-xl bg-[#F7F6F1] border border-[#2F4838]/12 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#2F4838]">
                Quick Price Presets
              </span>
              <span className="text-[10px] text-ink-400">
                Select or enter custom price
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {SALE_PRESETS.map((preset) => {
                const isActive = activePreset === String(preset.price);
                return (
                  <button
                    key={preset.price}
                    type="button"
                    onClick={() => applyPreset(preset.price)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
                      isActive
                        ? 'bg-[#2F4838] text-white border-[#2F4838]'
                        : 'bg-white border-[#2F4838]/20 text-ink-900 hover:border-[#2F4838]'
                    }`}
                  >
                    {preset.label} ·{' '}
                    <span className="tabular-nums font-semibold">
                      {formatAMD(preset.price)}
                    </span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => applyPreset('custom')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
                  activePreset === 'custom'
                    ? 'bg-[#2F4838] text-white border-[#2F4838]'
                    : 'bg-white border-[#2F4838]/20 text-ink-700 hover:border-[#2F4838]'
                }`}
              >
                Custom
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label
                  htmlFor="sale-price"
                  className="block text-[11px] font-medium text-[#2F4838] mb-1"
                >
                  Sale Price (AMD) *
                </label>
                <input
                  ref={salePriceInputRef}
                  id="sale-price"
                  type="number"
                  min={0}
                  value={salePrice}
                  onChange={(e) => setSalePrice(e.target.value)}
                  className="w-full h-9 px-3 text-xs font-semibold tabular-nums text-[#2F4838] rounded-lg bg-white border border-[#2F4838]/25 focus:border-[#2F4838] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="sale-extra-cost"
                  className="block text-[11px] font-medium text-ink-700 mb-1"
                >
                  Extra / Delivery Cost (AMD){' '}
                  <span className="text-ink-400 font-normal">(Optional)</span>
                </label>
                <input
                  id="sale-extra-cost"
                  type="number"
                  min={0}
                  value={extraCost}
                  onChange={(e) => setExtraCost(e.target.value)}
                  placeholder="0"
                  className="w-full h-9 px-3 text-xs tabular-nums rounded-lg bg-white border border-[#2F4838]/20 focus:border-[#2F4838] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Customer, Phone, Sale Date */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label
                htmlFor="sale-customer"
                className="block text-[11px] font-medium text-ink-700 mb-1"
              >
                Customer <span className="text-ink-400 font-normal">(Optional)</span>
              </label>
              <input
                id="sale-customer"
                value={customer}
                onChange={(e) => setCustomer(e.target.value)}
                placeholder="Customer name"
                className="w-full h-9 px-3 text-xs rounded-lg bg-[#F7F6F1] border border-[#2F4838]/15 focus:bg-white focus:border-[#2F4838] focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="sale-phone"
                className="block text-[11px] font-medium text-ink-700 mb-1"
              >
                Phone <span className="text-ink-400 font-normal">(Optional)</span>
              </label>
              <input
                id="sale-phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="09X XXX XXX"
                className="w-full h-9 px-3 text-xs rounded-lg bg-[#F7F6F1] border border-[#2F4838]/15 focus:bg-white focus:border-[#2F4838] focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="sale-date"
                className="block text-[11px] font-medium text-ink-700 mb-1"
              >
                Sale Date
              </label>
              <input
                id="sale-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full h-9 px-3 text-xs rounded-lg bg-[#F7F6F1] border border-[#2F4838]/15 focus:bg-white focus:border-[#2F4838] focus:outline-none"
              />
            </div>
          </div>

          {/* Used Details Picker */}
          <div className="p-3.5 rounded-xl bg-[#EDF2EE]/70 border border-[#2F4838]/15 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#2F4838]">
                Used Details Picker
              </span>
              <span className="text-[10px] text-ink-500">
                Capped at available stock
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <select
                value={pickerCat}
                onChange={(e) => setPickerCat(e.target.value)}
                className="h-8 px-2.5 text-xs rounded-lg bg-white border border-[#2F4838]/20 text-ink-900 focus:outline-none focus:border-[#2F4838]"
              >
                <option value="All">All Categories</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-ink-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={pickerSearch}
                  onChange={(e) => setPickerSearch(e.target.value)}
                  placeholder="Filter detail..."
                  className="w-full h-8 pl-8 pr-2.5 text-xs rounded-lg bg-white border border-[#2F4838]/20 text-ink-900 placeholder:text-ink-400 focus:outline-none focus:border-[#2F4838]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <div className="sm:col-span-7">
                <select
                  value={selectedDetailId}
                  onChange={(e) => setSelectedDetailId(e.target.value)}
                  className="w-full h-9 px-2.5 text-xs rounded-lg bg-white border border-[#2F4838]/20 text-ink-900 focus:outline-none focus:border-[#2F4838]"
                >
                  {availableDetails.length === 0 ? (
                    <option value="">No available details found</option>
                  ) : (
                    availableDetails.map((d) => (
                      <option key={d.id} value={d.id}>
                        [{d.id}] {d.category} — {d.title} ({d.count} left
                        {d.cost > 0 ? ` · ${formatAMD(d.cost)}` : ''})
                      </option>
                    ))
                  )}
                </select>
              </div>
              <div className="sm:col-span-2">
                <input
                  type="number"
                  min={1}
                  value={pickerQty}
                  onChange={(e) => setPickerQty(e.target.value)}
                  placeholder="Qty"
                  className="w-full h-9 px-2.5 text-xs tabular-nums rounded-lg bg-white border border-[#2F4838]/20 focus:outline-none focus:border-[#2F4838]"
                />
              </div>
              <div className="sm:col-span-3">
                <button
                  type="button"
                  onClick={handleAddDetail}
                  className="w-full h-9 rounded-lg bg-[#2F4838] hover:bg-[#23372A] text-white text-xs font-medium transition flex items-center justify-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Detail</span>
                </button>
              </div>
            </div>
          </div>

          {/* Selected Details Inside This Museum */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-ink-900">
                Used Details in This Museum ({builderItems.length})
              </span>
              {builderItems.length > 0 && (
                <button
                  type="button"
                  onClick={() => setBuilderItems([])}
                  className="text-[11px] font-medium text-rose-600 hover:underline"
                >
                  Clear all
                </button>
              )}
            </div>

            {builderItems.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#2F4838]/20 bg-[#F7F6F1]/60 p-6 text-center">
                <div className="w-9 h-9 rounded-full bg-white border border-[#2F4838]/12 text-[#2F4838]/50 mx-auto mb-2 flex items-center justify-center">
                  <Layers className="w-4 h-4" />
                </div>
                <div className="text-xs font-medium text-ink-700">
                  No details added yet
                </div>
                <div className="text-[11px] text-ink-400 mt-0.5">
                  Pick frames, statues, figures, papers, or lights above to build this museum
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                {builderItems.map((bi) => {
                  const d = componentMap.get(bi.componentId);
                  if (!d) return null;
                  const subtotal = d.cost * bi.qty;
                  return (
                    <div
                      key={d.id}
                      className="flex items-center justify-between gap-2.5 p-2.5 rounded-xl bg-[#F7F6F1] border border-[#2F4838]/12"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <ComponentThumb component={d} sizeClass="w-8 h-8" />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-ink-900 truncate">
                            {d.title}{' '}
                            <span className="font-normal text-ink-400">
                              · {d.category}
                            </span>
                          </div>
                          <div className="text-[10.5px] text-ink-500 tabular-nums">
                            {d.id} · {d.count} in stock{' '}
                            {d.cost > 0
                              ? `· ${formatAMD(d.cost)}/pc (${formatAMD(subtotal)})`
                              : '· Cost 0 ֏'}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <div className="flex items-center bg-white rounded-lg border border-[#2F4838]/15 p-0.5">
                          <button
                            type="button"
                            onClick={() => stepQty(d.id, -1)}
                            className="w-6 h-6 rounded hover:bg-[#EDF2EE] text-ink-900 font-semibold flex items-center justify-center"
                          >
                            −
                          </button>
                          <span className="w-7 text-center text-xs font-bold tabular-nums">
                            {bi.qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => stepQty(d.id, 1)}
                            className="w-6 h-6 rounded hover:bg-[#EDF2EE] text-ink-900 font-semibold flex items-center justify-center"
                          >
                            +
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeItem(d.id)}
                          aria-label={`Remove ${d.title}`}
                          className="w-7 h-7 rounded-lg hover:bg-rose-50 text-ink-400 hover:text-rose-600 flex items-center justify-center"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right: Sale Summary */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-[#2F4838]/12 p-5 shadow-[0_2px_10px_rgba(47,72,56,0.03)] space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#2F4838]/10">
            <h2 className="text-base font-semibold text-ink-900">Sale Summary</h2>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#F7F1E3] text-[#9A783C] border border-[#B59150]/25 tabular-nums">
              {summary.margin}% margin
            </span>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="flex justify-between">
              <span className="text-ink-500">Detail Types</span>
              <span className="font-medium text-ink-900 tabular-nums">
                {builderItems.length}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-500">Total Pieces Used</span>
              <span className="font-medium text-ink-900 tabular-nums">
                {formatNumber(summary.totalPieces)} pcs
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-500">Components Cost</span>
              <span className="font-medium text-ink-700 tabular-nums">
                {formatAMD(summary.compCost)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-500">Extra / Delivery Cost</span>
              <span className="font-medium text-rose-600 tabular-nums">
                {formatAMD(numericExtraCost)}
              </span>
            </div>
            <div className="flex justify-between pt-2 border-t border-dashed border-[#2F4838]/12">
              <span className="text-ink-500">Sale Price</span>
              <span className="font-semibold text-ink-900 tabular-nums">
                {formatAMD(numericSalePrice)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-500">Margin %</span>
              <span className="font-semibold text-[#9A783C] tabular-nums">
                {summary.margin}%
              </span>
            </div>
            <div className="flex justify-between items-baseline pt-3 border-t border-[#2F4838]/12">
              <span className="text-sm font-semibold text-ink-900">Net Income</span>
              <span
                className={`text-xl font-bold tabular-nums ${
                  summary.netIncome >= 0 ? 'text-[#2F4838]' : 'text-rose-600'
                }`}
              >
                {formatAMD(summary.netIncome)}
              </span>
            </div>
          </div>

          <div>
            <label
              htmlFor="sale-note"
              className="block text-[11px] font-medium text-ink-700 mb-1"
            >
              Note <span className="text-ink-400 font-normal">(Optional)</span>
            </label>
            <textarea
              id="sale-note"
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Gift card text, delivery address, or special request..."
              className="w-full p-2.5 text-xs rounded-lg bg-[#F7F6F1] border border-[#2F4838]/15 focus:bg-white focus:border-[#2F4838] focus:outline-none resize-none"
            />
          </div>

          <div className="grid grid-cols-3 gap-2.5 pt-1">
            <button
              type="button"
              onClick={onBack}
              className="col-span-1 h-10 rounded-lg border border-[#2F4838]/20 text-xs font-medium text-ink-700 hover:bg-[#F7F6F1] transition"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={handleCompleteSale}
              className="col-span-2 h-10 rounded-lg bg-[#2F4838] hover:bg-[#23372A] text-white text-xs font-semibold shadow-sm shadow-[#2F4838]/25 transition disabled:opacity-60"
            >
              {submitting ? 'Completing...' : 'Complete Sale'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
