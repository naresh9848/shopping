const VISITOR_STORAGE_KEY = 'vvboutique-visitor-id';
const SESSION_STORAGE_KEY = 'vvboutique-session-id';
const ID_PATTERN = /^[A-Za-z0-9_-]{8,64}$/;

let memoryVisitorId: string | null = null;
let memorySessionId: string | null = null;

function createId(): string {
  if (typeof globalThis !== 'undefined' && typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  return `v-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

function getOrCreateId(
  read: () => string | null,
  write: (id: string) => void,
  memoryValue: () => string | null,
  setMemory: (id: string) => void,
): string {
  try {
    const existing = read();
    if (existing && ID_PATTERN.test(existing)) {
      return existing;
    }
    const created = createId();
    write(created);
    return created;
  } catch {
    const existing = memoryValue();
    if (existing) {
      return existing;
    }
    const created = createId();
    setMemory(created);
    return created;
  }
}

/** Long-lived anonymous browser id used for unique-visitor and guest cart analytics. */
export function getVisitorId(): string {
  return getOrCreateId(
    () => window.localStorage.getItem(VISITOR_STORAGE_KEY),
    (id) => window.localStorage.setItem(VISITOR_STORAGE_KEY, id),
    () => memoryVisitorId,
    (id) => {
      memoryVisitorId = id;
    },
  );
}

/** Per-tab session id (cleared when the browser tab/session ends). */
export function getSessionId(): string {
  return getOrCreateId(
    () => window.sessionStorage.getItem(SESSION_STORAGE_KEY),
    (id) => window.sessionStorage.setItem(SESSION_STORAGE_KEY, id),
    () => memorySessionId,
    (id) => {
      memorySessionId = id;
    },
  );
}
