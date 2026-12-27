# Mini Museum Admin Panel — System Architecture

## 1. Tech Stack & Environments

| Layer | Technology | Notes |
|---|---|---|
| Framework | Next.js 15 (App Router) + TypeScript | Strict mode, server-side API routes |
| Styling | Tailwind CSS v3 + `lucide-react` | Custom museum palette (`#2F4838`, `#F7F6F1`, `#B59150`, `#1F2421`) |
| Database | Supabase PostgreSQL | Auto-fallback to `.minimuseum-local-db.json` when env vars are unset |
| Media | Cloudinary | Auto-fallback to Base64 Data URL when env vars are unset |
| Hosting | Vercel | `dev` branch -> Preview URL, `main` branch -> Production URL |
| Keep-Alive | GitHub Actions | Pings `/api/keep-alive` every 5 days to prevent Supabase free-tier pause |

### Two-Environment Matrix

| Environment | Git Branch | Supabase Project | Cloudinary Folder |
|---|---|---|---|
| Development / QA | `dev` | `minimuseum-dev` | `minimuseum-dev` |
| Production | `main` | `minimuseum-prod` | `minimuseum-prod` |

### Environment Variables (`.env.local` / Vercel)

```env
# Supabase (omit for automatic local JSON fallback)
NEXT_PUBLIC_SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=

# Cloudinary (omit for automatic local Data URL fallback)
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
CLOUDINARY_FOLDER=minimuseum-dev
```

---

## 2. Folder Structure

```text
├── .github/
│   └── workflows/
│       └── keep-alive.yml            # Cron ping every 5 days for dev & prod
├── supabase/
│   └── schema.sql                    # Idempotent Postgres schema (components, orders, order_components)
├── src/
│   ├── app/
│   │   ├── layout.tsx                # Inter + Noto Sans Armenian + Cormorant Garamond fonts
│   │   ├── globals.css               # Tailwind directives, scrollbar, tabular-nums, animations
│   │   ├── page.tsx                  # Renders <AdminShell />
│   │   └── api/
│   │       ├── components/
│   │       │   ├── route.ts          # GET (list), POST (create)
│   │       │   └── [id]/
│   │       │       └── route.ts      # GET (single), PATCH (update + ID cascade), DELETE
│   │       ├── orders/
│   │       │   ├── route.ts          # GET (list with items), POST (create sale + stock decrement)
│   │       │   └── [id]/
│   │       │       └── route.ts      # DELETE (remove order + optional stock restore)
│   │       ├── upload/
│   │       │   └── route.ts          # POST (upload image), DELETE (remove image)
│   │       └── keep-alive/
│   │           └── route.ts          # GET (lightweight DB heartbeat)
│   ├── components/
│   │   ├── AdminShell.tsx            # Top header, desktop pill nav, mobile bottom nav, state & routing
│   │   ├── SidebarStats.tsx          # Live Inventory & Incomes cards + mobile collapsible overview strip
│   │   ├── ComponentsView.tsx        # Search, 10-category & status filters, desktop table & mobile cards
│   │   ├── AddComponentView.tsx      # Add detail form, live photo preview/remove, initial count/usedCount/cost
│   │   ├── EditComponentModal.tsx    # Edit all fields (incl. ID & photo), duplicate check, order sync
│   │   ├── NewSaleView.tsx           # Museum sale builder: presets (13,900 / 16,900), component recipe picker, extraCost, live profit
│   │   ├── SalesHistoryView.tsx      # Date presets + custom range, KPI tiles, expandable museum orders, delete w/ restore toggle
│   │   ├── StockView.tsx             # Quick −/+ count steppers, usedCount display, clickable On The Way toggle
│   │   ├── ConfirmModal.tsx          # In-page confirmation dialog (replaces native confirm())
│   │   ├── Toast.tsx                 # In-page toast notifications (success / error)
│   │   └── StatusBadge.tsx           # Shared In Stock / On The Way / Out Stock pill + ComponentThumb
│   ├── lib/
│   │   ├── constants.ts              # CATEGORIES (10 Armenian), SALE_PRESETS, formatAMD, getComponentStatus, income math
│   │   ├── supabase.ts               # Server-side Supabase client singleton (nullable if unconfigured)
│   │   ├── seed.ts                   # 31 real Mini Museum details from Google Sheet + 2 sample orders
│   │   ├── db.ts                     # Unified repository (Supabase PostgreSQL ↔ .minimuseum-local-db.json)
│   │   └── cloudinary.ts             # Server-side Cloudinary upload/delete helper with local Data URL fallback
│   └── types/
│       └── index.ts                  # Exact domain types & API payload interfaces
├── .env.example
├── next.config.ts
├── tailwind.config.ts
├── tsconfig.json
└── package.json
```

