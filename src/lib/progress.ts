import type { Topic } from '../types.ts';

export type Status = 'pending' | 'in-progress' | 'done' | 'skipped';
/** Solo se guardan los estados distintos de "pending". Claves: "12" (tema) o "23.4" (subtarea). */
export type ProgressMap = Record<string, Exclude<Status, 'pending'>>;

export const STORAGE_KEY = 'loyalty-path:progress:v1';
export const EXPORT_VERSION = 1;

const STORED_STATUSES = new Set<string>(['in-progress', 'done', 'skipped']);

type ReadableStorage = Pick<Storage, 'getItem'>;
type WritableStorage = Pick<Storage, 'setItem' | 'removeItem'>;

/** Se queda solo con entradas válidas: Ids existentes y estados conocidos. Los Ids huérfanos se ignoran. */
export function sanitizeProgress(raw: unknown, validIds: ReadonlySet<string>): ProgressMap {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const result: ProgressMap = {};
  for (const [id, status] of Object.entries(raw as Record<string, unknown>)) {
    if (validIds.has(id) && typeof status === 'string' && STORED_STATUSES.has(status)) {
      result[id] = status as ProgressMap[string];
    }
  }
  return result;
}

export function loadProgress(storage: ReadableStorage | undefined, validIds: ReadonlySet<string>): ProgressMap {
  if (!storage) return {};
  try {
    const text = storage.getItem(STORAGE_KEY);
    return text ? sanitizeProgress(JSON.parse(text), validIds) : {};
  } catch {
    return {};
  }
}

export function saveProgress(storage: WritableStorage | undefined, progress: ProgressMap): void {
  if (!storage) return;
  try {
    if (Object.keys(progress).length === 0) storage.removeItem(STORAGE_KEY);
    else storage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Almacenamiento lleno o bloqueado: el progreso sigue en memoria durante la sesión.
  }
}

export function buildExport(progress: ProgressMap, now = new Date()): string {
  return JSON.stringify({ version: EXPORT_VERSION, exportedAt: now.toISOString(), progress }, null, 2);
}

/** Acepta el formato exportado ({ version, progress }) o un mapa plano. Lanza un error si el JSON no es válido. */
export function parseImport(text: string, validIds: ReadonlySet<string>): ProgressMap {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('El archivo no es un JSON válido.');
  }
  const raw =
    data && typeof data === 'object' && 'progress' in data ? (data as { progress: unknown }).progress : data;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('El archivo no tiene el formato de progreso esperado.');
  }
  return sanitizeProgress(raw, validIds);
}

export function statusOf(progress: ProgressMap, id: string): Status {
  return progress[id] ?? 'pending';
}

/**
 * Al marcar o desmarcar una subtarea, ajusta el estado del tema padre:
 * todas hechas => completado; alguna hecha => en curso; ninguna => pendiente (salvo omitido).
 */
export function withSubtaskToggled(progress: ProgressMap, topic: Topic, subtaskId: string): ProgressMap {
  const next: ProgressMap = { ...progress };
  if (next[subtaskId] === 'done') delete next[subtaskId];
  else next[subtaskId] = 'done';

  const subtasks = topic.subtasks ?? [];
  const done = subtasks.filter((s) => next[s.id] === 'done').length;
  const topicId = String(topic.id);

  if (subtasks.length > 0 && done === subtasks.length) next[topicId] = 'done';
  else if (done > 0) next[topicId] = 'in-progress';
  else if (next[topicId] !== 'skipped') delete next[topicId];

  return next;
}

export interface Stats {
  done: number;
  /** Temas que cuentan para el porcentaje (los omitidos no cuentan). */
  total: number;
  percent: number;
}

export function computeStats(topics: Topic[], progress: ProgressMap): Stats {
  let done = 0;
  let total = 0;
  for (const t of topics) {
    const s = statusOf(progress, String(t.id));
    if (s === 'skipped') continue;
    total++;
    if (s === 'done') done++;
  }
  return { done, total, percent: total === 0 ? 0 : Math.round((done / total) * 100) };
}
