import { describe, expect, it } from 'vitest';
import { calculateChange, calculateTotals, formatRupiah } from './pricing.js';

describe('formatRupiah', () => {
  it('formats positive and zero amounts in Indonesian Rupiah', () => {
    expect(formatRupiah(0)).toBe('Rp 0');
    expect(formatRupiah(25000)).toBe('Rp 25.000');
    expect(formatRupiah(1250000)).toBe('Rp 1.250.000');
  });

  it('handles negative or invalid values safely', () => {
    expect(formatRupiah(-5000)).toBe('-Rp 5.000');
    expect(formatRupiah(Number.NaN)).toBe('Rp 0');
  });
});

describe('calculateTotals', () => {
  const sampleItems = [
    { id: 'a', name: 'Caffe Latte', price: 28000, qty: 2 },
    { id: 'b', name: 'Croissant', price: 24000, qty: 1 },
  ];

  it('calculates subtotal, percent discount, and tax accurately', () => {
    const result = calculateTotals({
      items: sampleItems,
      discountType: 'percent',
      discountValue: 10,
      taxPercent: 10,
      applyTax: true,
    });

    // subtotal = 80000, 10% disc = 8000, after = 72000, tax 10% = 7200, total = 79200
    expect(result.subtotal).toBe(80000);
    expect(result.discountAmount).toBe(8000);
    expect(result.afterDiscount).toBe(72000);
    expect(result.taxAmount).toBe(7200);
    expect(result.grandTotal).toBe(79200);
  });

  it('caps fixed nominal discount so total never goes negative', () => {
    const result = calculateTotals({
      items: [{ id: 'a', name: 'Espresso', price: 18000, qty: 1 }],
      discountType: 'nominal',
      discountValue: 50000,
      taxPercent: 10,
      applyTax: true,
    });

    expect(result.discountAmount).toBe(18000);
    expect(result.afterDiscount).toBe(0);
    expect(result.taxAmount).toBe(0);
    expect(result.grandTotal).toBe(0);
  });

  it('skips tax when applyTax is false', () => {
    const result = calculateTotals({
      items: [{ id: 'a', name: 'Espresso', price: 20000, qty: 1 }],
      discountType: 'percent',
      discountValue: 0,
      taxPercent: 10,
      applyTax: false,
    });

    expect(result.taxAmount).toBe(0);
    expect(result.grandTotal).toBe(20000);
  });
});

describe('calculateChange', () => {
  it('computes change when paid amount is sufficient', () => {
    expect(calculateChange(45000, 50000)).toEqual({
      paid: 50000,
      isSufficient: true,
      change: 5000,
      shortfall: 0,
    });
  });

  it('reports shortfall when paid amount is less than total', () => {
    expect(calculateChange(45000, 30000)).toEqual({
      paid: 30000,
      isSufficient: false,
      change: 0,
      shortfall: 15000,
    });
  });
});
