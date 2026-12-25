import { beforeEach, describe, expect, it } from 'vitest';
import { getSessionId, getVisitorId } from '@/lib/visitor';

describe('visitor identity', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it('creates and reuses a persistent visitor id in localStorage', () => {
    const first = getVisitorId();
    expect(first).toMatch(/^[A-Za-z0-9_-]{8,64}$/);
    expect(getVisitorId()).toBe(first);
    expect(window.localStorage.getItem('vvboutique-visitor-id')).toBe(first);
  });

  it('creates a session id in sessionStorage independent of the visitor id', () => {
    const visitor = getVisitorId();
    const session = getSessionId();
    expect(session).toMatch(/^[A-Za-z0-9_-]{8,64}$/);
    expect(session).not.toBe(visitor);
    expect(getSessionId()).toBe(session);
    expect(window.sessionStorage.getItem('vvboutique-session-id')).toBe(session);
  });

  it('replaces a corrupted stored visitor id', () => {
    window.localStorage.setItem('vvboutique-visitor-id', 'bad id!');
    const generated = getVisitorId();
    expect(generated).toMatch(/^[A-Za-z0-9_-]{8,64}$/);
    expect(generated).not.toBe('bad id!');
    expect(window.localStorage.getItem('vvboutique-visitor-id')).toBe(generated);
  });
});
