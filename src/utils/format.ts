export function formatRupiah(amount: number): string {
  const num = Number(amount);
  return 'Rp' + num.toLocaleString('id-ID').replace(/,/g, '.');
}

/**
 * How many units (packs/servings) can still be ordered from a variant.
 * `stock` is counted in pieces while `stockPerSale` says how many pieces
 * one unit consumes, so an orderable unit is stock / per-sale.
 */
export function variantUnitsLeft(variant: { stock?: number; stockPerSale?: number }): number {
  return Math.floor((variant.stock ?? 0) / Math.max(1, variant.stockPerSale ?? 1));
}

export function generateOrderNumber(): string {
  const now = new Date();
  const dateStr =
    now.getFullYear().toString() +
    String(now.getMonth() + 1).padStart(2, '0') +
    String(now.getDate()).padStart(2, '0');
  const counterKey = `bak-order-counter-${dateStr}`;
  const stored = localStorage.getItem(counterKey);
  const counter = stored ? parseInt(stored) + 1 : 1;
  localStorage.setItem(counterKey, counter.toString());
  return `BAK-${dateStr}-${String(counter).padStart(4, '0')}`;
}

export function formatDateTime(date: Date): string {
  return date.toLocaleString('id-ID', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
