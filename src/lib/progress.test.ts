import { describe, expect, it } from 'vitest';
import type { Topic } from '../types.ts';
import {
  buildExport,
  computeStats,
  loadProgress,
  parseImport,
  sanitizeProgress,
  saveProgress,
  STORAGE_KEY,
  withSubtaskToggled,
} from './progress.ts';

const ids = new Set(['1', '2', '23', '23.1', '23.2']);

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  };
}

const topic = (id: number, extra: Partial<Topic> = {}): Topic => ({
  id,
  title: `T${id}`,
  description: '',
  priority: 'required',
  type: 'module',
  links: [],
  ...extra,
});

const lab = topic(23, {
  type: 'project',
  subtasks: [
    { id: '23.1', step: 1, block: 'A', title: 'a', links: [] },
    { id: '23.2', step: 2, block: 'A', title: 'b', links: [] },
  ],
});

describe('sanitizeProgress', () => {
  it('descarta Ids huérfanos y estados desconocidos', () => {
    expect(sanitizeProgress({ '1': 'done', '99': 'done', '2': 'finished', '23': 'skipped' }, ids)).toEqual({
      '1': 'done',
      '23': 'skipped',
    });
  });

  it('devuelve {} si no es un objeto', () => {
    expect(sanitizeProgress(null, ids)).toEqual({});
    expect(sanitizeProgress(['1'], ids)).toEqual({});
  });
});

describe('loadProgress / saveProgress', () => {
  it('guarda y vuelve a cargar el progreso', () => {
    const storage = memoryStorage();
    saveProgress(storage, { '1': 'done', '23.1': 'done' });
    expect(loadProgress(storage, ids)).toEqual({ '1': 'done', '23.1': 'done' });
  });

  it('borra la clave cuando no hay progreso', () => {
    const storage = memoryStorage({ [STORAGE_KEY]: '{"1":"done"}' });
    saveProgress(storage, {});
    expect(storage.data.has(STORAGE_KEY)).toBe(false);
  });

  it('no falla con JSON corrupto o sin storage', () => {
    expect(loadProgress(memoryStorage({ [STORAGE_KEY]: '{oops' }), ids)).toEqual({});
    expect(loadProgress(undefined, ids)).toEqual({});
  });

  it('ignora Ids que ya no existen en el roadmap', () => {
    const storage = memoryStorage({ [STORAGE_KEY]: '{"1":"done","42":"done"}' });
    expect(loadProgress(storage, ids)).toEqual({ '1': 'done' });
  });
});

describe('export / import', () => {
  it('ida y vuelta con el formato exportado', () => {
    const text = buildExport({ '2': 'in-progress' }, new Date('2026-01-01T00:00:00Z'));
    expect(JSON.parse(text)).toMatchObject({ version: 1, exportedAt: '2026-01-01T00:00:00.000Z' });
    expect(parseImport(text, ids)).toEqual({ '2': 'in-progress' });
  });

  it('acepta un mapa plano', () => {
    expect(parseImport('{"1":"done"}', ids)).toEqual({ '1': 'done' });
  });

  it('lanza un error con JSON no válido', () => {
    expect(() => parseImport('nope', ids)).toThrow('JSON válido');
    expect(() => parseImport('[1,2]', ids)).toThrow('formato');
  });
});

describe('withSubtaskToggled', () => {
  it('marca el tema en curso con alguna subtarea y completado con todas', () => {
    let p = withSubtaskToggled({}, lab, '23.1');
    expect(p).toEqual({ '23.1': 'done', '23': 'in-progress' });
    p = withSubtaskToggled(p, lab, '23.2');
    expect(p['23']).toBe('done');
  });

  it('vuelve a en curso al desmarcar una, y a pendiente al desmarcar todas', () => {
    let p = withSubtaskToggled({ '23.1': 'done', '23.2': 'done', '23': 'done' }, lab, '23.2');
    expect(p['23']).toBe('in-progress');
    p = withSubtaskToggled(p, lab, '23.1');
    expect(p).toEqual({});
  });

  it('respeta un tema omitido si no hay subtareas hechas', () => {
    const p = withSubtaskToggled({ '23': 'skipped', '23.1': 'done' }, lab, '23.1');
    expect(p).toEqual({ '23': 'skipped' });
  });
});

describe('computeStats', () => {
  it('excluye los omitidos del total', () => {
    const topics = [topic(1), topic(2), lab];
    expect(computeStats(topics, { '1': 'done', '2': 'skipped' })).toEqual({ done: 1, total: 2, percent: 50 });
  });

  it('0% sin temas', () => {
    expect(computeStats([], {})).toEqual({ done: 0, total: 0, percent: 0 });
  });
});
