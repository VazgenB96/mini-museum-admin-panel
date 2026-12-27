'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart2,
  Boxes,
  ChevronDown,
  Frame,
  LayoutGrid,
  Loader2,
  PlusCircle,
  Receipt,
  Sparkles,
} from 'lucide-react';
import type { ComponentDetail, Order } from '@/types';
import {
  calculateOrderMetrics,
  formatAMD,
  formatNumber,
  getComponentStatus,
} from '@/lib/constants';
import SidebarStats from './SidebarStats';
import DetailsView from './DetailsView';
import AddDetailView from './AddDetailView';
import EditDetailModal from './EditDetailModal';
import NewSaleView, { type BuilderItem } from './NewSaleView';
import SalesHistoryView from './SalesHistoryView';
import StockView from './StockView';
import ConfirmModal from './ConfirmModal';
import Toast, { type ToastState } from './Toast';

type NavTab = 'details' | 'add' | 'new-sale' | 'sells' | 'stock';

export default function AdminShell() {
  const [activeTab, setActiveTab] = useState<NavTab>('details');
  const [components, setComponents] = useState<ComponentDetail[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  const [mobileStatsOpen, setMobileStatsOpen] = useState(false);
  const [builderItems, setBuilderItems] = useState<BuilderItem[]>([]);
  const [editingComponent, setEditingComponent] =
    useState<ComponentDetail | null>(null);
  const [lastCreatedOrderId, setLastCreatedOrderId] = useState<string | null>(
    null
  );

  // Confirm modals state
  const [deleteTargetComponent, setDeleteTargetComponent] =
    useState<ComponentDetail | null>(null);
  const [deleteTargetOrder, setDeleteTargetOrder] = useState<Order | null>(null);
  const [restoreStockOnDelete, setRestoreStockOnDelete] = useState(true);
  const [confirmBusy, setConfirmBusy] = useState(false);

  // Toast state
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback(
    (message: string, type: 'success' | 'error' = 'success') => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      setToast({ id: Date.now(), message, type });
      toastTimerRef.current = setTimeout(() => {
        setToast(null);
      }, 3000);
    },
    []
  );

  const fetchAll = useCallback(async () => {
    try {
      const [compRes, orderRes] = await Promise.all([
        fetch('/api/components', { cache: 'no-store' }),
        fetch('/api/orders', { cache: 'no-store' }),
      ]);
      const compData = (await compRes.json()) as {
        components?: ComponentDetail[];
        error?: string;
      };
      const orderData = (await orderRes.json()) as {
        orders?: Order[];
        error?: string;
      };

      if (compRes.ok && compData.components) {
        setComponents(compData.components);
      } else {
        showToast(compData.error || 'Failed to load details', 'error');
      }

      if (orderRes.ok && orderData.orders) {
        setOrders(orderData.orders);
      } else {
        showToast(orderData.error || 'Failed to load orders', 'error');
      }
    } catch {
      showToast('Unable to reach server API', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void fetchAll();
  }, [fetchAll]);

  const mobileStripSummary = useMemo(() => {
    const remaining = components.reduce((s, c) => s + c.count, 0);
    let revenue = 0;
    let cost = 0;
    for (const o of orders) {
      const m = calculateOrderMetrics(o);
      revenue += m.revenue;
      cost += m.totalCost;
    }
    const netIncome = revenue - cost;
    return { remaining, netIncome };
  }, [components, orders]);

  function navigate(tab: NavTab) {
    setActiveTab(tab);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function handleUseInSale(comp: ComponentDetail) {
    if (comp.count <= 0 || comp.onWay) return;
    let maxReached = false;
    setBuilderItems((prev) => {
      const existing = prev.find((b) => b.componentId === comp.id);
      if (existing) {
        if (existing.qty >= comp.count) {
          maxReached = true;
          return prev;
        }
        return prev.map((b) =>
          b.componentId === comp.id ? { ...b, qty: b.qty + 1 } : b
        );
      }
      return [...prev, { componentId: comp.id, qty: 1 }];
    });

    if (maxReached) {
      showToast(`Max available stock (${comp.count}) reached for ${comp.title}`, 'error');
      return;
    }
    navigate('new-sale');
    showToast(`Added ${comp.category} · ${comp.title} to Museum Builder`);
  }

  function handleComponentCreated(created: ComponentDetail) {
    setComponents((prev) => [created, ...prev]);
    navigate('details');
    showToast(`Added ${created.id} · ${created.title}`);
  }

  async function handleComponentSaved(
    updated: ComponentDetail,
    previousId: string
  ) {
    setComponents((prev) =>
      prev.map((c) => (c.id === previousId ? updated : c))
    );
    if (updated.id !== previousId) {
      setBuilderItems((prev) =>
        prev.map((b) =>
          b.componentId === previousId ? { ...b, componentId: updated.id } : b
        )
      );
      // Refresh orders so renamed componentId reflects immediately in Sales History
      try {
        const res = await fetch('/api/orders', { cache: 'no-store' });
        const data = (await res.json()) as { orders?: Order[] };
        if (res.ok && data.orders) setOrders(data.orders);
      } catch {
        // Non-blocking
      }
    }
    setEditingComponent(null);
    showToast(`Updated ${updated.id} · ${updated.title}`);
  }

  async function confirmDeleteComponent() {
    if (!deleteTargetComponent) return;
    setConfirmBusy(true);
    try {
      const res = await fetch(
        `/api/components/${encodeURIComponent(deleteTargetComponent.id)}`,
        { method: 'DELETE' }
      );
      const data = (await res.json()) as { deletedId?: string; error?: string };
      if (!res.ok) {
        showToast(data.error || 'Failed to delete detail', 'error');
        return;
      }
      const removedId = deleteTargetComponent.id;
      setComponents((prev) => prev.filter((c) => c.id !== removedId));
      setBuilderItems((prev) => prev.filter((b) => b.componentId !== removedId));
      setDeleteTargetComponent(null);
      showToast(`Deleted ${removedId}`);
    } catch {
      showToast('Network error while deleting detail', 'error');
    } finally {
      setConfirmBusy(false);
    }
  }

  async function handleOrderCreated(order: Order) {
    setLastCreatedOrderId(order.id);
    await fetchAll();
    navigate('sells');
    showToast(`Sale ${order.id} completed · Stock updated`);
  }

  async function confirmDeleteOrder() {
    if (!deleteTargetOrder) return;
    setConfirmBusy(true);
    try {
      const res = await fetch(
        `/api/orders/${encodeURIComponent(
          deleteTargetOrder.id
        )}?restoreStock=${restoreStockOnDelete ? 'true' : 'false'}`,
        { method: 'DELETE' }
      );
      const data = (await res.json()) as {
        deletedId?: string;
        stockRestored?: boolean;
        error?: string;
      };
      if (!res.ok) {
        showToast(data.error || 'Failed to delete order', 'error');
        return;
      }
      const deletedId = deleteTargetOrder.id;
      const restored = data.stockRestored;
      setDeleteTargetOrder(null);
      await fetchAll();
      showToast(
        restored
          ? `Deleted ${deletedId} · Stock restored`
          : `Deleted ${deletedId}`
      );
    } catch {
      showToast('Network error while deleting order', 'error');
    } finally {
      setConfirmBusy(false);
    }
  }

  async function handleAdjustCount(comp: ComponentDetail, delta: number) {
    const nextCount = Math.max(0, comp.count + delta);
    if (nextCount === comp.count) return;

    try {
      const res = await fetch(`/api/components/${encodeURIComponent(comp.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ count: nextCount }),
      });
      const data = (await res.json()) as {
        component?: ComponentDetail;
        error?: string;
      };
      if (!res.ok || !data.component) {
        showToast(data.error || 'Failed to update stock', 'error');
        return;
      }
      setComponents((prev) =>
        prev.map((c) => (c.id === comp.id ? data.component! : c))
      );
    } catch {
      showToast('Network error while updating stock', 'error');
    }
  }

  async function handleToggleOnWay(comp: ComponentDetail) {
    const nextOnWay = !comp.onWay;
    try {
      const res = await fetch(`/api/components/${encodeURIComponent(comp.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ onWay: nextOnWay }),
      });
      const data = (await res.json()) as {
        component?: ComponentDetail;
        error?: string;
      };
      if (!res.ok || !data.component) {
        showToast(data.error || 'Failed to update status', 'error');
        return;
      }
      setComponents((prev) =>
        prev.map((c) => (c.id === comp.id ? data.component! : c))
      );
      showToast(`${comp.id} marked as ${getComponentStatus(data.component)}`);
    } catch {
      showToast('Network error while updating status', 'error');
    }
  }

  const desktopNavItems: Array<{
    key: NavTab;
    label: string;
    icon: typeof LayoutGrid;
  }> = [
    { key: 'details', label: 'Details', icon: LayoutGrid },
    { key: 'add', label: 'Add Detail', icon: PlusCircle },
    { key: 'sells', label: 'Sales History', icon: Receipt },
    { key: 'stock', label: 'Quick Stock', icon: Boxes },
  ];

  const mobileNavItems: Array<{
    key: NavTab;
    label: string;
    icon: typeof LayoutGrid;
  }> = [
    { key: 'details', label: 'Details', icon: LayoutGrid },
    { key: 'add', label: 'Add', icon: PlusCircle },
    { key: 'sells', label: 'History', icon: Receipt },
    { key: 'stock', label: 'Stock', icon: Boxes },
  ];

  return (
    <div className="min-h-screen bg-[#F7F6F1] flex flex-col">
      {/* TOP HEADER */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#2F4838]/12">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-7 h-16 flex items-center justify-between gap-3">
          {/* Brand Emblem & Serif Wordmark */}
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => navigate('details')}
              className="flex items-center gap-2.5 focus:outline-none group text-left"
            >
              {/* Classical Museum Oval Crest SVG */}
              <svg
                className="w-8 h-9 shrink-0 transition-transform group-hover:scale-[1.03]"
                viewBox="0 0 36 42"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <ellipse
                  cx="18"
                  cy="21"
                  rx="16"
                  ry="19"
                  fill="#EDF2EE"
                  stroke="#2F4838"
                  strokeWidth="1.4"
                />
                <ellipse
                  cx="18"
                  cy="21"
                  rx="12.5"
                  ry="15.5"
                  stroke="#B59150"
                  strokeWidth="0.9"
                  strokeDasharray="1.8 1.4"
                />
                <path
                  d="M12.5 26.5V15.8L18 22.3L23.5 15.8V26.5"
                  stroke="#2F4838"
                  strokeWidth="1.65"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="18" cy="11.5" r="1.4" fill="#B59150" />
              </svg>
              <div className="leading-none">
                <div className="font-serif text-[18px] sm:text-[21px] font-semibold tracking-[0.16em] text-[#2F4838] leading-none">
                  MINI MUSEUM
                </div>
                <div className="text-[9.5px] tracking-[0.2em] uppercase text-[#B59150] font-semibold mt-0.5">
                  Atelier &amp; Gallery
                </div>
              </div>
            </button>
            <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-widest bg-[#F7F1E3] text-[#9A783C] border border-[#B59150]/25 ml-1">
              Admin
            </span>
          </div>

          {/* Desktop Center Navigation */}
          <nav className="hidden lg:flex items-center gap-1 bg-[#F7F6F1] p-1 rounded-xl border border-[#2F4838]/12">
            {desktopNavItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => navigate(item.key)}
                  className={
                    active
                      ? 'px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition bg-white text-[#2F4838] shadow-sm border border-[#2F4838]/12'
                      : 'px-3.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition text-ink-500 hover:text-[#2F4838]'
                  }
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setMobileStatsOpen((v) => !v)}
              className="lg:hidden inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-[#EDF2EE] text-[#2F4838] border border-[#2F4838]/15 hover:bg-[#D8E3DB] transition"
            >
              <BarChart2 className="w-3.5 h-3.5" />
              <span>Stats</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('new-sale')}
              className="px-3 sm:px-4 py-2 rounded-lg bg-[#2F4838] hover:bg-[#23372A] text-white text-xs sm:text-[13px] font-medium whitespace-nowrap flex items-center gap-1.5 shadow-sm shadow-[#2F4838]/20 transition active:scale-[0.98]"
            >
              <Frame className="w-3.5 h-3.5 shrink-0 text-[#EFE3C6]" />
              <span>New Sale</span>
            </button>
          </div>
        </div>
      </header>

      {/* MAIN BODY */}
      <div className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-7 py-5 pb-24 lg:pb-8">
        {/* Mobile Quick Live Strip */}
        <div className="lg:hidden mb-3">
          <button
            type="button"
            onClick={() => setMobileStatsOpen((v) => !v)}
            className="w-full bg-white rounded-xl border border-[#2F4838]/12 px-3.5 py-2.5 flex items-center justify-between text-left shadow-[0_1px_2px_rgba(31,36,33,0.03)]"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-[#EDF2EE] text-[#2F4838] flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] uppercase tracking-wider text-ink-400 font-medium">
                  Live Overview
                </div>
                <div className="text-xs font-semibold text-ink-900 tabular-nums truncate">
                  {formatNumber(mobileStripSummary.remaining)} pcs left ·{' '}
                  <span className="text-[#2F4838]">
                    {mobileStripSummary.netIncome >= 0 ? '+' : ''}
                    {formatAMD(mobileStripSummary.netIncome)}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1 text-[11px] font-medium text-[#2F4838] shrink-0">
              <span>{mobileStatsOpen ? 'Hide' : 'Details'}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${
                  mobileStatsOpen ? 'rotate-180' : ''
                }`}
              />
            </div>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* LEFT SIDEBAR */}
          <SidebarStats
            components={components}
            orders={orders}
            mobileOpen={mobileStatsOpen}
          />

          {/* RIGHT MAIN CONTENT */}
          <main className="lg:col-span-9 min-w-0">
            {loading ? (
              <div className="bg-white rounded-2xl border border-[#2F4838]/12 p-12 flex flex-col items-center justify-center gap-3 text-ink-500">
                <Loader2 className="w-6 h-6 animate-spin text-[#2F4838]" />
                <span className="text-xs font-medium">
                  Loading Mini Museum inventory &amp; sales...
                </span>
              </div>
            ) : (
              <>
                {activeTab === 'details' && (
                  <DetailsView
                    components={components}
                    onNavigateAdd={() => navigate('add')}
                    onUseInSale={handleUseInSale}
                    onEdit={(c) => setEditingComponent(c)}
                    onDelete={(c) => setDeleteTargetComponent(c)}
                  />
                )}
                {activeTab === 'add' && (
                  <AddDetailView
                    onBack={() => navigate('details')}
                    onCreated={handleComponentCreated}
                    onToast={showToast}
                  />
                )}
                {activeTab === 'new-sale' && (
                  <NewSaleView
                    components={components}
                    builderItems={builderItems}
                    setBuilderItems={setBuilderItems}
                    onBack={() => navigate('details')}
                    onOrderCreated={handleOrderCreated}
                    onToast={showToast}
                  />
                )}
                {activeTab === 'sells' && (
                  <SalesHistoryView
                    orders={orders}
                    initialExpandedId={lastCreatedOrderId}
                    onDeleteOrder={(o) => {
                      setRestoreStockOnDelete(true);
                      setDeleteTargetOrder(o);
                    }}
                  />
                )}
                {activeTab === 'stock' && (
                  <StockView
                    components={components}
                    onAdjustCount={handleAdjustCount}
                    onToggleOnWay={handleToggleOnWay}
                  />
                )}
              </>
            )}
          </main>
        </div>
      </div>

      {/* MOBILE BOTTOM NAVIGATION BAR */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#2F4838]/12 px-2 py-1.5 flex items-center justify-around">
        {mobileNavItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => navigate(item.key)}
              className={
                active
                  ? 'flex flex-col items-center gap-0.5 px-3 py-1 rounded-lg text-[10px] font-semibold text-[#2F4838] bg-[#EDF2EE]'
                  : 'flex flex-col items-center gap-0.5 px-3 py-1 rounded-lg text-[10px] font-medium text-ink-500'
              }
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* EDIT DETAIL MODAL */}
      <EditDetailModal
        component={editingComponent}
        onClose={() => setEditingComponent(null)}
        onSaved={handleComponentSaved}
        onToast={showToast}
      />

      {/* DELETE COMPONENT CONFIRM MODAL */}
      <ConfirmModal
        open={Boolean(deleteTargetComponent)}
        title="Delete Detail"
        message={
          deleteTargetComponent
            ? `Are you sure you want to remove "${deleteTargetComponent.id} · ${deleteTargetComponent.title}" (${deleteTargetComponent.category}) from inventory? Past sales history will be preserved.`
            : ''
        }
        confirmLabel="Delete Detail"
        busy={confirmBusy}
        onCancel={() => setDeleteTargetComponent(null)}
        onConfirm={() => void confirmDeleteComponent()}
      />

      {/* DELETE ORDER CONFIRM MODAL (with stock restore option) */}
      <ConfirmModal
        open={Boolean(deleteTargetOrder)}
        title="Delete Sale Order"
        message={
          deleteTargetOrder
            ? `Remove order ${deleteTargetOrder.id} ("${deleteTargetOrder.title}") from Sales History?`
            : ''
        }
        confirmLabel="Delete Order"
        busy={confirmBusy}
        checkboxLabel="Restore used components back to stock"
        checkboxDescription="Adds the order's used quantities back to remaining counts and reduces used counts."
        checkboxChecked={restoreStockOnDelete}
        onCheckboxChange={setRestoreStockOnDelete}
        onCancel={() => setDeleteTargetOrder(null)}
        onConfirm={() => void confirmDeleteOrder()}
      />

      {/* TOAST NOTIFICATION */}
      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