---

## 3. Domain Types (`src/types/index.ts`)

```ts
export const CATEGORIES = [
  'Արձան',
  'Թղթեր',
  'Մեծ ռամկա',
  'Հատակ',
  'Լույս',
  'Մարդ',
  'Ռամկա',
  'Նստարան',
  'Դեկ․ լամպ',
  'Թղթե տոպրակ',
] as const;

export type Category = (typeof CATEGORIES)[number];

export type ComponentStatus = 'In Stock' | 'On The Way' | 'Out Stock';

export interface ComponentDetail {
  id: string;              // PK, trimmed uppercase (e.g. "ST-01", "LF-02", "FR-01")
  category: Category;      // One of the 10 Armenian categories
  title: string;           // Armenian type/name (e.g. "աղջիկ", "կարմիր", "ոսկեգույն")
  count: number;           // Current remaining quantity, integer >= 0
  usedCount: number;       // Total used quantity, integer >= 0 ("Օգտագործված")
  cost: number;            // Unit cost in AMD, integer >= 0 (defaults to 0 when unknown)
  onWay: boolean;          // "On The Way" status flag
  note: string;            // Optional notes
  photoUrl: string;        // Cloudinary URL, Data URL, or ""
  photoPublicId: string;   // Cloudinary public_id or ""
  createdAt: string;       // ISO timestamp
  updatedAt: string;       // ISO timestamp
}

export interface OrderComponent {
  id?: string;             // UUID PK (assigned by DB)
  orderId?: string;        // FK -> orders.id (ON DELETE CASCADE)
  componentId: string | null; // FK -> components.id (ON UPDATE CASCADE, ON DELETE SET NULL)
  category: Category;      // Snapshot at time of sale
  title: string;           // Snapshot at time of sale
  qty: number;             // Integer >= 1, how many of this detail were used in the museum
  unitCost: number;        // Unit cost snapshot in AMD, integer >= 0
}

export interface Order {
  id: string;              // PK, sequential "ORD-001", "ORD-002", ...
  date: string;            // "YYYY-MM-DD"
  title: string;           // e.g. "7 Photos + Statue" or "Custom Mini Museum"
  customer: string;        // Defaults to "No Name"
  phone: string;           // Defaults to ""
  salePrice: number;       // Integer AMD >= 0, total price customer paid (e.g. 13900 or 16900)
  extraCost: number;       // Integer AMD >= 0 (delivery, packaging, photo printing, etc.)
  note: string;            // Defaults to ""
  items: OrderComponent[]; // Details & quantities used inside this museum
  createdAt: string;       // ISO timestamp
}

export interface CreateComponentInput {
  id: string;
  category: Category;
  title: string;
  count: number;
  usedCount?: number;      // Defaults to 0
  cost?: number;           // Defaults to 0
  onWay?: boolean;         // Defaults to false
  note?: string;           // Defaults to ""
  photoUrl?: string;       // Defaults to ""
  photoPublicId?: string;  // Defaults to ""
}

export interface UpdateComponentInput extends Partial<CreateComponentInput> {}

export interface CreateOrderInput {
  date: string;            // "YYYY-MM-DD"
  title?: string;          // Defaults to "Custom Mini Museum"
  customer?: string;       // Defaults to "No Name"
  phone?: string;          // Defaults to ""
  salePrice: number;       // Integer AMD >= 0
  extraCost?: number;      // Integer AMD >= 0, defaults to 0
  note?: string;           // Defaults to ""
  items: Array<{
    componentId: string;
    qty: number;           // Integer >= 1
  }>;
}
```

