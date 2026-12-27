import type { Category, ComponentDetail, Order } from '@/types';
import { getDaysAgoDateString, getLocalDateString } from './constants';

interface RawDetailSeed {
  id: string;
  category: Category;
  title: string;
  count: number;
  usedCount: number;
  cost: number;
  onWay?: boolean;
  note?: string;
}

// All 31 real Mini Museum details from the Google Sheet across 10 Armenian categories
const RAW_DETAILS: RawDetailSeed[] = [
  // 1. Արձան
  { id: 'ST-01', category: 'Արձան', title: 'աղջիկ', count: 3, usedCount: 0, cost: 0 },
  { id: 'ST-02', category: 'Արձան', title: 'տղա', count: 6, usedCount: 1, cost: 0 },
  // 2. Թղթեր
  { id: 'PP-01', category: 'Թղթեր', title: 'կարմիր', count: 32, usedCount: 0, cost: 0 },
  { id: 'PP-02', category: 'Թղթեր', title: 'կապույտ', count: 25, usedCount: 5, cost: 0 },
  { id: 'PP-03', category: 'Թղթեր', title: 'կանաչ', count: 9, usedCount: 4, cost: 0 },
  { id: 'PP-04', category: 'Թղթեր', title: 'սպիտակ ռուլոն', count: 1, usedCount: 0, cost: 0 },
  { id: 'PP-05', category: 'Թղթեր', title: 'կարմիր մեծ', count: 1, usedCount: 0, cost: 0 },
  { id: 'PP-06', category: 'Թղթեր', title: 'սպիտակ աբոյ', count: 1, usedCount: 0, cost: 0 },
  { id: 'PP-07', category: 'Թղթեր', title: 'կարչնվի կտրտած', count: 1, usedCount: 0, cost: 0 },
  { id: 'PP-08', category: 'Թղթեր', title: 'կապույտ կտրտած', count: 1, usedCount: 0, cost: 0 },
  { id: 'PP-09', category: 'Թղթեր', title: 'կարմիր կտրտած', count: 1, usedCount: 0, cost: 0 },
  // 3. Մեծ ռամկա
  { id: 'LF-01', category: 'Մեծ ռամկա', title: 'սև', count: 5, usedCount: 0, cost: 0 },
  {
    id: 'LF-02',
    category: 'Մեծ ռամկա',
    title: 'սպիտակ',
    count: 9,
    usedCount: 0,
    cost: 0,
    note: 'ևս 3 հատ Չինաստանից պետք է գա (Վ․ եկել է 05.12)',
  },
  { id: 'LF-03', category: 'Մեծ ռամկա', title: 'սպիտակ փոքր չափի', count: 1, usedCount: 0, cost: 0 },
  // 4. Հատակ
  { id: 'FL-01', category: 'Հատակ', title: 'մուգ գույնի ռուլոն', count: 1, usedCount: 0, cost: 0 },
  { id: 'FL-02', category: 'Հատակ', title: 'բաց գույնի', count: 0, usedCount: 0, cost: 0 },
  { id: 'FL-03', category: 'Հատակ', title: 'սև սպիտակ փախլավա', count: 5, usedCount: 0, cost: 0 },
  // 5. Լույս
  { id: 'LT-01', category: 'Լույս', title: 'դեղին', count: 18, usedCount: 0, cost: 0 },
  { id: 'LT-02', category: 'Լույս', title: 'սպիտակ', count: 28, usedCount: 0, cost: 0 },
  // 6. Մարդ
  {
    id: 'PL-01',
    category: 'Մարդ',
    title: 'կանգնած',
    count: 44,
    usedCount: 16,
    cost: 250,
    note: '1 մարդը 250 դրամ',
  },
  { id: 'PL-02', category: 'Մարդ', title: 'նստած', count: 21, usedCount: 0, cost: 250 },
  // 7. Ռամկա
  { id: 'FR-01', category: 'Ռամկա', title: 'ոսկեգույն', count: 35, usedCount: 0, cost: 0 },
  { id: 'FR-02', category: 'Ռամկա', title: 'ուրիշ ոսկեգույն', count: 7, usedCount: 0, cost: 0 },
  { id: 'FR-03', category: 'Ռամկա', title: 'արծաթագույն', count: 42, usedCount: 0, cost: 0 },
  { id: 'FR-04', category: 'Ռամկա', title: 'սպիտակ', count: 18, usedCount: 0, cost: 0 },
  { id: 'FR-05', category: 'Ռամկա', title: 'փեթակ', count: 5, usedCount: 0, cost: 0 },
  // 8. Նստարան
  { id: 'BN-01', category: 'Նստարան', title: 'նստարան', count: 2, usedCount: 0, cost: 0 },
  // 9. Դեկ․ լամպ
  {
    id: 'LP-01',
    category: 'Դեկ․ լամպ',
    title: 'սև լամպ',
    count: 5,
    usedCount: 0,
    cost: 0,
    note: '1-ը մի փոքր այլ դիզայնով է',
  },
  { id: 'LP-02', category: 'Դեկ․ լամպ', title: 'ոսկեգույն լամպ', count: 6, usedCount: 0, cost: 0 },
  { id: 'LP-03', category: 'Դեկ․ լամպ', title: 'կարչնվի լամպ', count: 5, usedCount: 0, cost: 0 },
  // 10. Թղթե տոպրակ
  { id: 'BG-01', category: 'Թղթե տոպրակ', title: 'լոգոյով տոպրակ', count: 6, usedCount: 4, cost: 0 },
];

