import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BUILD } from '../../buildInfo';
import { clearSave, exportSave, importSave, readSave, writeSave } from './save';

const SAVE_KEY = 'lsg_v6_save';
const BACKUP_KEY = `${SAVE_KEY}.bak`;

class QuotaExceededError extends Error {
  constructor() {
    super('QuotaExceededError');
    this.name = 'QuotaExceededError';
  }
}

function createMemoryStorage() {
  const store = new Map<string, string>();
  let throwOnSet = false;

  const storage: Storage = {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      if (throwOnSet) throw new QuotaExceededError();
      store.set(key, String(value));
    },
  };

  return {
    storage,
    setQuotaExceeded(enabled: boolean) {
      throwOnSet = enabled;
    },
    reset() {
      throwOnSet = false;
      store.clear();
    },
  };
}

const sampleState = (overrides: Record<string, unknown> = {}) => ({
  v: 3,
  cityId: 'tokyo',
  day: 4,
  seed: 12345,
  phase: 'actions',
  money: 750,
  ...overrides,
});

const newerEnvelopeJson = () =>
  JSON.stringify({
    schemaVersion: 99,
    build: '9.9.9+future',
    savedAt: '2030-01-01T00:00:00.000Z',
    state: sampleState({ v: 99 }),
  });

const mem = createMemoryStorage();

