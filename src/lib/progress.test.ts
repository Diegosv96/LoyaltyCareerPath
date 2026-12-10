import { describe, expect, it } from 'vitest';
import type { Topic } from '../types.ts';
import {
  advanceTo,
  canToggleSubtask,
  completeTopic,
  loadProgress,
  overallPercent,
  sanitizeProgress,
  saveProgress,
  STORAGE_KEY,
  milestoneReached,
  topicStates,
  uncompleteTopic,
  withSubtaskToggled,
} from './progress.ts';

const ids = new Set(['1', '2', '3', '23', '23.1', '23.2']);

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

const ordered = [topic(1), topic(2), lab, topic(3)];

describe('sanitizeProgress', () => {
  it('se queda solo con Ids existentes en estado done', () => {
    expect(sanitizeProgress({ '1': 'done', '99': 'done', '2': 'in-progress', '3': 'skipped' }, ids)).toEqual({
      '1': 'done',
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
});

describe('completar y desbloquear', () => {
  it('el primer tema pendiente es el actual y el resto están bloqueados', () => {
    expect(topicStates(ordered, { '1': 'done' })).toEqual(['done', 'current', 'locked', 'locked']);
  });

  it('con todo completado no queda nada pendiente', () => {
    const all = ordered.reduce((p, t) => completeTopic(p, t), {});
    expect(topicStates(ordered, all).every((s) => s === 'done')).toBe(true);
  });

  describe('temas recomendados', () => {
    const rec = topic(5, { priority: 'recommended' });
    const path = [topic(1), rec, topic(2), topic(3)];

    it('al completar el anterior se desbloquean dos: el recomendado y el siguiente', () => {
      expect(topicStates(path, {})).toEqual(['current', 'locked', 'locked', 'locked']);
      expect(topicStates(path, { '1': 'done' })).toEqual(['done', 'current', 'current', 'locked']);
    });

    it('no bloquean: se puede seguir avanzando sin completarlos y siguen disponibles', () => {
      expect(topicStates(path, { '1': 'done', '2': 'done' })).toEqual(['done', 'current', 'done', 'current']);
    });

    it('al completarlos no desbloquean nada más', () => {
      expect(topicStates(path, { '1': 'done', '5': 'done' })).toEqual(['done', 'done', 'current', 'locked']);
    });

    it('el hito se alcanza sin los recomendados, y alcanzarlo no completa nada', () => {
      const p = { '1': 'done', '2': 'done', '3': 'done' } as const;
      expect(milestoneReached(path, p)).toBe(true);
      expect(overallPercent(path, [], p)).toBe(75);
      expect(milestoneReached(path, { '1': 'done', '5': 'done', '2': 'done' })).toBe(false);
    });

    it('avanzar hasta aquí también completa los recomendados anteriores', () => {
      expect(advanceTo({}, path, 3)).toEqual({ '1': 'done', '5': 'done', '2': 'done' });
    });
  });

  it('completar un tema marca también sus subtareas', () => {
    expect(completeTopic({}, lab)).toEqual({ '23': 'done', '23.1': 'done', '23.2': 'done' });
  });

  it('marcar como pendiente quita solo el tema', () => {
    expect(uncompleteTopic({ '23': 'done', '23.1': 'done' }, lab)).toEqual({ '23.1': 'done' });
  });

  it('avanzar hasta un punto completa todo lo anterior y deja ese tema como actual', () => {
    const p = advanceTo({}, ordered, 3);
    expect(p).toEqual({ '1': 'done', '2': 'done', '23': 'done', '23.1': 'done', '23.2': 'done' });
    expect(topicStates(ordered, p)[3]).toBe('current');
  });
});

describe('withSubtaskToggled', () => {
  it('completa el tema al marcar todas las subtareas', () => {
    let p = withSubtaskToggled({}, lab, '23.1');
    expect(p).toEqual({ '23.1': 'done' });
    p = withSubtaskToggled(p, lab, '23.2');
    expect(p['23']).toBe('done');
  });

  it('vuelve a pendiente al desmarcar el último paso', () => {
    const p = withSubtaskToggled({ '23.1': 'done', '23.2': 'done', '23': 'done' }, lab, '23.2');
    expect(p).toEqual({ '23.1': 'done' });
  });

  it('no deja marcar un paso si el anterior no está hecho', () => {
    expect(canToggleSubtask({}, lab, '23.2')).toBe(false);
    expect(withSubtaskToggled({}, lab, '23.2')).toEqual({});
  });

  it('solo deja desmarcar el último paso marcado', () => {
    const p = { '23.1': 'done', '23.2': 'done', '23': 'done' } as const;
    expect(canToggleSubtask(p, lab, '23.1')).toBe(false);
    expect(canToggleSubtask(p, lab, '23.2')).toBe(true);
    expect(withSubtaskToggled(p, lab, '23.1')).toBe(p);
  });
});

describe('overallPercent', () => {

  const core = [topic(1), topic(2)];
  const extra = [topic(3), lab];

  it('la parte principal llega al 100%', () => {
    expect(overallPercent(core, extra, {})).toBe(0);
    expect(overallPercent(core, extra, { '1': 'done' })).toBe(50);
    expect(overallPercent(core, extra, { '1': 'done', '2': 'done' })).toBe(100);
  });

  it('los extras suman hasta el 150%', () => {
    expect(overallPercent(core, extra, { '1': 'done', '2': 'done', '3': 'done' })).toBe(125);
    expect(overallPercent(core, extra, { '1': 'done', '2': 'done', '3': 'done', '23': 'done' })).toBe(150);
  });

  it('los extras cuentan aunque la parte principal no esté terminada', () => {
    expect(overallPercent(core, extra, { '3': 'done' })).toBe(25);
  });

  it('redondea hacia abajo para no mostrar 100% antes de tiempo', () => {
    const three = [topic(1), topic(2), topic(3)];
    expect(overallPercent(three, [], { '1': 'done', '2': 'done' })).toBe(66);
  });
});
