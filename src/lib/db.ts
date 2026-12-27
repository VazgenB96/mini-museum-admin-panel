import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import type {
  Category,
  ComponentDetail,
  CreateComponentInput,
  CreateOrderInput,
  Order,
  OrderComponent,
  UpdateComponentInput,
} from '@/types';
import { isValidCategory } from './constants';
import { createSeedData } from './seed';
import { getSupabaseClient } from './supabase';

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

export class NotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NotFoundError';
  }
}

export class ConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ConflictError';
  }
}

const LOCAL_DB_PATH = process.env.VERCEL
  ? path.join('/tmp', '.minimuseum-local-db.json')
  : path.join(process.cwd(), '.minimuseum-local-db.json');
const COMPONENT_ID_REGEX = /^[A-Z0-9_-]{1,32}$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

interface LocalDbStore {
  components: ComponentDetail[];
  orders: Order[];
}

interface ComponentRow {
  id: string;
  category: Category;
  title: string;
  count: number;
  used_count: number;
  cost: number;
  on_way: boolean;
  note: string;
  photo_url: string;
  photo_public_id: string;
  created_at: string;
  updated_at: string;
}

interface OrderComponentRow {
  id: string;
  order_id: string;
  component_id: string | null;
  category: Category;
  title: string;
  qty: number;
  unit_cost: number;
}

interface OrderRow {
  id: string;
  date: string;
  title: string;
  customer: string;
  phone: string;
  sale_price: number;
  extra_cost: number;
  note: string;
  created_at: string;
  order_components?: OrderComponentRow[];
}

