'use client';

import { useMemo, useState } from 'react';
import { Package, TrendingUp } from 'lucide-react';
import type { ComponentDetail, Order } from '@/types';
import {
  CATEGORIES,
  calculateOrderMetrics,
  formatAMD,
  formatNumber,
  getComponentStatus,
} from '@/lib/constants';

interface SidebarStatsProps {
  components: ComponentDetail[];
  orders: Order[];
  mobileOpen: boolean;
}

export default function SidebarStats({
  components,
  orders,
  mobileOpen,
}: SidebarStatsProps) {
  const [catFilter, setCatFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');

  const inventoryStats = useMemo(() => {
    const filtered = components.filter((d) => {
      if (catFilter !== 'All' && d.category !== catFilter) return false;
      const st = getComponentStatus(d);
      if (statusFilter === 'In Stock' && st !== 'In Stock') return false;
      if (statusFilter === 'On The Way' && st !== 'On The Way') return false;
      if (statusFilter === 'Low / Out' && !(!d.onWay && d.count <= 2)) return false;
      return true;
    });

    const totalRemaining = filtered.reduce((s, d) => s + d.count, 0);
    const totalUsed = filtered.reduce((s, d) => s + d.usedCount, 0);
    const lowOutCount = filtered.filter((d) => !d.onWay && d.count <= 2).length;
    const stockValue = filtered.reduce((s, d) => s + d.count * d.cost, 0);

    return { totalRemaining, totalUsed, lowOutCount, stockValue };
  }, [components, catFilter, statusFilter]);

  const salesStats = useMemo(() => {
    let totalRevenue = 0;
    let totalCost = 0;
    for (const o of orders) {
      const m = calculateOrderMetrics(o);
      totalRevenue += m.revenue;
      totalCost += m.totalCost;
    }
    const netIncome = totalRevenue - totalCost;
    const margin =
      totalRevenue > 0
        ? Math.max(0, Math.min(100, Math.round((netIncome / totalRevenue) * 100)))
        : 0;

    return {
      totalRevenue,
      totalCost,
      netIncome,
      margin,
      museumsSold: orders.length,
    };
  }, [orders]);

  return (
    <aside
      className={`${
        mobileOpen ? 'flex flex-col' : 'hidden'
      } lg:flex lg:flex-col lg:col-span-3 space-y-4 lg:sticky lg:top-[84px]`}
    >
      {/* Inventory Live Card */}
      <section className="bg-white rounded-2xl border border-[#2F4838]/12 p-4 shadow-[0_2px_10px_rgba(47,72,56,0.03)]">
        <div className="flex items-center justify-between mb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#EDF2EE] text-[#2F4838] flex items-center justify-center">
              <Package className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-ink-900 leading-tight">
                Inventory
              </h2>
              <p className="text-[11px] text-ink-400">Live details stock</p>
            </div>
          </div>
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
        </div>

        <div className="grid grid-cols-2 gap-2 mb-3.5">
          <div>
            <label
              htmlFor="sidebar-cat-filter"
              className="block text-[10px] font-medium uppercase tracking-wider text-ink-400 mb-1"
            >
              Category
            </label>
            <select
              id="sidebar-cat-filter"
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="w-full h-8 px-2 text-xs rounded-lg bg-[#F7F6F1] border border-[#2F4838]/15 text-ink-900 focus:outline-none focus:border-[#2F4838]"
            >
              <option value="All">All</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              htmlFor="sidebar-status-filter"
              className="block text-[10px] font-medium uppercase tracking-wider text-ink-400 mb-1"
            >
              Status
            </label>
            <select
              id="sidebar-status-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full h-8 px-2 text-xs rounded-lg bg-[#F7F6F1] border border-[#2F4838]/15 text-ink-900 focus:outline-none focus:border-[#2F4838]"
            >
              <option value="All">All</option>
              <option value="In Stock">In Stock</option>
              <option value="On The Way">On The Way</option>
              <option value="Low / Out">Low / Out</option>
            </select>
          </div>
        </div>

        <div className="space-y-2.5 pt-2.5 border-t border-[#2F4838]/10 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-ink-500">Total Remaining</span>
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#EDF2EE] text-[#2F4838] tabular-nums">
              {formatNumber(inventoryStats.totalRemaining)} pcs
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-ink-500">Total Used</span>
            <span className="font-semibold text-ink-900 tabular-nums">
              {formatNumber(inventoryStats.totalUsed)} pcs
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-ink-500">Low / Out of Stock</span>
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#F7F1E3] text-[#9A783C] tabular-nums">
              {formatNumber(inventoryStats.lowOutCount)} items
            </span>
          </div>
          <div className="flex items-center justify-between pt-2 border-t border-dashed border-[#2F4838]/12">
            <span className="text-ink-500">Stock Value</span>
            <span className="font-semibold text-ink-900 tabular-nums">
              {formatAMD(inventoryStats.stockValue)}
            </span>
          </div>
        </div>
      </section>

      {/* Sales & Income Live Card */}
      <section className="bg-white rounded-2xl border border-[#2F4838]/12 p-4 shadow-[0_2px_10px_rgba(47,72,56,0.03)]">
        <div className="flex items-center justify-between mb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#F7F1E3] text-[#9A783C] flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-ink-900 leading-tight">
                Sales &amp; Income
              </h2>
              <p className="text-[11px] text-ink-400">Net profit &amp; margin</p>
            </div>
          </div>
          <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-md bg-[#EDF2EE] text-[#2F4838]">
            Live
          </span>
        </div>

        {/* Highlighted Net Income Banner */}
        <div className="rounded-xl bg-[#F7F6F1] border border-[#2F4838]/10 p-3 mb-3">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[11px] text-ink-500">Net Income</span>
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white text-[#2F4838] border border-[#2F4838]/15 tabular-nums">
              {salesStats.margin}%
            </span>
          </div>
          <div
            className={`text-xl font-bold tabular-nums tracking-tight ${
              salesStats.netIncome >= 0 ? 'text-[#2F4838]' : 'text-rose-600'
            }`}
          >
            {formatAMD(salesStats.netIncome)}
          </div>
          <div className="w-full h-1.5 bg-white rounded-full mt-2 overflow-hidden">
            <div
              className="h-full bg-[#B59150] rounded-full transition-all duration-300"
              style={{ width: `${salesStats.margin}%` }}
            />
          </div>
        </div>

        <div className="space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-ink-500">Total Revenue</span>
            <span className="font-semibold text-ink-900 tabular-nums">
              {formatAMD(salesStats.totalRevenue)}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-ink-500">Components &amp; Extra Cost</span>
            <span className="font-medium text-rose-600 tabular-nums">
              {formatAMD(salesStats.totalCost)}
            </span>
          </div>
          <div className="flex items-center justify-between pt-2 border-t border-dashed border-[#2F4838]/12">
            <span className="text-ink-500">Museums Sold</span>
            <span className="font-semibold text-ink-900 tabular-nums">
              {formatNumber(salesStats.museumsSold)}
            </span>
          </div>
        </div>
      </section>
    </aside>
  );
}
