import type { Topic } from '../types.ts';

/** Solo se guardan los elementos completados. Claves: "12" (tema) o "23.4" (subtarea). */
export type ProgressMap = Record<string, 'done'>;

/**
 * Estado de un tema en el path secuencial:
 * - done: completado
 * - current: desbloqueado y pendiente (todos los temas no recomendados anteriores están hechos)
 * - locked: pendiente y por detrás de un tema no recomendado sin completar
 */
export type TopicState = 'done' | 'current' | 'locked';

export const STORAGE_KEY = 'loyalty-path:progress:v1';

/** Peso de cada parte en el porcentaje total: la principal llega al 100%, los extras suman hasta el 150%. */
export const CORE_WEIGHT = 100;
export const EXTRA_WEIGHT = 50;
export const MAX_PERCENT = CORE_WEIGHT + EXTRA_WEIGHT;

type ReadableStorage = Pick<Storage, 'getItem'>;
type WritableStorage = Pick<Storage, 'setItem' | 'removeItem'>;

/** Se queda solo con Ids existentes marcados como "done". Ids huérfanos y estados antiguos se ignoran. */
export function sanitizeProgress(raw: unknown, validIds: ReadonlySet<string>): ProgressMap {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const result: ProgressMap = {};
  for (const [id, status] of Object.entries(raw as Record<string, unknown>)) {
    if (validIds.has(id) && status === 'done') result[id] = 'done';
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

export const isDone = (progress: ProgressMap, id: string | number) => progress[String(id)] === 'done';

/** Marca el tema y todas sus subtareas como completados. */
export function completeTopic(progress: ProgressMap, topic: Topic): ProgressMap {
  const next: ProgressMap = { ...progress, [String(topic.id)]: 'done' };
  for (const s of topic.subtasks ?? []) next[s.id] = 'done';
  return next;
}

/** Vuelve a dejar el tema pendiente (las subtareas marcadas se conservan). */
export function uncompleteTopic(progress: ProgressMap, topic: Topic): ProgressMap {
  const next: ProgressMap = { ...progress };
  delete next[String(topic.id)];
  return next;
}

/** Completa todos los temas anteriores a `index`, de modo que ese tema pasa a ser el actual. */
export function advanceTo(progress: ProgressMap, ordered: Topic[], index: number): ProgressMap {
  let next = progress;
  for (const topic of ordered.slice(0, Math.max(0, index))) {
    if (!isDone(next, topic.id)) next = completeTopic(next, topic);
  }
  return next;
}

/**
 * Los pasos van en orden: solo se puede marcar el siguiente pendiente
 * (todos los anteriores hechos) y solo se puede desmarcar el último marcado.
 */
export function canToggleSubtask(progress: ProgressMap, topic: Topic, subtaskId: string): boolean {
  const subtasks = topic.subtasks ?? [];
  const i = subtasks.findIndex((s) => s.id === subtaskId);
  if (i === -1) return false;
  if (isDone(progress, subtaskId)) return subtasks.slice(i + 1).every((s) => !isDone(progress, s.id));
  return subtasks.slice(0, i).every((s) => isDone(progress, s.id));
}

/**
 * Marca o desmarca un paso (respetando el orden). Con todos hechos el tema se completa;
 * si falta alguno, queda pendiente.
 */
export function withSubtaskToggled(progress: ProgressMap, topic: Topic, subtaskId: string): ProgressMap {
  if (!canToggleSubtask(progress, topic, subtaskId)) return progress;
  const next: ProgressMap = { ...progress };
  if (next[subtaskId] === 'done') delete next[subtaskId];
  else next[subtaskId] = 'done';

  const subtasks = topic.subtasks ?? [];
  const allDone = subtasks.length > 0 && subtasks.every((s) => next[s.id] === 'done');
  if (allDone) next[String(topic.id)] = 'done';
  else delete next[String(topic.id)];
  return next;
}

/**
 * Los temas "Recomendado" no bloquean: se desbloquean al completar el anterior, pero no hace falta
 * completarlos para desbloquear los siguientes. El camino de puntos tampoco pasa por ellos.
 */
export const isBlocking = (topic: Topic) => topic.priority !== 'recommended';

/**
 * Estado de cada tema, en el mismo orden que `ordered`. Un tema está desbloqueado si todos los
 * temas que bloquean por delante de él están completados; así, al completar el tema anterior a un
 * recomendado se desbloquean dos: el recomendado y el siguiente.
 */
/**
 * Un hito (Loyalty Pro, Loyalty Master) se alcanza al completar todos los temas que bloquean hasta él,
 * aunque queden Recomendados pendientes: el porcentaje puede no llegar al 100% o al 150%.
 */
export const milestoneReached = (topics: Topic[], progress: ProgressMap) =>
  topics.filter(isBlocking).every((t) => isDone(progress, t.id));

export function topicStates(ordered: Topic[], progress: ProgressMap): TopicState[] {
  let blocked = false;
  return ordered.map((topic) => {
    const done = isDone(progress, topic.id);
    const state: TopicState = done ? 'done' : blocked ? 'locked' : 'current';
    if (!done && isBlocking(topic)) blocked = true;
    return state;
  });
}

export function countDone(topics: Topic[], progress: ProgressMap): { done: number; total: number } {
  return { done: topics.filter((t) => isDone(progress, t.id)).length, total: topics.length };
}

/** Porcentaje total de 0 a 150: la parte principal pesa 100 y los extras 50. Se redondea hacia abajo. */
export function overallPercent(core: Topic[], extra: Topic[], progress: ProgressMap): number {
  const c = countDone(core, progress);
  const e = countDone(extra, progress);
  const value =
    (c.total ? (c.done / c.total) * CORE_WEIGHT : CORE_WEIGHT) + (e.total ? (e.done / e.total) * EXTRA_WEIGHT : 0);
  return Math.floor(value + 1e-9);
}
