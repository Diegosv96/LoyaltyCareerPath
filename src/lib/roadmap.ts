import data from '../data/roadmap.json';
import type { ItemType, Phase, Priority, Roadmap, Topic } from '../types.ts';
import type { Status } from './progress.ts';

export const roadmap = data as Roadmap;

export const allTopics: Topic[] = roadmap.phases.flatMap((p) => p.topics);

/** Todos los Ids que pueden tener progreso: temas y subtareas. */
export const progressIds: ReadonlySet<string> = new Set(
  allTopics.flatMap((t) => [String(t.id), ...(t.subtasks ?? []).map((s) => s.id)]),
);

export function findTopic(id: number): { topic: Topic; phase: Phase; phaseIndex: number } | undefined {
  for (const [phaseIndex, phase] of roadmap.phases.entries()) {
    const topic = phase.topics.find((t) => t.id === id);
    if (topic) return { topic, phase, phaseIndex };
  }
  return undefined;
}

export const PRIORITY_ORDER: Priority[] = ['basic', 'required', 'recommended', 'optional'];

export const PRIORITY_LABEL: Record<Priority, string> = {
  basic: 'Básico',
  required: 'Obligatorio',
  recommended: 'Recomendado',
  optional: 'Opcional',
};

export const TYPE_LABEL: Record<ItemType, string> = {
  module: 'Módulo',
  project: 'Proyecto',
  docs: 'Documentación',
};

export const STATUS_LABEL: Record<Status, string> = {
  pending: 'Pendiente',
  'in-progress': 'En curso',
  done: 'Completado',
  skipped: 'Omitido',
};

const HOST_LABELS: [RegExp, string][] = [
  [/(^|\.)trailhead\.salesforce\.com$/, 'Trailhead'],
  [/(^|\.)developer\.salesforce\.com$/, 'Salesforce Developers'],
  [/(^|\.)help\.salesforce\.com$/, 'Salesforce Help'],
  [/(^|\.)chromewebstore\.google\.com$/, 'Chrome Web Store'],
  [/(^|\.)github\.com$/, 'GitHub'],
  [/(^|\.)refactoring\.guru$/, 'Refactoring Guru'],
];

/** Etiqueta legible para un enlace: fuente (Trailhead, GitHub…) y un título derivado de la URL. */
export function describeLink(href: string): { source: string; title: string } {
  try {
    const url = new URL(href);
    const source = HOST_LABELS.find(([re]) => re.test(url.hostname))?.[1] ?? url.hostname.replace(/^www\./, '');
    const segments = url.pathname.split('/').filter(Boolean);
    const last = segments.at(-1)?.replace(/\.html?$/, '') ?? '';
    const title = last
      ? decodeURIComponent(last).replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
      : url.hostname;
    return { source, title };
  } catch {
    return { source: 'Enlace', title: href };
  }
}
