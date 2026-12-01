/**
 * Memformat angka menjadi string mata uang Rupiah (contoh: Rp 25.000).
 * @param {number} amount
 * @returns {string}
 */
export function formatRupiah(amount) {
  const safeValue = Number.isFinite(Number(amount)) ? Math.round(Number(amount)) : 0;
  const prefix = safeValue < 0 ? '-Rp ' : 'Rp ';
  return prefix + Math.abs(safeValue).toLocaleString('id-ID');
}

/**
 * Menghitung ringkasan subtotal, diskon, pajak, dan grand total pesanan.
 */
export function calculateTotals({
  items = [],
  discountType = 'percent',
  discountValue = 0,
  taxPercent = 0,
  applyTax = true,
}) {
  const subtotal = items.reduce((sum, item) => {
    const qty = Math.max(0, Number(item.qty) || 0);
    const price = Math.max(0, Number(item.price) || 0);
    return sum + qty * price;
  }, 0);

  const rawDiscount = Math.max(0, Number(discountValue) || 0);
  const computedDiscount =
    discountType === 'percent'
      ? Math.round((subtotal * Math.min(rawDiscount, 100)) / 100)
      : Math.round(rawDiscount);

  const discountAmount = Math.min(subtotal, computedDiscount);
  const afterDiscount = Math.max(0, subtotal - discountAmount);

  const safeTaxPercent = applyTax ? Math.max(0, Number(taxPercent) || 0) : 0;
  const taxAmount = Math.round((afterDiscount * safeTaxPercent) / 100);
  const grandTotal = afterDiscount + taxAmount;

  return {
    subtotal,
    discountAmount,
    afterDiscount,
    taxPercent: safeTaxPercent,
    taxAmount,
    grandTotal,
  };
}

/**
 * Menghitung kembalian dan validitas pembayaran.
 */
export function calculateChange(grandTotal, paidAmount) {
  const total = Math.max(0, Math.round(Number(grandTotal) || 0));
  const paid = Math.max(0, Math.round(Number(paidAmount) || 0));
  const change = paid - total;

  return {
    paid,
    isSufficient: paid >= total,
    change: change >= 0 ? change : 0,
    shortfall: change < 0 ? Math.abs(change) : 0,
  };
}

/**
 * Menghasilkan nomor order harian berformat #KS-HHMMSS.
 */
export function generateOrderNumber(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  const hh = pad(date.getHours());
  const mm = pad(date.getMinutes());
  const ss = pad(date.getSeconds());
  return `KS-${hh}${mm}${ss}`;
}