### Shared Business Rules (`src/lib/constants.ts`)

- **Quick Sale Price Presets (`SALE_PRESETS`)**:
  ```ts
  export const SALE_PRESETS = [
    { label: '7 Photos', price: 13900 },
    { label: '7 Photos + Statue & Decor', price: 16900 },
  ] as const;
  ```
- **Component Status (`getComponentStatus`)**:
  `getComponentStatus(c: Pick<ComponentDetail, 'count' | 'onWay'>): ComponentStatus`:
  1. `c.onWay === true` -> `'On The Way'`
  2. `c.count <= 0` -> `'Out Stock'`
  3. Otherwise -> `'In Stock'`
- **Income Math (`calculateOrderMetrics`)**:
  - `componentsCost = sum(item.unitCost * item.qty)`
  - `totalCost = componentsCost + order.extraCost`
  - `netIncome = order.salePrice - totalCost`
  - `incomePercent = order.salePrice > 0 ? Math.round((netIncome / order.salePrice) * 100) : 0`
- **Currency Formatting**:
  - `formatAMD(n)`: `Number(n || 0).toLocaleString('en-US') + ' ֏'` (rendered with `tabular-nums`).

---

## 4. Data Layer Strategy (`src/lib/db.ts`)

`src/lib/db.ts` exposes a single async repository interface used by all API routes:
- `listComponents(): Promise<ComponentDetail[]>`
- `getComponentById(id: string): Promise<ComponentDetail | null>`
- `createComponent(input: CreateComponentInput): Promise<ComponentDetail>`
- `updateComponent(currentId: string, input: UpdateComponentInput): Promise<ComponentDetail>`
- `deleteComponent(id: string): Promise<ComponentDetail>` (returns deleted record so route can clean up Cloudinary photo)
- `listOrders(): Promise<Order[]>`
- `createOrder(input: CreateOrderInput): Promise<Order>`
- `deleteOrder(id: string, options?: { restoreStock?: boolean }): Promise<{ deletedId: string; stockRestored: boolean }>`
- `pingDatabase(): Promise<{ mode: 'supabase' | 'local'; componentCount: number }>`

### Typed Domain Errors (`src/lib/db.ts`)
- `ValidationError` -> mapped to `400 Bad Request`
- `NotFoundError` -> mapped to `404 Not Found`
- `ConflictError` -> mapped to `409 Conflict`

### Mode Selection
- **Supabase Mode** (active when both `process.env.NEXT_PUBLIC_SUPABASE_URL` and `process.env.SUPABASE_SERVICE_ROLE_KEY` are non-empty):
  - Maps `snake_case` DB columns (`used_count`, `on_way`, `photo_url`, `photo_public_id`, `created_at`, `updated_at`, `sale_price`, `extra_cost`, `order_id`, `component_id`, `unit_cost`) to `camelCase` TypeScript types.
  - Renaming `components.id` triggers PostgreSQL `ON UPDATE CASCADE` on `order_components.component_id`. Historical `category`, `title`, and `unit_cost` snapshots on `order_components` remain intact.
  - Deleting a component triggers `ON DELETE SET NULL` on `order_components.component_id` so past museum sales retain full history.
  - Deleting an order with `restoreStock !== false` first reads its `order_components`, aggregates `qty` per non-null `component_id`, updates each still-existing component (`count = count + qty`, `used_count = Math.max(0, used_count - qty)`), and then deletes the order (which cascades to `order_components`).