function mapComponentRow(row: ComponentRow): ComponentDetail {
  return {
    id: row.id,
    category: row.category,
    title: row.title,
    count: Number(row.count ?? 0),
    usedCount: Number(row.used_count ?? 0),
    cost: Number(row.cost ?? 0),
    onWay: Boolean(row.on_way),
    note: row.note ?? '',
    photoUrl: row.photo_url ?? '',
    photoPublicId: row.photo_public_id ?? '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapOrderComponentRow(row: OrderComponentRow): OrderComponent {
  return {
    id: row.id,
    orderId: row.order_id,
    componentId: row.component_id,
    category: row.category,
    title: row.title,
    qty: Number(row.qty),
    unitCost: Number(row.unit_cost ?? 0),
  };
}

function mapOrderRow(row: OrderRow): Order {
  return {
    id: row.id,
    date: typeof row.date === 'string' ? row.date.slice(0, 10) : String(row.date),
    title: row.title ?? 'Custom Mini Museum',
    customer: row.customer ?? 'No Name',
    phone: row.phone ?? '',
    salePrice: Number(row.sale_price ?? 0),
    extraCost: Number(row.extra_cost ?? 0),
    note: row.note ?? '',
    items: (row.order_components ?? []).map(mapOrderComponentRow),
    createdAt: row.created_at,
  };
}

function normalizeComponentId(raw: unknown): string {
  if (typeof raw !== 'string') {
    throw new ValidationError('Component ID is required');
  }
  const normalized = raw.trim().toUpperCase();
  if (!COMPONENT_ID_REGEX.test(normalized)) {
    throw new ValidationError(
      'Component ID must be 1–32 characters using A–Z, 0–9, "_" or "-"'
    );
  }
  return normalized;
}

function validateNonNegativeInt(value: unknown, field: string): number {
  const num = Number(value);
  if (!Number.isInteger(num) || num < 0) {
    throw new ValidationError(`${field} must be a non-negative integer`);
  }
  return num;
}

function generateNextOrderId(existingIds: string[]): string {
  let maxNum = 0;
  for (const id of existingIds) {
    const match = /^ORD-(\d+)$/i.exec(id.trim());
    if (match) {
      const n = parseInt(match[1], 10);
      if (n > maxNum) maxNum = n;
    }
  }
  return `ORD-${String(maxNum + 1).padStart(3, '0')}`;
}

async function readLocalDb(): Promise<LocalDbStore> {
  try {
    const raw = await fs.readFile(LOCAL_DB_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as LocalDbStore;
    if (Array.isArray(parsed.components) && Array.isArray(parsed.orders)) {
      return parsed;
    }
  } catch {
    // File does not exist yet or is invalid; auto-seed below
  }
  const seeded = createSeedData();
  await writeLocalDb(seeded);
  return seeded;
}

async function writeLocalDb(store: LocalDbStore): Promise<void> {
  await fs.writeFile(LOCAL_DB_PATH, JSON.stringify(store, null, 2), 'utf-8');
}

// ============================================================================
// COMPONENTS REPOSITORY
// ============================================================================

export async function listComponents(): Promise<ComponentDetail[]> {
  const supabase = getSupabaseClient();
  if (supabase) {
    const { data, error } = await supabase
      .from('components')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    return (data as ComponentRow[]).map(mapComponentRow);
  }

  const db = await readLocalDb();
  return [...db.components].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export async function getComponentById(id: string): Promise<ComponentDetail | null> {
  const normalized = id.trim().toUpperCase();
  const supabase = getSupabaseClient();
  if (supabase) {
    const { data, error } = await supabase
      .from('components')
      .select('*')
      .eq('id', normalized)
      .maybeSingle();

    if (error) throw new Error(error.message);
    return data ? mapComponentRow(data as ComponentRow) : null;
  }

  const db = await readLocalDb();
  return db.components.find((c) => c.id.toUpperCase() === normalized) ?? null;
}

export async function createComponent(
  input: CreateComponentInput
): Promise<ComponentDetail> {
  const id = normalizeComponentId(input.id);

  if (!isValidCategory(input.category)) {
    throw new ValidationError('Invalid category');
  }
  const title = typeof input.title === 'string' ? input.title.trim() : '';
  if (!title) {
    throw new ValidationError('Detail name is required');
  }

  const count = validateNonNegativeInt(input.count, 'count');
  const usedCount =
    input.usedCount !== undefined
      ? validateNonNegativeInt(input.usedCount, 'usedCount')
      : 0;
  const cost =
    input.cost !== undefined ? validateNonNegativeInt(input.cost, 'cost') : 0;
  const onWay = Boolean(input.onWay ?? false);
  const note = typeof input.note === 'string' ? input.note.trim() : '';
  const photoUrl = typeof input.photoUrl === 'string' ? input.photoUrl : '';
  const photoPublicId =
    typeof input.photoPublicId === 'string' ? input.photoPublicId : '';

  const supabase = getSupabaseClient();
  if (supabase) {
    const existing = await getComponentById(id);
    if (existing) {
      throw new ConflictError('Component ID already exists');
    }

    const { data, error } = await supabase
      .from('components')
      .insert({
        id,
        category: input.category,
        title,
        count,
        used_count: usedCount,
        cost,
        on_way: onWay,
        note,
        photo_url: photoUrl,
        photo_public_id: photoPublicId,
      })
      .select('*')
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new ConflictError('Component ID already exists');
      }
      throw new Error(error.message);
    }
    return mapComponentRow(data as ComponentRow);
  }

  const db = await readLocalDb();
  if (db.components.some((c) => c.id.toUpperCase() === id)) {
    throw new ConflictError('Component ID already exists');
  }

  const now = new Date().toISOString();
  const created: ComponentDetail = {
    id,
    category: input.category,
    title,
    count,
    usedCount,
    cost,
    onWay,
    note,
    photoUrl,
    photoPublicId,
    createdAt: now,
    updatedAt: now,
  };

  db.components.unshift(created);
  await writeLocalDb(db);
  return created;
}

export async function updateComponent(
  currentId: string,
  input: UpdateComponentInput
): Promise<{ component: ComponentDetail; previousPhotoPublicId: string }> {
  const origId = currentId.trim().toUpperCase();
  const existing = await getComponentById(origId);
  if (!existing) {
    throw new NotFoundError(`Component ${origId} not found`);
  }

  const nextId =
    input.id !== undefined ? normalizeComponentId(input.id) : existing.id;

  if (input.category !== undefined && !isValidCategory(input.category)) {
    throw new ValidationError('Invalid category');
  }

  let nextTitle = existing.title;
  if (input.title !== undefined) {
    const trimmed = typeof input.title === 'string' ? input.title.trim() : '';
    if (!trimmed) {
      throw new ValidationError('Detail name cannot be empty');
    }
    nextTitle = trimmed;
  }

  const nextCount =
    input.count !== undefined
      ? validateNonNegativeInt(input.count, 'count')
      : existing.count;
  const nextUsedCount =
    input.usedCount !== undefined
      ? validateNonNegativeInt(input.usedCount, 'usedCount')
      : existing.usedCount;
  const nextCost =
    input.cost !== undefined
      ? validateNonNegativeInt(input.cost, 'cost')
      : existing.cost;
  const nextOnWay =
    input.onWay !== undefined ? Boolean(input.onWay) : existing.onWay;
  const nextNote =
    input.note !== undefined
      ? typeof input.note === 'string'
        ? input.note.trim()
        : ''
      : existing.note;
  const nextPhotoUrl =
    input.photoUrl !== undefined ? String(input.photoUrl ?? '') : existing.photoUrl;
  const nextPhotoPublicId =
    input.photoPublicId !== undefined
      ? String(input.photoPublicId ?? '')
      : input.photoUrl !== undefined && input.photoUrl !== existing.photoUrl
        ? ''
        : existing.photoPublicId;

  const previousPhotoPublicId =
    input.photoUrl !== undefined &&
    nextPhotoUrl !== existing.photoUrl &&
    existing.photoPublicId
      ? existing.photoPublicId
      : '';

  const supabase = getSupabaseClient();
  if (supabase) {
    if (nextId !== existing.id) {
      const conflict = await getComponentById(nextId);
      if (conflict) {
        throw new ConflictError('Component ID already exists');
      }
    }

    const { data, error } = await supabase
      .from('components')
      .update({
        id: nextId,
        category: input.category ?? existing.category,
        title: nextTitle,
        count: nextCount,
        used_count: nextUsedCount,
        cost: nextCost,
        on_way: nextOnWay,
        note: nextNote,
        photo_url: nextPhotoUrl,
        photo_public_id: nextPhotoPublicId,
      })
      .eq('id', existing.id)
      .select('*')
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new ConflictError('Component ID already exists');
      }
      throw new Error(error.message);
    }

    return {
      component: mapComponentRow(data as ComponentRow),
      previousPhotoPublicId,
    };
  }

  const db = await readLocalDb();
  const idx = db.components.findIndex((c) => c.id.toUpperCase() === origId);
  if (idx === -1) {
    throw new NotFoundError(`Component ${origId} not found`);
  }

  if (
    nextId !== existing.id &&
    db.components.some((c) => c.id.toUpperCase() === nextId)
  ) {
    throw new ConflictError('Component ID already exists');
  }

  const updated: ComponentDetail = {
    ...existing,
    id: nextId,
    category: input.category ?? existing.category,
    title: nextTitle,
    count: nextCount,
    usedCount: nextUsedCount,
    cost: nextCost,
    onWay: nextOnWay,
    note: nextNote,
    photoUrl: nextPhotoUrl,
    photoPublicId: nextPhotoPublicId,
    updatedAt: new Date().toISOString(),
  };

  db.components[idx] = updated;

  // Mirror PostgreSQL ON UPDATE CASCADE on order_components.component_id
  if (nextId !== existing.id) {
    for (const order of db.orders) {
      for (const item of order.items) {
        if (item.componentId === existing.id) {
          item.componentId = nextId;
        }
      }
    }
  }

  await writeLocalDb(db);
  return { component: updated, previousPhotoPublicId };
}

