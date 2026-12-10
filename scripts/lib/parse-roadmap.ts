import type { ItemType, Phase, Priority, Roadmap, Subtask, Topic } from '../../src/types.ts';

/** Una hoja del Excel ya leída como texto plano: rows[0] es la cabecera. */
export interface SheetRows {
  name: string;
  rows: string[][];
}

export class RoadmapImportError extends Error {
  constructor(public readonly problems: string[]) {
    super(`El Excel tiene ${problems.length} problema(s):\n${problems.map((p) => `  - ${p}`).join('\n')}`);
    this.name = 'RoadmapImportError';
  }
}

const PRIORITIES: Record<string, Priority> = {
  basico: 'basic',
  obligatorio: 'required',
  recomendado: 'recommended',
  opcional: 'optional',
};

const TYPES: Record<string, ItemType> = {
  modulo: 'module',
  proyecto: 'project',
  documentacion: 'docs',
};

const MAIN_COLUMNS = ['id', 'fase', 'prioridad', 'tema', 'descripcion', 'enlace', 'tipo'] as const;
const SUBTASK_COLUMNS = ['paso', 'bloque', 'tarea', 'documentacion'] as const;

/** Minúsculas, sin tildes ni espacios sobrantes: "Descripción " -> "descripcion" */
export function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim()
    .toLowerCase();
}

