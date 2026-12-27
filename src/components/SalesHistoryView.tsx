'use client';

import { useMemo, useState } from 'react';
import {
  Calendar,
  ChevronDown,
  ChevronUp,
  StickyNote,
  Trash2,
  User,
} from 'lucide-react';
import type { Order } from '@/types';
import {
  calculateOrderMetrics,
  formatAMD,
  formatNumber,
  getDaysAgoDateString,
  getLocalDateString,
  getMonthBounds,
} from '@/lib/constants';

type DatePreset = 'all' | 'today' | '7d' | 'month' | 'custom';

interface SalesHistoryViewProps {
  orders: Order[];
  initialExpandedId?: string | null;
  onDeleteOrder: (order: Order) => void;
}

export default function SalesHistoryView({
  orders,
  initialExpandedId,
  onDeleteOrder,
}: SalesHistoryViewProps) {
  const [preset, setPreset] = useState<DatePreset>('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => {
    const set = new Set<string>();
    if (initialExpandedId) set.add(initialExpandedId);
    else if (orders[0]) set.add(orders[0].id);
    return set;
  });

  function applyPreset(next: Exclude<DatePreset, 'custom'>) {
    setPreset(next);
    if (next === 'all') {
      setStartDate('');
      setEndDate('');
    } else if (next === 'today') {
      const today = getLocalDateString();
      setStartDate(today);
      setEndDate(today);
    } else if (next === '7d') {
      setStartDate(getDaysAgoDateString(6));
      setEndDate(getLocalDateString());
    } else if (next === 'month') {
      const { start, end } = getMonthBounds();
      setStartDate(start);
      setEndDate(end);
    }
  }

  function toggleExpand(id: string) {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (startDate && o.date < startDate) return false;
      if (endDate && o.date > endDate) return false;
      return true;
    });
  }, [orders, startDate, endDate]);

  const overview = useMemo(() => {
    let totalDetailsUsed = 0;
    let totalCost = 0;
    let totalRevenue = 0;

    for (const o of filteredOrders) {
      const m = calculateOrderMetrics(o);
      totalDetailsUsed += m.totalPieces;
      totalCost += m.totalCost;
      totalRevenue += m.revenue;
    }

    const totalIncome = totalRevenue - totalCost;
    const margin =
      totalRevenue > 0 ? Math.round((totalIncome / totalRevenue) * 100) : 0;

    return {
      museumsSold: filteredOrders.length,
      totalDetailsUsed,
      totalCost,
      totalRevenue,
      totalIncome,
      margin,
    };
  }, [filteredOrders]);

  const presetButtons: Array<{ key: Exclude<DatePreset, 'custom'>; label: string }> = [
    { key: 'all', label: 'All' },
    { key: 'today', label: 'Today' },
    { key: '7d', label: '7 Days' },
    { key: 'month', label: 'This Month' },
  ];

  return (
    <div className="animate-fade space-y-4">
      <div className="bg-white rounded-2xl border border-[#2F4838]/12 p-4 sm:p-5 shadow-[0_2px_10px_rgba(47,72,56,0.03)] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-semibold text-ink-900">Sales History</h1>
            <p className="text-xs text-ink-500">
              Review completed museums, components used, revenue, and net profit
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {presetButtons.map((btn) => (
              <button
                key={btn.key}
                type="button"
                onClick={() => applyPreset(btn.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                  preset === btn.key
                    ? 'bg-[#2F4838] text-white'
                    : 'bg-[#F7F6F1] text-ink-700 hover:bg-[#EDF2EE]'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>

        {/* Custom Start / End Date Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="hist-start"
              className="block text-[10px] font-medium uppercase tracking-wider text-ink-400 mb-1"
            >
              Start Date
            </label>
            <input
              id="hist-start"
              type="date"
              value={startDate}
              onChange={(e) => {
                setPreset('custom');
                setStartDate(e.target.value);
              }}
              className="w-full h-9 px-3 text-xs rounded-lg bg-[#F7F6F1] border border-[#2F4838]/15 focus:bg-white focus:border-[#2F4838] focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="hist-end"
              className="block text-[10px] font-medium uppercase tracking-wider text-ink-400 mb-1"
            >
              End Date
            </label>
            <input
              id="hist-end"
              type="date"
              value={endDate}
              onChange={(e) => {
                setPreset('custom');
                setEndDate(e.target.value);
              }}
              className="w-full h-9 px-3 text-xs rounded-lg bg-[#F7F6F1] border border-[#2F4838]/15 focus:bg-white focus:border-[#2F4838] focus:outline-none"
            />
          </div>
        </div>

        {/* Sales Overview (6 KPI Tiles) */}
        <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5 pt-1">
          <div className="p-3 rounded-xl bg-[#F7F6F1] border border-[#2F4838]/10 text-center">
            <div className="text-[10px] uppercase tracking-wider text-ink-400">
              Museums Sold
            </div>
            <div className="text-xs font-bold text-ink-900 mt-1 tabular-nums">
              {formatNumber(overview.museumsSold)}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-[#F7F6F1] border border-[#2F4838]/10 text-center">
            <div className="text-[10px] uppercase tracking-wider text-ink-400">
              Details Used
            </div>
            <div className="text-xs font-bold text-ink-900 mt-1 tabular-nums">
              {formatNumber(overview.totalDetailsUsed)} pcs
            </div>
          </div>
          <div className="p-3 rounded-xl bg-rose-50/70 border border-rose-200/60 text-center">
            <div className="text-[10px] uppercase tracking-wider text-rose-600">
              Total Cost
            </div>
            <div className="text-xs font-bold text-rose-600 mt-1 tabular-nums">
              {formatAMD(overview.totalCost)}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-[#F7F6F1] border border-[#2F4838]/15 text-center">
            <div className="text-[10px] uppercase tracking-wider text-ink-400">
              Revenue
            </div>
            <div className="text-xs font-bold text-ink-900 mt-1 tabular-nums">
              {formatAMD(overview.totalRevenue)}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-[#EDF2EE] border border-[#2F4838]/15 text-center">
            <div className="text-[10px] uppercase tracking-wider text-[#2F4838]">
              Net Income
            </div>
            <div className="text-xs font-bold text-[#2F4838] mt-1 tabular-nums">
              {formatAMD(overview.totalIncome)}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-[#F7F1E3] border border-[#B59150]/25 text-center">
            <div className="text-[10px] uppercase tracking-wider text-[#9A783C]">
              Margin %
            </div>
            <div className="text-xs font-bold text-[#9A783C] mt-1 tabular-nums">
              {overview.margin}%
            </div>
          </div>
        </div>
      </div>

      {/* Expandable Orders List */}
      <div className="space-y-3">
        {filteredOrders.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#2F4838]/12 p-10 text-center text-xs text-ink-400">
            No museum sales found in this date range.
          </div>
        ) : (
          filteredOrders.map((o) => {
            const m = calculateOrderMetrics(o);
            const isOpen = expandedIds.has(o.id);
            const previewItems = o.items.slice(0, 4);
            const extraCount = Math.max(0, o.items.length - 4);

            return (
              <div
                key={o.id}
                className="bg-white rounded-2xl border border-[#2F4838]/12 overflow-hidden shadow-[0_2px_10px_rgba(47,72,56,0.03)]"
              >
                <div className="p-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-[#EDF2EE] text-[#2F4838]">
                          {o.id}
                        </span>
                        <span className="text-xs font-semibold text-ink-900">
                          {o.title}
                        </span>
                      </div>
                      <div className="text-[11px] text-ink-500 mt-1 flex items-center gap-2 flex-wrap">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-ink-400" />
                          {o.date}
                        </span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1">
                          <User className="w-3 h-3 text-ink-400" />
                          {o.customer}
                        </span>
                        {o.phone && <span>· {o.phone}</span>}
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                      <div className="text-left sm:text-right">
                        <div className="text-xs font-bold text-ink-900 tabular-nums">
                          {formatAMD(m.revenue)}
                        </div>
                        <div className="text-[11px] font-semibold text-[#2F4838] tabular-nums">
                          Net {m.netIncome >= 0 ? '+' : ''}
                          {formatAMD(m.netIncome)}{' '}
                          <span className="text-[#9A783C]">({m.incomePercent}%)</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => toggleExpand(o.id)}
                          className="h-8 px-2.5 rounded-lg bg-[#F7F6F1] hover:bg-[#EDF2EE] text-xs font-medium text-[#2F4838] flex items-center gap-1 transition"
                        >
                          <span>{isOpen ? 'Hide' : 'Details'}</span>
                          {isOpen ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteOrder(o)}
                          title="Delete Order"
                          className="w-8 h-8 rounded-lg hover:bg-rose-50 text-ink-400 hover:text-rose-600 flex items-center justify-center transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Preview chips */}
                  <div className="flex flex-wrap gap-1.5">
                    {previewItems.map((it, idx) => (
                      <span
                        key={it.id ?? `${o.id}-${idx}`}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] bg-[#F7F6F1] text-ink-700 border border-[#2F4838]/10"
                      >
                        {it.category} ·{' '}
                        <strong className="font-medium text-ink-900">
                          {it.title}
                        </strong>{' '}
                        <span className="text-[#2F4838] font-semibold">
                          ×{it.qty}
                        </span>
                      </span>
                    ))}
                    {extraCount > 0 && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10.5px] font-medium bg-[#EDF2EE] text-[#2F4838]">
                        +{extraCount} more
                      </span>
                    )}
                  </div>
                </div>

                {isOpen && (
                  <div className="border-t border-[#2F4838]/10 bg-[#F7F6F1]/60 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-500">
                      <div className="flex flex-wrap items-center gap-3">
                        <span>
                          Components Cost:{' '}
                          <strong className="text-ink-900 tabular-nums">
                            {formatAMD(m.componentsCost)}
                          </strong>
                        </span>
                        <span>
                          Extra / Delivery:{' '}
                          <strong className="text-rose-600 tabular-nums">
                            {formatAMD(m.extraCost)}
                          </strong>
                        </span>
                        <span>
                          Total Used:{' '}
                          <strong className="text-ink-900 tabular-nums">
                            {formatNumber(m.totalPieces)} pcs
                          </strong>
                        </span>
                      </div>
                      {o.note && (
                        <div className="inline-flex items-center gap-1 text-ink-700 bg-white px-2.5 py-1 rounded-lg border border-[#2F4838]/10">
                          <StickyNote className="w-3 h-3 text-[#B59150] shrink-0" />
                          <span>{o.note}</span>
                        </div>
                      )}
                    </div>

                    <div className="bg-white rounded-xl border border-[#2F4838]/10 overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="bg-[#F7F6F1] border-b border-[#2F4838]/10 text-[10px] font-semibold uppercase tracking-wider text-ink-500">
                              <th className="py-2 pl-3 pr-2">Detail</th>
                              <th className="py-2 px-2">Category</th>
                              <th className="py-2 px-2 text-center">Qty Used</th>
                              <th className="py-2 px-2 text-right">Unit Cost</th>
                              <th className="py-2 pl-2 pr-3 text-right">Subtotal</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#2F4838]/8">
                            {o.items.map((it, idx) => (
                              <tr key={it.id ?? `${o.id}-row-${idx}`}>
                                <td className="py-2 pl-3 pr-2 font-medium text-ink-900">
                                  {it.componentId && (
                                    <span className="text-[#2F4838] font-semibold mr-1.5">
                                      {it.componentId}
                                    </span>
                                  )}
                                  {it.title}
                                </td>
                                <td className="py-2 px-2 text-ink-500">
                                  {it.category}
                                </td>
                                <td className="py-2 px-2 text-center font-semibold tabular-nums">
                                  {formatNumber(it.qty)}
                                </td>
                                <td className="py-2 px-2 text-right tabular-nums text-ink-500">
                                  {it.unitCost > 0 ? formatAMD(it.unitCost) : '—'}
                                </td>
                                <td className="py-2 pl-2 pr-3 text-right font-medium tabular-nums">
                                  {formatAMD(it.unitCost * it.qty)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
