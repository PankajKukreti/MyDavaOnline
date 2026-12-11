import type { MedicineItem } from '../types/pharmacy';

/** Downloads the medicine list as a CSV file that opens in Excel. */
export function downloadStockCsv(items: MedicineItem[], storeName: string, hospital: boolean) {
  const cols = hospital
    ? ['brandName', 'genericName', 'manufacturer', 'packSize', 'quantity', 'status', 'ptrPrice', 'ptcPrice']
    : ['brandName', 'manufacturer', 'packSize', 'quantity', 'status'];
  const head = hospital
    ? ['Medicine', 'Salt', 'Company', 'Pack', 'Qty', 'Status', 'PTR', 'PTC']
    : ['Medicine', 'Company', 'Pack', 'Qty', 'Status'];
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = [head, ...items.map((m) => cols.map((c) => (m as any)[c]))].map((r) => r.map(esc).join(','));
  const blob = new Blob(['﻿' + rows.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${(storeName || 'stock').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-stock.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
