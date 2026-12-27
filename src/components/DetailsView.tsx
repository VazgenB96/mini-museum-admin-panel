'use client';

import { useMemo, useState } from 'react';
import { Pencil, Plus, Search, StickyNote, Trash2 } from 'lucide-react';
import type { ComponentDetail } from '@/types';
import {
  CATEGORIES,
  formatAMD,
  formatNumber,
  getComponentStatus,
  isLowStock,
} from '@/lib/constants';
import { ComponentThumb, StatusBadge } from './StatusBadge';

interface DetailsViewProps {
  components: ComponentDetail[];
  onNavigateAdd: () => void;
  onUseInSale: (component: ComponentDetail) => void;
  onEdit: (component: ComponentDetail) => void;
  onDelete: (component: ComponentDetail) => void;
}

export default function DetailsView({
  components,
  onNavigateAdd,
  onUseInSale,
  onEdit,
  onDelete,
}: DetailsViewProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return components.filter((d) => {
      if (categoryFilter !== 'All' && d.category !== categoryFilter) return false;
      const st = getComponentStatus(d);
      if (statusFilter === 'In Stock' && st !== 'In Stock') return false;
      if (statusFilter === 'On The Way' && st !== 'On The Way') return false;
      if (statusFilter === 'Out Stock' && st !== 'Out Stock') return false;
      if (statusFilter === 'Low Stock' && !isLowStock(d)) return false;
      if (q) {
        const hay = `${d.id} ${d.category} ${d.title} ${d.note || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [components, search, categoryFilter, statusFilter]);

  return (
    <div className="animate-fade space-y-4">
      {/* Page Header + Filters Card */}
      <div className="bg-white rounded-2xl border border-[#2F4838]/12 p-4 sm:p-5 shadow-[0_2px_10px_rgba(47,72,56,0.03)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg sm:text-xl font-semibold text-ink-900 tracking-tight">
                Details Inventory
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#EDF2EE] text-[#2F4838] border border-[#2F4838]/15 tabular-nums">
                {filtered.length}
              </span>
            </div>
            <p className="text-xs text-ink-500 mt-0.5">
              Track miniature frames, statues, figures, lights, papers, and atelier materials
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onNavigateAdd}
              className="px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap btn-museum-outline flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              <span>Add Detail</span>
            </button>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-ink-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by ID, detail name, category, or note..."
              className="w-full h-9 pl-9 pr-3 text-xs rounded-lg bg-[#F7F6F1] border border-[#2F4838]/15 text-ink-900 placeholder:text-ink-400 focus:outline-none focus:bg-white focus:border-[#2F4838] transition"
            />
          </div>
          <div className="grid grid-cols-2 sm:flex items-center gap-2">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="h-9 px-2.5 text-xs rounded-lg bg-[#F7F6F1] border border-[#2F4838]/15 text-ink-900 focus:outline-none focus:border-[#2F4838]"
            >
              <option value="All">All Categories</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-9 px-2.5 text-xs rounded-lg bg-[#F7F6F1] border border-[#2F4838]/15 text-ink-900 focus:outline-none focus:border-[#2F4838]"
            >
              <option value="All">All Status</option>
              <option value="In Stock">In Stock</option>
              <option value="On The Way">On The Way</option>
              <option value="Low Stock">Low Stock (≤ 2)</option>
              <option value="Out Stock">Out Stock</option>
            </select>
          </div>
        </div>
      </div>

      {/* Desktop Table */}
      <div className="hidden lg:block bg-white rounded-2xl border border-[#2F4838]/12 overflow-hidden shadow-[0_2px_10px_rgba(47,72,56,0.03)]">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F7F6F1]/90 border-b border-[#2F4838]/10 text-[10px] font-semibold uppercase tracking-wider text-ink-500">
                <th className="py-3 pl-4 pr-2">Photo</th>
                <th className="py-3 px-2">ID</th>
                <th className="py-3 px-2">Category</th>
                <th className="py-3 px-2">Detail</th>
                <th className="py-3 px-2 text-center">Remaining</th>
                <th className="py-3 px-2 text-center">Used</th>
                <th className="py-3 px-2 text-right">Unit Cost</th>
                <th className="py-3 px-2">Status</th>
                <th className="py-3 pl-2 pr-4 text-right">Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2F4838]/8 text-xs">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-ink-400">
                    No details match your filters.
                  </td>
                </tr>
              ) : (
                filtered.map((d) => {
                  const canUse = d.count > 0 && !d.onWay;
                  const remClass =
                    d.count === 0
                      ? 'text-rose-600 font-bold'
                      : isLowStock(d)
                        ? 'text-[#9A783C] font-bold'
                        : 'text-ink-900 font-semibold';

                  return (
                    <tr key={d.id} className="hover:bg-[#F7F6F1]/70 transition">
                      <td className="py-2.5 pl-4 pr-2">
                        <ComponentThumb component={d} sizeClass="w-9 h-9" />
                      </td>
                      <td className="py-2.5 px-2 font-semibold text-[#2F4838] whitespace-nowrap">
                        {d.id}
                      </td>
                      <td className="py-2.5 px-2 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-[#F7F6F1] text-ink-700 border border-[#2F4838]/10">
                          {d.category}
                        </span>
                      </td>
                      <td className="py-2.5 px-2 min-w-[160px]">
                        <div className="font-medium text-ink-900">{d.title}</div>
                        {d.note && (
                          <div className="text-[10.5px] text-ink-400 mt-0.5 flex items-center gap-1">
                            <StickyNote className="w-3 h-3 text-[#B59150] shrink-0" />
                            <span className="truncate max-w-[230px]" title={d.note}>
                              {d.note}
                            </span>
                          </div>
                        )}
                      </td>
                      <td className={`py-2.5 px-2 text-center tabular-nums ${remClass}`}>
                        {formatNumber(d.count)}
                      </td>
                      <td className="py-2.5 px-2 text-center tabular-nums text-ink-500">
                        {formatNumber(d.usedCount)}
                      </td>
                      <td className="py-2.5 px-2 text-right tabular-nums text-ink-700 whitespace-nowrap">
                        {d.cost > 0 ? (
                          formatAMD(d.cost)
                        ) : (
                          <span className="text-ink-400">—</span>
                        )}
                      </td>
                      <td className="py-2.5 px-2 whitespace-nowrap">
                        <StatusBadge component={d} />
                      </td>
                      <td className="py-2.5 pl-2 pr-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onUseInSale(d)}
                            disabled={!canUse}
                            title={
                              canUse
                                ? 'Add to New Sale Builder'
                                : 'Unavailable in stock'
                            }
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition inline-flex items-center gap-1 ${
                              canUse
                                ? 'bg-[#EDF2EE] text-[#2F4838] hover:bg-[#2F4838] hover:text-white border border-[#2F4838]/15'
                                : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                            }`}
                          >
                            <Plus className="w-3 h-3" />
                            <span>Use in Sale</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onEdit(d)}
                            title="Edit Detail"
                            className="w-7 h-7 rounded-lg hover:bg-[#EDF2EE] text-ink-500 hover:text-[#2F4838] inline-flex items-center justify-center transition"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDelete(d)}
                            title="Delete Detail"
                            className="w-7 h-7 rounded-lg hover:bg-rose-50 text-ink-400 hover:text-rose-600 inline-flex items-center justify-center transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Cards */}
      <div className="lg:hidden space-y-2.5">
        {filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#2F4838]/12 p-8 text-center text-xs text-ink-400">
            No details match your filters.
          </div>
        ) : (
          filtered.map((d) => {
            const canUse = d.count > 0 && !d.onWay;
            const remClass =
              d.count === 0
                ? 'text-rose-600'
                : isLowStock(d)
                  ? 'text-[#9A783C]'
                  : 'text-ink-900';

            return (
              <div
                key={d.id}
                className="bg-white rounded-2xl border border-[#2F4838]/12 p-3.5 shadow-[0_2px_8px_rgba(47,72,56,0.03)] space-y-3"
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <ComponentThumb component={d} sizeClass="w-10 h-10" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-bold text-[#2F4838]">{d.id}</span>
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-[#F7F6F1] text-ink-700 border border-[#2F4838]/10">
                          {d.category}
                        </span>
                      </div>
                      <div className="text-xs font-semibold text-ink-900 truncate mt-0.5">
                        {d.title}
                      </div>
                    </div>
                  </div>
                  <StatusBadge component={d} />
                </div>

                {d.note && (
                  <div className="text-[11px] text-ink-500 bg-[#F7F6F1] rounded-lg px-2.5 py-1.5 flex items-center gap-1.5">
                    <StickyNote className="w-3 h-3 text-[#B59150] shrink-0" />
                    <span className="truncate">{d.note}</span>
                  </div>
                )}

                <div className="grid grid-cols-3 gap-2 text-center bg-[#F7F6F1]/70 rounded-xl p-2 text-[11px]">
                  <div>
                    <div className="text-[10px] text-ink-400">Remaining</div>
                    <div className={`font-bold tabular-nums ${remClass}`}>
                      {formatNumber(d.count)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-ink-400">Used</div>
                    <div className="font-semibold text-ink-700 tabular-nums">
                      {formatNumber(d.usedCount)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-ink-400">Unit Cost</div>
                    <div className="font-semibold text-ink-700 tabular-nums">
                      {d.cost > 0 ? formatAMD(d.cost) : '—'}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onUseInSale(d)}
                    disabled={!canUse}
                    className={`flex-1 h-8 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1 transition ${
                      canUse
                        ? 'bg-[#EDF2EE] text-[#2F4838] hover:bg-[#2F4838] hover:text-white border border-[#2F4838]/15'
                        : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                    }`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Use in Sale</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onEdit(d)}
                    className="h-8 px-3 rounded-lg bg-[#F7F6F1] text-ink-700 hover:bg-[#EDF2EE] hover:text-[#2F4838] text-xs font-medium inline-flex items-center gap-1 transition"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(d)}
                    aria-label={`Delete ${d.id}`}
                    className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 inline-flex items-center justify-center transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
