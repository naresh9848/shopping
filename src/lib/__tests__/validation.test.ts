import { describe, expect, it } from 'vitest';
import {
  addressSchema,
  changePasswordSchema,
  loginSchema,
  registerSchema,
  reviewSchema,
} from '@/lib/validation';

describe('zod validation schemas', () => {
  it('validates login input', () => {
    expect(loginSchema.safeParse({ email: 'customer@vvboutique.local', password: 'x' }).success).toBe(true);
    const bad = loginSchema.safeParse({ email: 'not-an-email', password: '' });
    expect(bad.success).toBe(false);
  });

  it('enforces strong passwords and matching confirmation on registration', () => {
    const base = {
      fullName: 'Aarav Sharma',
      email: 'aarav@example.com',
      phone: '9876543210',
      password: 'Str0ng!Pass',
      confirmPassword: 'Str0ng!Pass',
    };
    expect(registerSchema.safeParse(base).success).toBe(true);

    const weak = registerSchema.safeParse({ ...base, password: 'password', confirmPassword: 'password' });
    expect(weak.success).toBe(false);

    const mismatch = registerSchema.safeParse({ ...base, confirmPassword: 'Different1!' });
    expect(mismatch.success).toBe(false);
    if (!mismatch.success) {
      expect(mismatch.error.issues.some((i) => i.path.includes('confirmPassword'))).toBe(true);
    }
  });

  it('rejects invalid Indian phone numbers and PIN codes in addresses', () => {
    const valid = {
      label: 'Home',
      fullName: 'Aarav Sharma',
      phone: '9876543210',
      line1: '14 MG Road',
      line2: '',
      city: 'Bengaluru',
      state: 'Karnataka',
      postalCode: '560001',
      country: 'India',
      defaultAddress: true,
    };
    expect(addressSchema.safeParse(valid).success).toBe(true);
    expect(addressSchema.safeParse({ ...valid, phone: '1234567890' }).success).toBe(false);
    expect(addressSchema.safeParse({ ...valid, phone: '98765' }).success).toBe(false);
    expect(addressSchema.safeParse({ ...valid, postalCode: '012345' }).success).toBe(false);
    expect(addressSchema.safeParse({ ...valid, city: '' }).success).toBe(false);
  });

  it('validates review ratings and comments', () => {
    expect(reviewSchema.safeParse({ rating: 5, title: 'Great', comment: 'Loved it' }).success).toBe(true);
    expect(reviewSchema.safeParse({ rating: 0, title: '', comment: 'Loved it' }).success).toBe(false);
    expect(reviewSchema.safeParse({ rating: 4, title: '', comment: 'ok' }).success).toBe(false);
  });

  it('requires matching new passwords when changing password', () => {
    expect(
      changePasswordSchema.safeParse({
        currentPassword: 'OldPass1!',
        newPassword: 'NewPass1!',
        confirmPassword: 'NewPass1!',
      }).success,
    ).toBe(true);
    expect(
      changePasswordSchema.safeParse({
        currentPassword: 'OldPass1!',
        newPassword: 'NewPass1!',
        confirmPassword: 'OtherPass1!',
      }).success,
    ).toBe(false);
  });
});
