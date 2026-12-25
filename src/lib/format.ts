const inr = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const inrDecimal = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function toNumber(value: number | string | null | undefined): number {
  if (value == null) return 0;
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : 0;
}

/** Compact price for cards and labels: ₹549 (no decimals for whole amounts). */
export function formatPrice(value: number | string | null | undefined): string {
  const n = toNumber(value);
  return Number.isInteger(n) ? inr.format(n) : inrDecimal.format(n);
}

/** Exact money amount for totals: ₹1,647.00 */
export function formatMoney(value: number | string | null | undefined): string {
  return inrDecimal.format(toNumber(value));
}

export function discountPercent(mrp: number | string, selling: number | string): number {
  const m = toNumber(mrp);
  const s = toNumber(selling);
  if (m <= 0 || s >= m) return 0;
  return Math.round(((m - s) / m) * 100);
}

export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return '—';
  const d = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatDateTime(value: string | Date | null | undefined): string {
  if (!value) return '—';
  const d = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return '—';
  return `${d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}, ${d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}`;
}

export function formatShortDate(value: string | Date | null | undefined): string {
  if (!value) return '—';
  const d = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

/** "03:25" countdown text for payment expiry. */
export function formatCountdown(msRemaining: number): string {
  const totalSeconds = Math.max(0, Math.floor(msRemaining / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function humanize(value: string | null | undefined): string {
  if (!value) return '—';
  return value
    .toLowerCase()
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

type ChipColor = 'default' | 'primary' | 'secondary' | 'success' | 'error' | 'info' | 'warning';

const STATUS_COLORS: Record<string, ChipColor> = {
  // orders
  PENDING: 'warning',
  CONFIRMED: 'info',
  PROCESSING: 'info',
  PACKED: 'primary',
  SHIPPED: 'primary',
  OUT_FOR_DELIVERY: 'secondary',
  DELIVERED: 'success',
  CANCELLED: 'error',
  RETURN_REQUESTED: 'warning',
  RETURNED: 'warning',
  REFUNDED: 'success',
  // payments / transactions
  CREATED: 'default',
  PAID: 'success',
  FAILED: 'error',
  PARTIALLY_REFUNDED: 'warning',
  SUCCESS: 'success',
  // shipments
  ASSIGNED: 'info',
  READY_FOR_PICKUP: 'info',
  PICKED_UP: 'info',
  IN_TRANSIT: 'primary',
  // returns / refunds
  REQUESTED: 'warning',
  APPROVED: 'info',
  REJECTED: 'error',
  RECEIVED: 'primary',
  REFUND_INITIATED: 'warning',
  COMPLETED: 'success',
  // reviews / products / users
  ACTIVE: 'success',
  DRAFT: 'default',
  ARCHIVED: 'default',
  INACTIVE: 'default',
  BLOCKED: 'error',
  // inventory transaction types
  ADJUSTMENT: 'info',
  SALE: 'primary',
  RETURN: 'warning',
  RESERVATION: 'default',
  RELEASE: 'default',
};

export function statusColor(status: string | null | undefined): ChipColor {
  if (!status) return 'default';
  return STATUS_COLORS[status] ?? 'default';
}

export function formatAddressLines(address: {
  line1: string;
  line2?: string | null;
  city: string;
  state: string;
  postalCode: string;
  country?: string | null;
}): string[] {
  return [
    address.line1,
    address.line2 || '',
    `${address.city}, ${address.state} ${address.postalCode}`,
    address.country || 'India',
  ].filter((line) => line.trim().length > 0);
}

export function initials(name: string | null | undefined): string {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}
