import { describe, expect, it } from 'vitest';
import {
  parseRoadmap,
  RoadmapImportError,
  resolveSheetReference,
  splitLinks,
  titleFromLink,
  type SheetRows,
} from './parse-roadmap.ts';

const HEADER = ['Id', 'Fase', 'Prioridad', 'Tema', 'Descripción', 'Enlace', 'Tipo'];
const SUB_HEADER = ['Paso', 'Bloque', 'Tarea', 'Documentación'];

function main(rows: string[][]): SheetRows {
  return { name: 'Path de aprendizaje', rows: [HEADER, ...rows] };
}

const lab: SheetRows = {
  name: 'Laboratorio Postman',
  rows: [
    SUB_HEADER,
    ['2', 'Query', 'Sacar IDs', 'https://example.com/query'],
    ['1', 'Preparación', 'Conectar Postman', 'https://example.com/limits'],
  ],
};

describe('splitLinks', () => {
  it('separa varias URLs por saltos de línea y descarta vacíos', () => {
    expect(splitLinks('https://a.com/x\n\nhttps://b.com/y  ')).toEqual(['https://a.com/x', 'https://b.com/y']);
  });

  it('devuelve [] para una celda vacía', () => {
    expect(splitLinks('')).toEqual([]);
  });
});

describe('resolveSheetReference', () => {
  const sheets = [main([]), lab];
  it('resuelve "hoja 2" por posición y sin distinguir mayúsculas', () => {
    expect(resolveSheetReference('Hoja 2', sheets)).toBe(lab);
    expect(resolveSheetReference('hoja2', sheets)).toBe(lab);
  });
  it('resuelve por nombre de hoja', () => {
    expect(resolveSheetReference('laboratorio postman', sheets)).toBe(lab);
  });
  it('no confunde una URL con una hoja', () => {
    expect(resolveSheetReference('https://example.com', sheets)).toBeUndefined();
  });
});

describe('parseRoadmap', () => {
  it('agrupa por fase respetando el orden y mapea prioridad y tipo', () => {
    const roadmap = parseRoadmap(
      [
        main([
          ['1', 'Fundamentos Core', 'Básico', 'Platform', 'Desc', 'https://a.com', 'Módulo'],
          ['2', 'Loyalty Management', 'Obligatorio', 'Intro', '', '', 'Proyecto'],
          ['3', 'Fundamentos Core', 'Opcional', 'SOQL', '', 'https://b.com\nhttps://c.com', 'Documentación'],
        ]),
      ],
      'test.xlsx',
    );
    expect(roadmap.phases.map((p) => p.id)).toEqual(['fundamentos-core', 'loyalty-management']);
    expect(roadmap.phases[0]!.topics.map((t) => t.id)).toEqual([1, 3]);
    expect(roadmap.phases[0]!.topics[1]).toMatchObject({
      priority: 'optional',
      type: 'docs',
      links: ['https://b.com', 'https://c.com'],
    });
    expect(roadmap.phases[1]!.topics[0]).toMatchObject({ priority: 'required', type: 'project', links: [] });
  });

  it('convierte "hoja 2" en subtareas ordenadas por paso', () => {
    const roadmap = parseRoadmap(
      [main([['23', 'APIs', 'Obligatorio', 'Laboratorio Postman', 'Lab', 'hoja 2', 'Proyecto']]), lab],
      'test.xlsx',
    );
    const topic = roadmap.phases[0]!.topics[0]!;
    expect(topic.links).toEqual([]);
    expect(topic.subtasksSource).toBe('Laboratorio Postman');
    expect(topic.subtasks?.map((s) => s.id)).toEqual(['23.1', '23.2']);
    expect(topic.subtasks?.[0]).toMatchObject({ block: 'Preparación', links: ['https://example.com/limits'] });
  });

  it('une en una caja con pasos los temas consecutivos que comparten enlace', () => {
    const tp = 'https://trailhead.salesforce.com/content/learn/projects/set-up-a-loyalty-program';
    const roadmap = parseRoadmap(
      [
        main([
          ['9', 'Loyalty', 'Obligatorio', 'Currencies', 'Desc A', tp, 'Proyecto'],
          ['10', 'Loyalty', 'Obligatorio', 'Benefits', 'Desc B', tp, 'Proyecto'],
          ['11', 'Loyalty', 'Recomendado', 'Otro', '', 'https://example.com', 'Módulo'],
          ['12', 'Loyalty', 'Obligatorio', 'Members', '', tp, 'Proyecto'],
        ]),
      ],
      'test.xlsx',
    );
    const topics = roadmap.phases[0]!.topics;
    expect(topics.map((t) => t.id)).toEqual([9, 11, 12]);
    expect(topics[0]).toMatchObject({ title: 'Set up a loyalty program', links: [tp], type: 'project' });
    expect(topics[0]!.subtasks).toEqual([
      { id: '9.1', step: 1, block: '', title: 'Currencies', description: 'Desc A', links: [] },
      { id: '9.2', step: 2, block: '', title: 'Benefits', description: 'Desc B', links: [] },
    ]);
    expect(topics[2]!.subtasks).toBeUndefined();
  });

  it('titleFromLink pone siglas en mayúsculas', () => {
    expect(
      titleFromLink('https://trailhead.salesforce.com/content/learn/modules/loyalty-management-and-cdp-integration'),
    ).toBe('Loyalty management and CDP integration');
  });

  it('ignora filas vacías', () => {
    const roadmap = parseRoadmap(
      [main([['1', 'F', 'Básico', 'T', '', '', 'Módulo'], ['', '', '', '', '', '', '']])],
      'test.xlsx',
    );
    expect(roadmap.phases[0]!.topics).toHaveLength(1);
  });

  it('acumula todos los errores de validación', () => {
    try {
      parseRoadmap(
        [
          main([
            ['1', 'F', 'Urgente', 'T', '', 'no-es-url', 'Módulo'],
            ['1', 'F', 'Básico', 'T2', '', 'hoja 5', 'Vídeo'],
          ]),
        ],
        'test.xlsx',
      );
      expect.unreachable();
    } catch (err) {
      expect(err).toBeInstanceOf(RoadmapImportError);
      const problems = (err as RoadmapImportError).problems.join('\n');
      expect(problems).toContain('prioridad desconocida "Urgente"');
      expect(problems).toContain('URL no válida "no-es-url"');
      expect(problems).toContain('el Id 1 está repetido');
      expect(problems).toContain('"hoja 5" apunta a una hoja que no existe');
      expect(problems).toContain('tipo desconocido "Vídeo"');
    }
  });

  it('falla si falta una columna obligatoria', () => {
    expect(() => parseRoadmap([{ name: 'X', rows: [['Id', 'Fase']] }], 'test.xlsx')).toThrow(/falta la columna/);
  });
});
