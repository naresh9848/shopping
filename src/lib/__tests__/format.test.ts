import { describe, expect, it } from 'vitest';
import {
  discountPercent,
  formatAddressLines,
  formatCountdown,
  formatDate,
  formatMoney,
  formatPrice,
  humanize,
  initials,
  statusColor,
} from '@/lib/format';

describe('format helpers', () => {
  it('formats whole and fractional prices in INR', () => {
    expect(formatPrice(549)).toMatch(/₹\s?549/);
    expect(formatPrice('1299.5')).toMatch(/₹\s?1,299\.50/);
    expect(formatPrice(null)).toMatch(/₹\s?0/);
  });

  it('always shows two decimals for money totals', () => {
    expect(formatMoney(0)).toMatch(/₹\s?0\.00/);
    expect(formatMoney(1647.5)).toMatch(/₹\s?1,647\.50/);
    expect(formatMoney(undefined)).toMatch(/₹\s?0\.00/);
  });

  it('computes rounded discount percentages safely', () => {
    expect(discountPercent(799, 549)).toBe(31);
    expect(discountPercent(4999, 3499)).toBe(30);
    expect(discountPercent(1000, 1000)).toBe(0);
    expect(discountPercent(1000, 1200)).toBe(0);
    expect(discountPercent(0, 100)).toBe(0);
    expect(discountPercent('799', '549')).toBe(31);
  });

  it('formats dates and returns an em dash for empty or invalid values', () => {
    expect(formatDate('2026-12-24T10:00:00Z')).toMatch(/2026/);
    expect(formatDate(null)).toBe('—');
    expect(formatDate('not-a-date')).toBe('—');
  });

  it('formats payment countdowns as mm:ss', () => {
    expect(formatCountdown(0)).toBe('00:00');
    expect(formatCountdown(65_000)).toBe('01:05');
    expect(formatCountdown(205_999)).toBe('03:25');
    expect(formatCountdown(-500)).toBe('00:00');
  });

  it('humanizes enum-like values', () => {
    expect(humanize('OUT_FOR_DELIVERY')).toBe('Out For Delivery');
    expect(humanize('PENDING')).toBe('Pending');
    expect(humanize(null)).toBe('—');
  });

  it('maps statuses to chip colours with a default fallback', () => {
    expect(statusColor('DELIVERED')).toBe('success');
    expect(statusColor('CANCELLED')).toBe('error');
    expect(statusColor('PENDING')).toBe('warning');
    expect(statusColor('SOMETHING_UNKNOWN')).toBe('default');
    expect(statusColor(null)).toBe('default');
  });

  it('builds address lines without empty optional parts', () => {
    expect(
      formatAddressLines({
        line1: '14 MG Road',
        line2: null,
        city: 'Bengaluru',
        state: 'Karnataka',
        postalCode: '560001',
        country: 'India',
      }),
    ).toEqual(['14 MG Road', 'Bengaluru, Karnataka 560001', 'India']);
  });

  it('derives initials from names', () => {
    expect(initials('Aarav Sharma')).toBe('AS');
    expect(initials('priya')).toBe('P');
    expect(initials('  ')).toBe('?');
    expect(initials(null)).toBe('?');
  });
});
