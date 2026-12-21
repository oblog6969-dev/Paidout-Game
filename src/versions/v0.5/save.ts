import { BUILD } from '../../buildInfo';

const KEY = 'lsg_v5_save';
const BACKUP_KEY = `${KEY}.bak`;
const SCHEMA_VERSION = 3;

type SaveState = { v: number; cityId: string; day: number; seed: number; phase: string; [key: string]: any };
type SaveEnvelope = { schemaVersion: number; build: string; savedAt: string; state: SaveState };

const isObject = (value: any) => value !== null && typeof value === 'object' && !Array.isArray(value);
const validState = (state: any): state is SaveState => isObject(state) &&
  typeof state.cityId === 'string' && typeof state.day === 'number' && Number.isFinite(state.day) &&
  typeof state.seed === 'number' && Number.isFinite(state.seed) && typeof state.phase === 'string';

// Add numeric vN -> vN+1 migrations here when the state schema changes.
export const MIGRATIONS = new Map<string | number, (value: any) => any>([
  ['legacy', (state) => ({ schemaVersion: state.v, build: BUILD, savedAt: new Date().toISOString(), state })],
]);

function parseSave(raw: string): SaveEnvelope | null {
  let value = JSON.parse(raw);
  if (isObject(value) && !('schemaVersion' in value) && 'v' in value) value = MIGRATIONS.get('legacy')!(value);
  if (!isObject(value) || !Number.isInteger(value.schemaVersion) || value.schemaVersion < 1) throw new Error('Invalid save version');
  if (value.schemaVersion > SCHEMA_VERSION) return null;
  while (value.schemaVersion < SCHEMA_VERSION) {
    const migrate = MIGRATIONS.get(value.schemaVersion);
    if (!migrate) throw new Error('Unsupported save version');
    value = migrate(value);
  }
  if (typeof value.build !== 'string' || typeof value.savedAt !== 'string' || !validState(value.state) || value.state.v !== SCHEMA_VERSION) throw new Error('Invalid save data');
  return value as SaveEnvelope;
}

function backup(raw: string) {
  try { localStorage.setItem(BACKUP_KEY, raw); return true; } catch { return false; }
}

export function readSave(onCorrupt: () => void = () => {}): SaveState | null {
  let raw: string | null;
  try { raw = localStorage.getItem(KEY); } catch { return null; }
  if (raw === null) return null;
  try { return parseSave(raw)?.state ?? null; }
  catch { backup(raw); onCorrupt(); return null; }
}

export function writeSave(state: SaveState): boolean {
  if (!validState(state) || state.v !== SCHEMA_VERSION) return false;
  try {
    const previous = localStorage.getItem(KEY);
    if (previous !== null) {
      try { if (parseSave(previous) === null) return false; }
      catch { if (!backup(previous)) return false; }
    }
    const envelope: SaveEnvelope = { schemaVersion: SCHEMA_VERSION, build: BUILD, savedAt: new Date().toISOString(), state };
    localStorage.setItem(KEY, JSON.stringify(envelope));
    return true;
  } catch { return false; }
}

export function clearSave(): boolean {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw !== null) {
      let parsed: SaveEnvelope | null | undefined;
      try { parsed = parseSave(raw); } catch { if (!backup(raw)) return false; }
      if (parsed === null) return false; // newer-version save: keep it
    }
    localStorage.removeItem(KEY);
    return true;
  } catch { return false; }
}

export function exportSave(): boolean {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw === null) return false;
    const url = URL.createObjectURL(new Blob([raw], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `paidout-save-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 0);
    return true;
  } catch { return false; }
}

export async function importSave(file: File): Promise<SaveState> {
  const envelope = parseSave(await file.text());
  if (!envelope) throw new Error('This save is from a newer version.');
  if (!writeSave(envelope.state)) throw new Error('Could not store the save. Storage may be full or blocked.');
  return envelope.state;
}