- **Local JSON Fallback Mode** (active automatically when Supabase env vars are absent):
  - Persists to `<projectRoot>/.minimuseum-local-db.json` (gitignored).
  - On first read, if `.minimuseum-local-db.json` does not exist, automatically seeds it with all **31 real Mini Museum details** from the Google Sheet + **2 sample orders** from `src/lib/seed.ts`.
  - Mirrors every PostgreSQL constraint in code:
    - Duplicate `component.id` check -> throws `ConflictError` (`409`).
    - Updating `component.id` cascades `item.componentId = newId` across all orders in the JSON store.
    - Deleting a component sets `item.componentId = null` on historical `order_components` (matching `ON DELETE SET NULL`).
    - Creating an order aggregates `qty` per `componentId`, verifies existence (`404`) and stock (`400`) before mutating anything, generates sequential `ORD-XXX` ID, inserts the order, and updates `component.count -= qty` and `component.usedCount += qty`.
    - Deleting an order honors `restoreStock` (default `true`): restores `component.count += qty` and `component.usedCount = Math.max(0, component.usedCount - qty)` for linked components that still exist before removing the order.

---

## 5. API Contracts

All error responses return `{ error: string }` with appropriate HTTP status codes (`400`, `404`, `409`, `500`).

### `GET /api/components`
- **Response `200`**: `{ components: ComponentDetail[] }` (ordered by `createdAt DESC`).

### `POST /api/components`
- **Body**: `CreateComponentInput`
- **Validation**:
  - `id`: required, trimmed & uppercased, matches `/^[A-Z0-9_-]{1,32}$/`.
  - `title`: required, non-empty string.
  - `category`: required, must be one of the 10 `CATEGORIES`.
  - `count`: required integer `>= 0`.
  - `usedCount`: optional integer `>= 0` (defaults to `0`).
  - `cost`: optional integer `>= 0` (defaults to `0`).
  - `onWay`: optional boolean (defaults to `false`).
  - Duplicate `id` check -> `409 Conflict` (`{ error: "Component ID already exists" }`).
- **Response `201`**: `{ component: ComponentDetail }`.

### `GET /api/components/[id]`
- **Response `200`**: `{ component: ComponentDetail }` or `404 Not Found`.

### `PATCH /api/components/[id]`
- **Body**: `UpdateComponentInput` (supports full Edit Modal AND quick stock `count` / `usedCount` / `onWay` updates).
- **Validation**:
  - Target `[id]` must exist -> `404 Not Found`.
  - If `body.id` is provided and differs from `[id]`: normalize uppercase, validate `/^[A-Z0-9_-]{1,32}$/`, check uniqueness -> `409 Conflict` if taken; update cascades to `order_components.component_id`.
  - If `category` provided: must be in `CATEGORIES`.
  - If `title` provided: must be non-empty.
  - If `count`, `usedCount`, or `cost` provided: must be integers `>= 0`.
  - If `photoUrl` changed or cleared and old `photoPublicId` exists, delete old asset from Cloudinary (best-effort, non-blocking).
- **Response `200`**: `{ component: ComponentDetail }`.

### `DELETE /api/components/[id]`
- **Behavior**: Deletes component (`404` if not found). Cleans up `photoPublicId` in Cloudinary if present (best-effort, non-blocking). Past `order_components` preserve historical snapshots with `component_id = NULL`.
- **Response `200`**: `{ deletedId: string }`.

### `GET /api/orders`
- **Response `200`**: `{ orders: Order[] }` (ordered by `date DESC, createdAt DESC`, each with nested `items: OrderComponent[]`).

### `POST /api/orders`
- **Body**: `CreateOrderInput`
- **Validation**:
  - `date`: required valid `YYYY-MM-DD` string.
  - `salePrice`: required integer `>= 0`.
  - `extraCost`: optional integer `>= 0` (defaults to `0`).
  - `items`: required non-empty array; every item must have non-empty `componentId` and integer `qty >= 1`.
  - **Aggregated Stock Validation**:
    - Aggregate requested `qty` per `componentId` (handles duplicate component entries in the same order payload).
    - Verify each `componentId` exists (`404 Not Found`: `{ error: "Component <ID> not found" }`).
    - Verify `component.count >= totalRequestedQty` (`400 Bad Request`: `{ error: "Insufficient stock for <ID>: requested X, available Y" }`).