export function slugify(value: string): string {
  return normalize(value)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Separa una celda con una o varias URLs (separadas por saltos de línea o espacios). */
export function splitLinks(cell: string): string[] {
  return cell
    .split(/\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function isValidUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Si la celda de enlace apunta a otra hoja ("hoja 2" o el nombre exacto de la hoja),
 * devuelve esa hoja. Si no, undefined.
 */
export function resolveSheetReference(cell: string, sheets: SheetRows[]): SheetRows | undefined {
  const text = normalize(cell);
  if (!text) return undefined;
  const byIndex = /^hoja\s*(\d+)$/.exec(text);
  if (byIndex) return sheets[Number(byIndex[1]) - 1];
  return sheets.find((s) => normalize(s.name) === text);
}

function columnIndexes<T extends string>(
  header: string[] | undefined,
  columns: readonly T[],
  sheetName: string,
  problems: string[],
): Record<T, number> | undefined {
  const normalized = (header ?? []).map(normalize);
  const result = {} as Record<T, number>;
  let ok = true;
  for (const col of columns) {
    const idx = normalized.indexOf(col);
    if (idx === -1) {
      problems.push(`Hoja "${sheetName}": falta la columna "${col}" en la cabecera.`);
      ok = false;
    }
    result[col] = idx;
  }
  return ok ? result : undefined;
}

const isEmptyRow = (row: string[]) => row.every((c) => !c || !c.trim());

function parseSubtasks(topicId: number, sheet: SheetRows, problems: string[]): Subtask[] {
  const cols = columnIndexes(sheet.rows[0], SUBTASK_COLUMNS, sheet.name, problems);
  if (!cols) return [];
  const subtasks: Subtask[] = [];
  const seen = new Set<number>();

  sheet.rows.slice(1).forEach((row, i) => {
    if (isEmptyRow(row)) return;
    const where = `Hoja "${sheet.name}", fila ${i + 2}`;
    const cell = (c: keyof typeof cols) => (row[cols[c]] ?? '').trim();

    const step = Number(cell('paso'));
    if (!Number.isInteger(step) || step <= 0) {
      problems.push(`${where}: "Paso" debe ser un entero positivo (valor: "${cell('paso')}").`);
      return;
    }
    if (seen.has(step)) problems.push(`${where}: el paso ${step} está repetido.`);
    seen.add(step);

    const title = cell('tarea');
    if (!title) problems.push(`${where}: la "Tarea" está vacía.`);

    const links = splitLinks(cell('documentacion'));
    for (const link of links) {
      if (!isValidUrl(link)) problems.push(`${where}: URL no válida "${link}".`);
    }

    subtasks.push({ id: `${topicId}.${step}`, step, block: cell('bloque'), title, links });
  });

  return subtasks.sort((a, b) => a.step - b.step);
}

/**
 * Convierte las hojas del Excel en el Roadmap.
 * La primera hoja es el path; las demás solo se usan si un tema las referencia
 * desde la columna "Enlace" (p. ej. "hoja 2").
 */
export function parseRoadmap(sheets: SheetRows[], source: string): Roadmap {
  const problems: string[] = [];
  const main = sheets[0];
  if (!main) throw new RoadmapImportError(['El Excel no tiene ninguna hoja.']);

  const cols = columnIndexes(main.rows[0], MAIN_COLUMNS, main.name, problems);
  if (!cols) throw new RoadmapImportError(problems);

  const phases: Phase[] = [];
  const ids = new Set<number>();

  main.rows.slice(1).forEach((row, i) => {
    if (isEmptyRow(row)) return;
    const where = `Hoja "${main.name}", fila ${i + 2}`;
    const cell = (c: keyof typeof cols) => (row[cols[c]] ?? '').trim();

    const id = Number(cell('id'));
    if (!Number.isInteger(id) || id <= 0) {
      problems.push(`${where}: "Id" debe ser un entero positivo (valor: "${cell('id')}").`);
      return;
    }
    if (ids.has(id)) problems.push(`${where}: el Id ${id} está repetido.`);
    ids.add(id);

    const phaseTitle = cell('fase');
    const title = cell('tema');
    if (!phaseTitle) problems.push(`${where}: la "Fase" está vacía.`);
    if (!title) problems.push(`${where}: el "Tema" está vacío.`);

    const priority = PRIORITIES[normalize(cell('prioridad'))];
    if (!priority) {
      problems.push(
        `${where}: prioridad desconocida "${cell('prioridad')}" (válidas: Básico, Obligatorio, Recomendado, Opcional).`,
      );
    }

    const type = TYPES[normalize(cell('tipo'))];
    if (!type) {
      problems.push(`${where}: tipo desconocido "${cell('tipo')}" (válidos: Módulo, Proyecto, Documentación).`);
    }

    const topic: Topic = {
      id,
      title,
      description: cell('descripcion'),
      priority: priority ?? 'optional',
      type: type ?? 'module',
      links: [],
    };

    const linkCell = cell('enlace');
    const referenced = resolveSheetReference(linkCell, sheets);
    if (referenced === main) {
      problems.push(`${where}: el enlace "${linkCell}" apunta a la propia hoja del path.`);
    } else if (referenced) {
      topic.subtasksSource = referenced.name;
      topic.subtasks = parseSubtasks(id, referenced, problems);
    } else if (/^hoja\s*\d+$/i.test(linkCell)) {
      problems.push(`${where}: el enlace "${linkCell}" apunta a una hoja que no existe.`);
    } else {
      topic.links = splitLinks(linkCell);
      for (const link of topic.links) {
        if (!isValidUrl(link)) problems.push(`${where}: URL no válida "${link}".`);
      }
    }

    let phase = phases.find((p) => p.title === phaseTitle);
    if (!phase) {
      phase = { id: slugify(phaseTitle), title: phaseTitle, topics: [] };
      phases.push(phase);
    }
    phase.topics.push(topic);
  });

  if (problems.length) throw new RoadmapImportError(problems);
  return { source, phases: phases.map((p) => ({ ...p, topics: groupSharedLinks(p.topics) })) };
}

const PRIORITY_RANK: Priority[] = ['required', 'basic', 'recommended', 'optional'];
const ACRONYMS = new Set(['api', 'apis', 'cdp', 'dpe', 'lwc', 'soql', 'rest', 'soap', 'sdk']);

/** "set-up-a-loyalty-program" -> "Set up a loyalty program" (con siglas en mayúsculas). */
export function titleFromLink(href: string): string {
  try {
    const segments = new URL(href).pathname.split('/').filter(Boolean);
    // En Trailhead el nombre del módulo o proyecto va justo después de /modules/ o /projects/.
    const idx = segments.findIndex((s) => s === 'modules' || s === 'projects');
    const slug = (idx >= 0 ? segments[idx + 1] : segments.at(-1)) ?? '';
    const words = decodeURIComponent(slug).split(/[-_]+/).filter(Boolean);
    return words
      .map((w, i) => (ACRONYMS.has(w.toLowerCase()) ? w.toUpperCase() : i === 0 ? w[0]!.toUpperCase() + w.slice(1) : w))
      .join(' ');
  } catch {
    return href;
  }
}

/**
 * Une en una sola caja los temas consecutivos de una fase que comparten el mismo enlace
 * (en el Excel suele ser una celda de "Enlace" combinada). Cada tema pasa a ser un paso.
 * El tema resultante conserva el Id del primero, para que el progreso tenga una clave estable.
 */
export function groupSharedLinks(topics: Topic[]): Topic[] {
  const result: Topic[] = [];
  const key = (t: Topic) => (t.subtasks || t.links.length === 0 ? '' : t.links.join(' '));

  for (let i = 0; i < topics.length; ) {
    const first = topics[i]!;
    let j = i + 1;
    while (j < topics.length && key(first) && key(topics[j]!) === key(first)) j++;
    const members = topics.slice(i, j);

    if (members.length === 1) {
      result.push(first);
    } else {
      const priority = PRIORITY_RANK.find((p) => members.some((m) => m.priority === p)) ?? first.priority;
      result.push({
        id: first.id,
        title: titleFromLink(first.links[0]!),
        description: '',
        priority,
        type: members.some((m) => m.type === 'project') ? 'project' : first.type,
        links: first.links,
        subtasks: members.map((m, n) => ({
          id: `${first.id}.${n + 1}`,
          step: n + 1,
          block: '',
          title: m.title,
          description: m.description,
          links: [],
        })),
      });
    }
    i = j;
  }
  return result;
}
