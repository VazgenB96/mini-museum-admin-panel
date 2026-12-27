import {
  CATEGORIES,
  type Category,
  type ComponentDetail,
  type ComponentStatus,
  type Order,
} from '@/types';

export { CATEGORIES };

export const SALE_PRESETS = [
  { label: '7 Photos', price: 13900 },
  { label: '7 Photos + Statue & Decor', price: 16900 },
] as const;

export function isValidCategory(value: unknown): value is Category {
  return typeof value === 'string' && (CATEGORIES as readonly string[]).includes(value);
}

export function formatNumber(n: number): string {
  return Number(n || 0).toLocaleString('en-US');
}

export function formatAMD(n: number): string {
  return `${formatNumber(n)} ֏`;
}

export function getComponentStatus(
  c: Pick<ComponentDetail, 'count' | 'onWay'>
): ComponentStatus {
  if (c.onWay) return 'On The Way';
  if (c.count <= 0) return 'Out Stock';
  return 'In Stock';
}

export function isLowStock(c: Pick<ComponentDetail, 'count' | 'onWay'>): boolean {
  return !c.onWay && c.count > 0 && c.count <= 2;
}

export interface OrderMetrics {
  componentsCost: number;
  extraCost: number;
  totalCost: number;
  revenue: number;
  netIncome: number;
  incomePercent: number;
  totalPieces: number;
}

export function calculateOrderMetrics(
  order: Pick<Order, 'salePrice' | 'extraCost' | 'items'>
): OrderMetrics {
  const componentsCost = order.items.reduce(
    (sum, item) => sum + Number(item.unitCost || 0) * Number(item.qty || 0),
    0
  );
  const extraCost = Number(order.extraCost || 0);
  const totalCost = componentsCost + extraCost;
  const revenue = Number(order.salePrice || 0);
  const netIncome = revenue - totalCost;
  const incomePercent = revenue > 0 ? Math.round((netIncome / revenue) * 100) : 0;
  const totalPieces = order.items.reduce((sum, item) => sum + Number(item.qty || 0), 0);

  return {
    componentsCost,
    extraCost,
    totalCost,
    revenue,
    netIncome,
    incomePercent,
    totalPieces,
  };
}

export function getLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getDaysAgoDateString(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return getLocalDateString(d);
}

export function getMonthBounds(): { start: string; end: string } {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  return {
    start: getLocalDateString(start),
    end: getLocalDateString(end),
  };
}
