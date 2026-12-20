import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// Node >= 22 exposes its own global `localStorage`/`sessionStorage` accessors that
// return undefined unless --localstorage-file is passed, and vitest's jsdom
// environment does not re-expose the jsdom window storage on the test global.
// Prefer the jsdom storage when reachable; otherwise fall back to memory so
// tests behave like a browser.
function createMemoryStorage() {
  const store = new Map();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key) {
      const k = String(key);
      return store.has(k) ? store.get(k) : null;
    },
    key(index) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key) {
      store.delete(String(key));
    },
    setItem(key, value) {
      store.set(String(key), String(value));
    },
  };
}

function ensureWebStorage(name) {
  let existing;
  try {
    existing = globalThis[name];
  } catch {
    existing = undefined;
  }
  if (existing) return;

  let storage = null;
  try {
    storage = globalThis.window && globalThis.window[name];
  } catch {
    storage = null;
  }
  if (!storage) storage = createMemoryStorage();

  Object.defineProperty(globalThis, name, {
    configurable: true,
    writable: true,
    value: storage,
  });
}

ensureWebStorage('localStorage');
ensureWebStorage('sessionStorage');

afterEach(() => {
  cleanup();
});
