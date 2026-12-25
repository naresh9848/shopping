import { describe, expect, it } from 'vitest';
import axios from 'axios';
import { getErrorCode, getErrorMessage, normalizeApiError } from '@/lib/errors';
import { makeApiError } from '@/test/utils';

describe('error helpers', () => {
  it('normalizes backend ApiError payloads', () => {
    const err = makeApiError(409, 'Only 2 units available', 'INSUFFICIENT_STOCK', [
      { field: 'quantity', message: 'Too many' },
    ]);
    const normalized = normalizeApiError(err);
    expect(normalized.status).toBe(409);
    expect(normalized.code).toBe('INSUFFICIENT_STOCK');
    expect(normalized.message).toBe('Only 2 units available');
    expect(normalized.fieldErrors).toEqual({ quantity: 'Too many' });
    expect(getErrorMessage(err)).toBe('Only 2 units available');
  });

  it('handles axios network errors without a response', () => {
    const err = new axios.AxiosError('Network Error', 'ERR_NETWORK');
    const normalized = normalizeApiError(err);
    expect(normalized.status).toBe(0);
    expect(normalized.code).toBe('NETWORK_ERROR');
    expect(normalized.message).toMatch(/Unable to reach the server/i);
  });

  it('reads the code and falls back for unknown errors', () => {
    expect(getErrorCode(makeApiError(400, 'Bad request', 'VALIDATION_ERROR'))).toBe('VALIDATION_ERROR');
    const normalized = normalizeApiError('unexpected');
    expect(normalized.code).toBe('UNKNOWN');
    expect(normalized.message).toMatch(/Something went wrong/);
  });
});