export async function deleteComponent(id: string): Promise<ComponentDetail> {
  const normalized = id.trim().toUpperCase();
  const existing = await getComponentById(normalized);
  if (!existing) {
    throw new NotFoundError(`Component ${normalized} not found`);
  }

  const supabase = getSupabaseClient();
  if (supabase) {
    const { error } = await supabase
      .from('components')
      .delete()
      .eq('id', existing.id);

    if (error) throw new Error(error.message);
    return existing;
  }

  const db = await readLocalDb();
  db.components = db.components.filter((c) => c.id.toUpperCase() !== normalized);

  // Mirror PostgreSQL ON DELETE SET NULL on order_components.component_id
  for (const order of db.orders) {
    for (const item of order.items) {
      if (item.componentId === existing.id) {
        item.componentId = null;
      }
    }
  }

  await writeLocalDb(db);
  return existing;
}

// ============================================================================
// ORDERS REPOSITORY
// ============================================================================

export async function listOrders(): Promise<Order[]> {
  const supabase = getSupabaseClient();
  if (supabase) {
    const { data, error } = await supabase
      .from('orders')
      .select('*, order_components(*)')
      .order('date', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    return (data as OrderRow[]).map(mapOrderRow);
  }

  const db = await readLocalDb();
  return [...db.orders].sort((a, b) => {
    const dateDiff = b.date.localeCompare(a.date);
    if (dateDiff !== 0) return dateDiff;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

export async function createOrder(input: CreateOrderInput): Promise<Order> {
  const date = typeof input.date === 'string' ? input.date.trim() : '';
  if (!DATE_REGEX.test(date)) {
    throw new ValidationError('Valid sale date (YYYY-MM-DD) is required');
  }

  const salePrice = validateNonNegativeInt(input.salePrice, 'salePrice');
  const extraCost =
    input.extraCost !== undefined
      ? validateNonNegativeInt(input.extraCost, 'extraCost')
      : 0;

  if (!Array.isArray(input.items) || input.items.length === 0) {
    throw new ValidationError('At least one component detail is required');
  }

  // Aggregate requested qty per componentId
  const aggregatedQty = new Map<string, number>();
  const normalizedItems: Array<{ componentId: string; qty: number }> = [];

  for (const rawItem of input.items) {
    const compId =
      typeof rawItem?.componentId === 'string'
        ? rawItem.componentId.trim().toUpperCase()
        : '';
    if (!compId) {
      throw new ValidationError('Every order item must have a componentId');
    }
    const qty = Number(rawItem.qty);
    if (!Number.isInteger(qty) || qty < 1) {
      throw new ValidationError(`Quantity for ${compId} must be an integer >= 1`);
    }
    normalizedItems.push({ componentId: compId, qty });
    aggregatedQty.set(compId, (aggregatedQty.get(compId) ?? 0) + qty);
  }

  const title =
    typeof input.title === 'string' && input.title.trim()
      ? input.title.trim()
      : 'Custom Mini Museum';
  const customer =
    typeof input.customer === 'string' && input.customer.trim()
      ? input.customer.trim()
      : 'No Name';
  const phone = typeof input.phone === 'string' ? input.phone.trim() : '';
  const note = typeof input.note === 'string' ? input.note.trim() : '';

  const supabase = getSupabaseClient();
  if (supabase) {
    const compIds = Array.from(aggregatedQty.keys());
    const { data: compRows, error: compErr } = await supabase
      .from('components')
      .select('*')
      .in('id', compIds);

    if (compErr) throw new Error(compErr.message);

    const compMap = new Map<string, ComponentDetail>();
    for (const row of (compRows ?? []) as ComponentRow[]) {
      compMap.set(row.id.toUpperCase(), mapComponentRow(row));
    }

    // Validate existence & aggregated stock before mutating anything
    for (const [compId, totalQty] of aggregatedQty.entries()) {
      const comp = compMap.get(compId);
      if (!comp) {
        throw new NotFoundError(`Component ${compId} not found`);
      }
      if (comp.count < totalQty) {
        throw new ValidationError(
          `Insufficient stock for ${compId}: requested ${totalQty}, available ${comp.count}`
        );
      }
    }

    // Generate next sequential ORD-NNN ID
    const { data: existingOrders, error: idErr } = await supabase
      .from('orders')
      .select('id');
    if (idErr) throw new Error(idErr.message);

    const orderId = generateNextOrderId(
      ((existingOrders ?? []) as Array<{ id: string }>).map((r) => r.id)
    );

    const { data: orderRow, error: orderErr } = await supabase
      .from('orders')
      .insert({
        id: orderId,
        date,
        title,
        customer,
        phone,
        sale_price: salePrice,
        extra_cost: extraCost,
        note,
      })
      .select('*')
      .single();

    if (orderErr) throw new Error(orderErr.message);

    const itemInserts = normalizedItems.map((it) => {
      const comp = compMap.get(it.componentId)!;
      return {
        order_id: orderId,
        component_id: comp.id,
        category: comp.category,
        title: comp.title,
        qty: it.qty,
        unit_cost: comp.cost,
      };
    });

    const { data: insertedItems, error: itemsErr } = await supabase
      .from('order_components')
      .insert(itemInserts)
      .select('*');

    if (itemsErr) throw new Error(itemsErr.message);

    // Deduct stock & increment used_count
    for (const [compId, totalQty] of aggregatedQty.entries()) {
      const comp = compMap.get(compId)!;
      const { error: updErr } = await supabase
        .from('components')
        .update({
          count: comp.count - totalQty,
          used_count: comp.usedCount + totalQty,
        })
        .eq('id', comp.id);

      if (updErr) throw new Error(updErr.message);
    }

    return mapOrderRow({
      ...(orderRow as OrderRow),
      order_components: (insertedItems ?? []) as OrderComponentRow[],
    });
  }

  // Local JSON mode
  const db = await readLocalDb();
  const compMap = new Map<string, ComponentDetail>();
  for (const c of db.components) {
    compMap.set(c.id.toUpperCase(), c);
  }

  for (const [compId, totalQty] of aggregatedQty.entries()) {
    const comp = compMap.get(compId);
    if (!comp) {
      throw new NotFoundError(`Component ${compId} not found`);
    }
    if (comp.count < totalQty) {
      throw new ValidationError(
        `Insufficient stock for ${compId}: requested ${totalQty}, available ${comp.count}`
      );
    }
  }

  const orderId = generateNextOrderId(db.orders.map((o) => o.id));
  const now = new Date().toISOString();

  const orderItems: OrderComponent[] = normalizedItems.map((it) => {
    const comp = compMap.get(it.componentId)!;
    return {
      id: crypto.randomUUID(),
      orderId,
      componentId: comp.id,
      category: comp.category,
      title: comp.title,
      qty: it.qty,
      unitCost: comp.cost,
    };
  });

  for (const [compId, totalQty] of aggregatedQty.entries()) {
    const comp = compMap.get(compId)!;
    comp.count -= totalQty;
    comp.usedCount += totalQty;
    comp.updatedAt = now;
  }

  const newOrder: Order = {
    id: orderId,
    date,
    title,
    customer,
    phone,
    salePrice,
    extraCost,
    note,
    items: orderItems,
    createdAt: now,
  };

  db.orders.unshift(newOrder);
  await writeLocalDb(db);
  return newOrder;
}

export async function deleteOrder(
  id: string,
  options?: { restoreStock?: boolean }
): Promise<{ deletedId: string; stockRestored: boolean }> {
  const orderId = id.trim().toUpperCase();
  const restoreStock = options?.restoreStock !== false;

  const supabase = getSupabaseClient();
  if (supabase) {
    const { data: orderRow, error: fetchErr } = await supabase
      .from('orders')
      .select('*, order_components(*)')
      .eq('id', orderId)
      .maybeSingle();

    if (fetchErr) throw new Error(fetchErr.message);
    if (!orderRow) {
      throw new NotFoundError(`Order ${orderId} not found`);
    }

    const order = mapOrderRow(orderRow as OrderRow);

    if (restoreStock) {
      const restoreMap = new Map<string, number>();
      for (const item of order.items) {
        if (item.componentId) {
          restoreMap.set(
            item.componentId,
            (restoreMap.get(item.componentId) ?? 0) + item.qty
          );
        }
      }

      if (restoreMap.size > 0) {
        const compIds = Array.from(restoreMap.keys());
        const { data: compRows, error: compErr } = await supabase
          .from('components')
          .select('*')
          .in('id', compIds);

        if (compErr) throw new Error(compErr.message);

        for (const row of (compRows ?? []) as ComponentRow[]) {
          const qtyToRestore = restoreMap.get(row.id) ?? 0;
          if (qtyToRestore > 0) {
            const { error: updErr } = await supabase
              .from('components')
              .update({
                count: Number(row.count) + qtyToRestore,
                used_count: Math.max(0, Number(row.used_count) - qtyToRestore),
              })
              .eq('id', row.id);

            if (updErr) throw new Error(updErr.message);
          }
        }
      }
    }

    const { error: delErr } = await supabase
      .from('orders')
      .delete()
      .eq('id', orderId);

    if (delErr) throw new Error(delErr.message);

    return { deletedId: orderId, stockRestored: restoreStock };
  }

  // Local JSON mode
  const db = await readLocalDb();
  const orderIdx = db.orders.findIndex((o) => o.id.toUpperCase() === orderId);
  if (orderIdx === -1) {
    throw new NotFoundError(`Order ${orderId} not found`);
  }

  const order = db.orders[orderIdx];
  if (restoreStock) {
    const restoreMap = new Map<string, number>();
    for (const item of order.items) {
      if (item.componentId) {
        restoreMap.set(
          item.componentId.toUpperCase(),
          (restoreMap.get(item.componentId.toUpperCase()) ?? 0) + item.qty
        );
      }
    }

    const now = new Date().toISOString();
    for (const comp of db.components) {
      const qtyToRestore = restoreMap.get(comp.id.toUpperCase()) ?? 0;
      if (qtyToRestore > 0) {
        comp.count += qtyToRestore;
        comp.usedCount = Math.max(0, comp.usedCount - qtyToRestore);
        comp.updatedAt = now;
      }
    }
  }

  db.orders.splice(orderIdx, 1);
  await writeLocalDb(db);

  return { deletedId: order.id, stockRestored: restoreStock };
}

export async function pingDatabase(): Promise<{
  mode: 'supabase' | 'local';
  componentCount: number;
}> {
  const supabase = getSupabaseClient();
  if (supabase) {
    const { count, error } = await supabase
      .from('components')
      .select('*', { count: 'exact', head: true });

    if (error) throw new Error(error.message);
    return { mode: 'supabase', componentCount: count ?? 0 };
  }

  const db = await readLocalDb();
  return { mode: 'local', componentCount: db.components.length };
}
