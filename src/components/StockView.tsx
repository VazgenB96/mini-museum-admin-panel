'use client';

import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import type { ComponentDetail } from '@/types';
import {
  CATEGORIES,
  formatAMD,
  formatNumber,
  isLowStock,
} from '@/lib/constants';
import { ComponentThumb, StatusBadge } from './StatusBadge';

interface StockViewProps {
  components: ComponentDetail[];
  onAdjustCount: (component: ComponentDetail, delta: number) => Promise<void>;
  onToggleOnWay: (component: ComponentDetail) => Promise<void>;
}

export default function StockView({
  components,
  onAdjustCount,
  onToggleOnWay,
}: StockViewProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [busyIds, setBusyIds] = useState<Set<string>>(new Set());

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return components.filter((d) => {
      if (categoryFilter !== 'All' && d.category !== categoryFilter) return false;
      if (q) {
        const hay = `${d.id} ${d.category} ${d.title}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [components, search, categoryFilter]);

  async function runBusy(id: string, fn: () => Promise<void>) {
    setBusyIds((prev) => new Set(prev).add(id));
    try {
      await fn();
    } finally {
      setBusyIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  }

  return (
    <div className="animate-fade">
      <div className="bg-white rounded-2xl border border-[#2F4838]/12 p-4 sm:p-5 shadow-[0_2px_10px_rgba(47,72,56,0.03)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-4 border-b border-[#2F4838]/10">
          <div>
            <h1 className="text-lg font-semibold text-ink-900">
              Quick Stock Control
            </h1>
            <p className="text-xs text-ink-500">
              Tap − / + to adjust remaining count or click status to toggle In Stock ↔ On The Way
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-ink-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter by ID or detail..."
                className="h-9 pl-8 pr-3 text-xs rounded-lg bg-[#F7F6F1] border border-[#2F4838]/15 w-full sm:w-48 focus:bg-white focus:border-[#2F4838] focus:outline-none"
              />
            </div>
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
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="py-8 text-center text-xs text-ink-400">
            No matching details found.
          </div>
        ) : (
          <div className="divide-y divide-[#2F4838]/8">
            {filtered.map((d) => {
              const isBusy = busyIds.has(d.id);
              const countClass =
                d.count === 0
                  ? 'text-rose-600'
                  : isLowStock(d)
                    ? 'text-[#9A783C]'
                    : 'text-ink-900';

              return (
                <div
                  key={d.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <ComponentThumb component={d} sizeClass="w-9 h-9" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-bold text-[#2F4838]">
                          {d.id}
                        </span>
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-[#F7F6F1] text-ink-700 border border-[#2F4838]/10">
                          {d.category}
                        </span>
                        <span className="text-xs font-medium text-ink-900 truncate">
                          {d.title}
                        </span>
                      </div>
                      <div className="text-[11px] text-ink-400 tabular-nums mt-0.5">
                        Used: {formatNumber(d.usedCount)} pcs
                        {d.cost > 0 ? ` · ${formatAMD(d.cost)}/pc` : ''}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => runBusy(d.id, () => onToggleOnWay(d))}
                      title="Click to switch In Stock ↔ On The Way"
                      className="cursor-pointer transition hover:opacity-85 disabled:opacity-50"
                    >
                      <StatusBadge component={d} />
                    </button>
                    <div className="flex items-center bg-[#F7F6F1] rounded-lg border border-[#2F4838]/15 p-0.5">
                      <button
                        type="button"
                        disabled={isBusy || d.count <= 0}
                        onClick={() => runBusy(d.id, () => onAdjustCount(d, -1))}
                        className="w-7 h-7 rounded-md hover:bg-white text-ink-900 font-semibold flex items-center justify-center transition disabled:opacity-40"
                      >
                        −
                      </button>
                      <span
                        className={`w-9 text-center text-xs font-bold tabular-nums ${countClass}`}
                      >
                        {formatNumber(d.count)}
                      </span>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => runBusy(d.id, () => onAdjustCount(d, 1))}
                        className="w-7 h-7 rounded-md hover:bg-white text-ink-900 font-semibold flex items-center justify-center transition disabled:opacity-40"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