export function createSeedData(): { components: ComponentDetail[]; orders: Order[] } {
  const baseTime = Date.now();
  const components: ComponentDetail[] = RAW_DETAILS.map((item, idx) => {
    // Preserve natural spreadsheet order when sorted by createdAt DESC
    const ts = new Date(baseTime - idx * 60_000).toISOString();
    return {
      id: item.id,
      category: item.category,
      title: item.title,
      count: item.count,
      usedCount: item.usedCount,
      cost: item.cost,
      onWay: item.onWay ?? false,
      note: item.note ?? '',
      photoUrl: '',
      photoPublicId: '',
      createdAt: ts,
      updatedAt: ts,
    };
  });

  const today = getLocalDateString();
  const fourDaysAgo = getDaysAgoDateString(4);

  const orders: Order[] = [
    {
      id: 'ORD-002',
      date: today,
      title: '7 Photos + Statue — Classic Gold Gallery',
      customer: 'Անի Սարգսյան',
      phone: '094 552 120',
      salePrice: 16900,
      extraCost: 1000,
      note: 'Yerevan center delivery, gift ribbon included',
      createdAt: new Date(baseTime - 3_600_000).toISOString(),
      items: [
        { id: 'seed-ord-002-1', orderId: 'ORD-002', componentId: 'LF-01', category: 'Մեծ ռամկա', title: 'սև', qty: 1, unitCost: 0 },
        { id: 'seed-ord-002-2', orderId: 'ORD-002', componentId: 'FR-01', category: 'Ռամկա', title: 'ոսկեգույն', qty: 7, unitCost: 0 },
        { id: 'seed-ord-002-3', orderId: 'ORD-002', componentId: 'ST-02', category: 'Արձան', title: 'տղա', qty: 1, unitCost: 0 },
        { id: 'seed-ord-002-4', orderId: 'ORD-002', componentId: 'PL-01', category: 'Մարդ', title: 'կանգնած', qty: 4, unitCost: 250 },
        { id: 'seed-ord-002-5', orderId: 'ORD-002', componentId: 'LT-01', category: 'Լույս', title: 'դեղին', qty: 1, unitCost: 0 },
        { id: 'seed-ord-002-6', orderId: 'ORD-002', componentId: 'PP-02', category: 'Թղթեր', title: 'կապույտ', qty: 2, unitCost: 0 },
        { id: 'seed-ord-002-7', orderId: 'ORD-002', componentId: 'BG-01', category: 'Թղթե տոպրակ', title: 'լոգոյով տոպրակ', qty: 1, unitCost: 0 },
      ],
    },
    {
      id: 'ORD-001',
      date: fourDaysAgo,
      title: '7 Photos — Emerald Minimalist',
      customer: 'Մարիամ Պետրոսյան',
      phone: '091 334 890',
      salePrice: 13900,
      extraCost: 0,
      note: 'Pickup from studio',
      createdAt: new Date(baseTime - 4 * 86_400_000).toISOString(),
      items: [
        { id: 'seed-ord-001-1', orderId: 'ORD-001', componentId: 'LF-02', category: 'Մեծ ռամկա', title: 'սպիտակ', qty: 1, unitCost: 0 },
        { id: 'seed-ord-001-2', orderId: 'ORD-001', componentId: 'FR-03', category: 'Ռամկա', title: 'արծաթագույն', qty: 7, unitCost: 0 },
        { id: 'seed-ord-001-3', orderId: 'ORD-001', componentId: 'PP-03', category: 'Թղթեր', title: 'կանաչ', qty: 2, unitCost: 0 },
        { id: 'seed-ord-001-4', orderId: 'ORD-001', componentId: 'PL-01', category: 'Մարդ', title: 'կանգնած', qty: 4, unitCost: 250 },
        { id: 'seed-ord-001-5', orderId: 'ORD-001', componentId: 'LT-02', category: 'Լույս', title: 'սպիտակ', qty: 1, unitCost: 0 },
        { id: 'seed-ord-001-6', orderId: 'ORD-001', componentId: 'BG-01', category: 'Թղթե տոպրակ', title: 'լոգոյով տոպրակ', qty: 1, unitCost: 0 },
      ],
    },
  ];

  return { components, orders };
}