- **Execution**:
  - Generates next sequential ID (`ORD-001`, `ORD-002`, ...) from highest existing `ORD-NNN`.
  - Defaults empty `title` to `'Custom Mini Museum'` and empty `customer` to `'No Name'`.
  - Snapshots `category`, `title`, and `unitCost` (from `component.cost`) onto each `order_components` record.
  - Inserts `orders` + `order_components`.
  - For each aggregated `componentId`, atomically updates:
    - `count = count - totalRequestedQty`
    - `usedCount = usedCount + totalRequestedQty`
- **Response `201`**: `{ order: Order }`.

### `DELETE /api/orders/[id]`
- **Query Params**:
  - `restoreStock` (optional, `'true' | 'false'`, **defaults to `'true'`**).
- **Behavior**:
  - Looks up order with its `items` (`404` if not found).
  - If `restoreStock !== 'false'`: aggregates `qty` per non-null `componentId` and for each linked component that still exists updates:
    - `count = count + qty`
    - `usedCount = Math.max(0, usedCount - qty)`
  - Deletes order (`order_components` removed via `ON DELETE CASCADE`).
- **Response `200`**: `{ deletedId: string, stockRestored: boolean }`.

### `POST /api/upload`
- **Body**: `multipart/form-data` with `file` field.
- **Validation**: Required file, MIME type in `image/jpeg | image/png | image/webp | image/gif`, size `<= 5 MB` (`400` on violation).
- **Behavior**:
  - Cloudinary configured -> uploads to `CLOUDINARY_FOLDER` (default `minimuseum-dev`) with `quality: 'auto', fetch_format: 'auto'`.
  - Cloudinary unconfigured -> returns Base64 Data URL (`publicId: ''`).
- **Response `200`**: `{ url: string, publicId: string }`.

### `DELETE /api/upload`
- **Body**: `{ publicId: string }`
- **Behavior**: If `publicId` is non-empty and Cloudinary is configured, destroys the asset.
- **Response `200`**: `{ deleted: boolean }`.

### `GET /api/keep-alive`
- **Behavior**: Calls `pingDatabase()`.
- **Response `200`**: `{ status: 'ok', mode: 'supabase' | 'local', componentCount: number, timestamp: string }`.

---

## 6. UI & Design System Guidelines

- **Language**: All UI chrome (navigation, labels, buttons, table headers, KPI tiles, status pills, toasts, confirmation dialogs, error messages) in **English**; category names (`CATEGORIES`) and component titles rendered cleanly in **Armenian** using `Noto Sans Armenian`.
- **Brand Palette**:
  - Primary / Forest Green: `#2F4838` (hover `#24382B`, subtle tint `#2F4838/10`)
  - Page Background / Warm Gallery Cream: `#F7F6F1`
  - Accent / Museum Gold: `#B59150`
  - Primary Ink: `#1F2421` (secondary muted ink `#5A635D`)
  - Cards: `#FFFFFF` with subtle border `border-[#2F4838]/12`
  - Toast background: `#1F2421`
- **Typography**: `Inter` (UI sans), `Noto Sans Armenian` (Armenian script), `Cormorant Garamond` (Mini Museum wordmark & editorial display accents).
- **No Native Dialogs**: Zero `alert()`, `confirm()`, or `prompt()` calls anywhere. Use `<Toast />` for notifications/errors and `<ConfirmModal />` for delete confirmations (with stock-restore notice on order deletion).
- **Responsive Layout**: Desktop sticky top header + 3/9 sidebar/content grid; Mobile `< 1024px` collapsible `Live Overview` strip + fixed bottom nav + card views + stacked `New Sale` builder.
- **Dynamic Dates**: Default `Sale Date` and `Today` / `7 Days` / `This Month` presets to the real current local date.

---

## 7. Numbered Implementation Tasks for Web Developer

