import axios from 'axios';
import type { ApiErrorBody, FieldError } from '@/types/api';

export interface NormalizedApiError {
  status: number;
  code: string;
  message: string;
  fieldErrors: Record<string, string>;
}

function normalizeFieldErrors(raw: ApiErrorBody['fieldErrors']): Record<string, string> {
  if (!raw) return {};
  if (Array.isArray(raw)) {
    const out: Record<string, string> = {};
    for (const entry of raw as FieldError[]) {
      if (entry?.field) out[entry.field] = entry.message;
    }
    return out;
  }
  return raw;
}

export function normalizeApiError(error: unknown): NormalizedApiError {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as ApiErrorBody | undefined;
    const status = error.response?.status ?? 0;
    let message = data?.message;
    if (!message) {
      if (error.code === 'ECONNABORTED') message = 'The request timed out. Please try again.';
      else if (status === 0) message = 'Unable to reach the server. Check your connection and try again.';
      else message = error.message || 'Something went wrong. Please try again.';
    }
    return {
      status,
      code: data?.code ?? 'NETWORK_ERROR',
      message,
      fieldErrors: normalizeFieldErrors(data?.fieldErrors),
    };
  }
  if (error instanceof Error) {
    return { status: 0, code: 'UNKNOWN', message: error.message, fieldErrors: {} };
  }
  return { status: 0, code: 'UNKNOWN', message: 'Something went wrong. Please try again.', fieldErrors: {} };
}

export function getErrorMessage(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  const normalized = normalizeApiError(error);
  return normalized.message || fallback;
}

export function getErrorCode(error: unknown): string {
  return normalizeApiError(error).code;
}