beforeEach(() => {
  mem.reset();
  vi.stubGlobal('localStorage', mem.storage);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('writeSave and readSave', () => {
  it('round-trips state and stores a v3 envelope with build and ISO savedAt', () => {
    const state = sampleState();
    expect(writeSave(state)).toBe(true);

    const raw = localStorage.getItem(SAVE_KEY);
    expect(raw).not.toBeNull();
    const envelope = JSON.parse(raw!);
    expect(envelope.schemaVersion).toBe(3);
    expect(typeof envelope.build).toBe('string');
    expect(envelope.build).toBe(BUILD);
    expect(envelope.build.length).toBeGreaterThan(0);
    expect(typeof envelope.savedAt).toBe('string');
    expect(Number.isNaN(Date.parse(envelope.savedAt))).toBe(false);
    expect(new Date(envelope.savedAt).toISOString()).toBe(envelope.savedAt);
    expect(envelope.state).toEqual(state);

    const onCorrupt = vi.fn();
    expect(readSave(onCorrupt)).toEqual(state);
    expect(onCorrupt).not.toHaveBeenCalled();
  });

  it('returns null without triggering onCorrupt when no save exists', () => {
    const onCorrupt = vi.fn();
    expect(readSave(onCorrupt)).toBeNull();
    expect(onCorrupt).not.toHaveBeenCalled();
    expect(localStorage.getItem(BACKUP_KEY)).toBeNull();
  });

  it('loads a legacy raw v:3 save without an envelope', () => {
    const legacy = sampleState({ day: 9, money: 420 });
    localStorage.setItem(SAVE_KEY, JSON.stringify(legacy));

    const onCorrupt = vi.fn();
    expect(readSave(onCorrupt)).toEqual(legacy);
    expect(onCorrupt).not.toHaveBeenCalled();
    expect(localStorage.getItem(BACKUP_KEY)).toBeNull();
  });

  it.each([
    ['corrupt JSON', '{not-valid-json'],
    ['wrong-shape object', JSON.stringify({ hello: 'world' })],
    [
      'envelope with invalid state',
      JSON.stringify({
        schemaVersion: 3,
        build: BUILD,
        savedAt: '2026-01-01T00:00:00.000Z',
        state: { v: 3, day: 'bad' },
      }),
    ],
    [
      'unsupported older schemaVersion',
      JSON.stringify({
        schemaVersion: 2,
        build: BUILD,
        savedAt: '2026-01-01T00:00:00.000Z',
        state: sampleState({ v: 2 }),
      }),
    ],
  ])('backs up to .bak and calls onCorrupt once on %s', (_label, raw) => {
    localStorage.setItem(SAVE_KEY, raw);
    const onCorrupt = vi.fn();

    expect(readSave(onCorrupt)).toBeNull();
    expect(localStorage.getItem(BACKUP_KEY)).toBe(raw);
    expect(onCorrupt).toHaveBeenCalledTimes(1);
  });

  it('returns null on newer schemaVersion and refuses to overwrite it', () => {
    const newer = newerEnvelopeJson();
    localStorage.setItem(SAVE_KEY, newer);
    const onCorrupt = vi.fn();

    expect(readSave(onCorrupt)).toBeNull();
    expect(onCorrupt).not.toHaveBeenCalled();
    expect(localStorage.getItem(BACKUP_KEY)).toBeNull();

    expect(writeSave(sampleState())).toBe(false);
    expect(localStorage.getItem(SAVE_KEY)).toBe(newer);
  });

  it('rejects invalid states (missing cityId, v != 3, non-finite numbers)', () => {
    const missingCity = { v: 3, day: 1, seed: 1, phase: 'actions' } as unknown as Parameters<typeof writeSave>[0];
    const wrongVersion = sampleState({ v: 2 });
    const futureVersion = sampleState({ v: 4 });
    const badDay = sampleState({ day: Number.NaN });
    const badSeed = sampleState({ seed: Number.POSITIVE_INFINITY });

    expect(writeSave(missingCity)).toBe(false);
    expect(writeSave(wrongVersion)).toBe(false);
    expect(writeSave(futureVersion)).toBe(false);
    expect(writeSave(badDay)).toBe(false);
    expect(writeSave(badSeed)).toBe(false);
    expect(localStorage.getItem(SAVE_KEY)).toBeNull();
  });

  it('returns false when localStorage.setItem throws QuotaExceededError', () => {
    mem.setQuotaExceeded(true);
    expect(writeSave(sampleState())).toBe(false);
    expect(localStorage.getItem(SAVE_KEY)).toBeNull();
  });
});

describe('clearSave', () => {
  it('removes a valid save and returns true', () => {
    expect(writeSave(sampleState())).toBe(true);
    expect(clearSave()).toBe(true);
    expect(localStorage.getItem(SAVE_KEY)).toBeNull();
  });

  it('refuses to remove a newer-version save and keeps it intact', () => {
    const newer = newerEnvelopeJson();
    localStorage.setItem(SAVE_KEY, newer);

    expect(clearSave()).toBe(false);
    expect(localStorage.getItem(SAVE_KEY)).toBe(newer);
  });

  it('backs up and removes a corrupt save', () => {
    localStorage.setItem(SAVE_KEY, '{not json');

    expect(clearSave()).toBe(true);
    expect(localStorage.getItem(SAVE_KEY)).toBeNull();
    expect(localStorage.getItem(`${SAVE_KEY}.bak`)).toBe('{not json');
  });
});

describe('importSave', () => {
  it('imports a valid envelope File, stores it, and returns the state', async () => {
    const state = sampleState({ cityId: 'berlin', day: 7 });
    const envelope = {
      schemaVersion: 3,
      build: BUILD,
      savedAt: '2026-05-01T12:00:00.000Z',
      state,
    };
    const file = new File([JSON.stringify(envelope)], 's.json', { type: 'application/json' });

    const imported = await importSave(file);
    expect(imported).toEqual(state);
    expect(readSave()).toEqual(state);
  });

  it('throws "newer version" for a newer schemaVersion file and leaves storage untouched', async () => {
    const existing = sampleState({ cityId: 'tokyo' });
    expect(writeSave(existing)).toBe(true);

    const file = new File([newerEnvelopeJson()], 's.json', { type: 'application/json' });
    await expect(importSave(file)).rejects.toThrow(/newer version/i);
    expect(readSave()).toEqual(existing);
  });

  it('throws on invalid JSON or invalid save shape', async () => {
    const badJson = new File(['{broken'], 's.json', { type: 'application/json' });
    const badShape = new File([JSON.stringify({ schemaVersion: 3, build: BUILD, savedAt: '2026-01-01T00:00:00.000Z', state: { v: 3 } })], 's.json', {
      type: 'application/json',
    });

    await expect(importSave(badJson)).rejects.toThrow();
    await expect(importSave(badShape)).rejects.toThrow();
    expect(localStorage.getItem(SAVE_KEY)).toBeNull();
  });

  it('throws when storage rejects writes due to quota', async () => {
    const envelope = {
      schemaVersion: 3,
      build: BUILD,
      savedAt: '2026-05-01T12:00:00.000Z',
      state: sampleState(),
    };
    const file = new File([JSON.stringify(envelope)], 's.json', { type: 'application/json' });
    mem.setQuotaExceeded(true);

    await expect(importSave(file)).rejects.toThrow(/could not store/i);
  });
});

describe('exportSave', () => {
  it('returns false when no save exists', () => {
    expect(exportSave()).toBe(false);
  });
});
