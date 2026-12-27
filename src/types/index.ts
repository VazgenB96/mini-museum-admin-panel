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
  id: string;
  category: Category;
  title: string;
  count: number;
  usedCount: number;
  cost: number;
  onWay: boolean;
  note: string;
  photoUrl: string;
  photoPublicId: string;
  createdAt: string;
  updatedAt: string;
}

export interface OrderComponent {
  id?: string;
  orderId?: string;
  componentId: string | null;
  category: Category;
  title: string;
  qty: number;
  unitCost: number;
}

export interface Order {
  id: string;
  date: string;
  title: string;
  customer: string;
  phone: string;
  salePrice: number;
  extraCost: number;
  note: string;
  items: OrderComponent[];
  createdAt: string;
}

export interface CreateComponentInput {
  id: string;
  category: Category;
  title: string;
  count: number;
  usedCount?: number;
  cost?: number;
  onWay?: boolean;
  note?: string;
  photoUrl?: string;
  photoPublicId?: string;
}

export type UpdateComponentInput = Partial<CreateComponentInput>;

export interface CreateOrderInput {
  date: string;
  title?: string;
  customer?: string;
  phone?: string;
  salePrice: number;
  extraCost?: number;
  note?: string;
  items: Array<{
    componentId: string;
    qty: number;
  }>;
}