1. **Project Scaffold & Design Tokens**
   - Initialize Next.js 15 (App Router), TypeScript, Tailwind CSS v3, `lucide-react`, `@supabase/supabase-js`, `cloudinary`.
   - Configure `tailwind.config.ts` with `museum` (forest green scale anchored at `#2F4838`), `cream` (`#F7F6F1`), `gold` (`#B59150`), and `ink` (`#1F2421`) tokens; load `Inter`, `Noto Sans Armenian`, and `Cormorant Garamond` via `next/font/google` in `src/app/layout.tsx`.
   - Create `.env.example`, update `.gitignore` (include `.minimuseum-local-db.json`), and configure `next.config.ts` (`images: { unoptimized: true }`).

2. **Types, Constants & Real Seed Data**
   - Implement `src/types/index.ts` and `src/lib/constants.ts` (all 10 Armenian `CATEGORIES`, `SALE_PRESETS`, `formatAMD`, `getComponentStatus`, `calculateOrderMetrics`).
   - Implement `src/lib/seed.ts` containing all 31 real Mini Museum details from the Google Sheet (with accurate `id`, `category`, `title`, `count`, `usedCount`, `cost`, `onWay`, `note`) plus 2 realistic sample orders (`ORD-002`, `ORD-001`).

3. **Data Layer & Cloudinary Helper**
   - Implement `src/lib/supabase.ts` (nullable server-side client) and `src/lib/cloudinary.ts` (upload/delete with automatic Base64 Data URL fallback).
   - Implement `src/lib/db.ts` supporting both Supabase PostgreSQL and `.minimuseum-local-db.json` fallback with typed errors (`ValidationError`, `NotFoundError`, `ConflictError`), duplicate ID check, ID rename cascade, aggregated stock validation, `count` decrement + `usedCount` increment on sale, optional stock restoration on order delete, and `pingDatabase()`.

4. **API Routes**
   - Implement `/api/components`, `/api/components/[id]`, `/api/orders`, `/api/orders/[id]`, `/api/upload`, and `/api/keep-alive` strictly adhering to Section 5 contracts.

5. **Shared UI Shell & Live Analytics**
   - Build `Toast.tsx`, `ConfirmModal.tsx`, `StatusBadge.tsx` (status pill + `ComponentThumb`), `SidebarStats.tsx` (Live Inventory & Incomes cards + mobile collapsible overview strip), and `AdminShell.tsx` (header, nav pills, mobile bottom nav, global components & orders state synced with APIs).

6. **Components Inventory, Add Detail & Edit Modal**
   - Build `ComponentsView.tsx` (search by ID/title/note, all 10 Armenian categories + status filters, desktop table showing `Count` & `Used`, mobile cards, quick `Edit` & `Delete` via `ConfirmModal`).
   - Build `AddComponentView.tsx` (live photo upload preview/remove via `/api/upload`, all 10 categories, `count`, `usedCount`, `cost`, `onWay` toggle, `note`).
   - Build `EditComponentModal.tsx` (all fields editable including `ID` with duplicate check & automatic order sync, live photo replace/remove).

7. **New Museum Sale, Sales History & Quick Stock**
   - Build `NewSaleView.tsx` (sale title, quick price preset buttons for `7 Photos (13,900 ֏)` and `7 Photos + Statue & Decor (16,900 ֏)` plus custom price input, `extraCost` input, customer/phone/date/note, component recipe picker with stock-enforced `−/+` steppers, live `Components Cost` / `Total Cost` / `Net Income` / `Margin %` summary, `Complete Sale` calling `POST /api/orders`).
   - Build `SalesHistoryView.tsx` (real-date `All` / `Today` / `7 Days` / `This Month` presets, custom date range, category filter, KPI overview tiles, expandable order cards showing all used details & cost breakdown, delete with `ConfirmModal` including restore-stock option).
   - Build `StockView.tsx` (search + category filter, clickable status badge toggling `onWay`, instant `−/+` count steppers and `Used` badge persisting via `PATCH /api/components/[id]`).

8. **Keep-Alive Workflow & Build Verification**
   - Add `.github/workflows/keep-alive.yml` (cron every 5 days pinging `DEV_APP_URL` and `PROD_APP_URL` `/api/keep-alive`).
   - Run `npm run build` to verify zero TypeScript/ESLint/build errors and smoke-test all API endpoints in local JSON fallback mode.
