import data from '../data/roadmap.json';
import type { ItemType, Phase, Priority, Roadmap, Topic } from '../types.ts';
import type { TopicState } from './progress.ts';

export const roadmap = data as Roadmap;

/** Todos los temas en el orden del path (orden del Excel). */
export const orderedTopics: Topic[] = roadmap.phases.flatMap((p) => p.topics);

/** Posición de cada tema en el path (0-based). */
export const topicIndex: ReadonlyMap<number, number> = new Map(orderedTopics.map((t, i) => [t.id, i]));

/** Todos los Ids que pueden tener progreso: temas y subtareas. */
export const progressIds: ReadonlySet<string> = new Set(
  orderedTopics.flatMap((t) => [String(t.id), ...(t.subtasks ?? []).map((s) => s.id)]),
);

/**
 * Una fase es "extra" (va después del hito del 100%) si tiene algún tema Opcional y ninguno
 * Básico ni Obligatorio: puede incluir temas Recomendados, que siguen siendo parte de los extras.
 */
export const isExtraPhase = (phase: Phase) =>
  phase.topics.some((t) => t.priority === 'optional') &&
  phase.topics.every((t) => t.priority === 'optional' || t.priority === 'recommended');

/** Ids de los temas que están en fases extra (se muestran con borde discontinuo). */
export const extraTopicIds: ReadonlySet<number> = new Set(
  roadmap.phases.filter(isExtraPhase).flatMap((p) => p.topics.map((t) => t.id)),
);

/** Temas de la parte principal (cuentan para el 100%) y de la parte extra (suman hasta el 150%), Recomendados incluidos. */
export const coreTopics = orderedTopics.filter((t) => !extraTopicIds.has(t.id));
export const extraTopics = orderedTopics.filter((t) => extraTopicIds.has(t.id));

/** Un color por fase, todos con contraste AA sobre texto blanco. */
const PHASE_COLORS = ['#0176D3', '#7F3FD6', '#0B827C', '#B35500', '#C12F7A', '#3E5C76'];
export const phaseColor = (index: number) => PHASE_COLORS[index % PHASE_COLORS.length]!;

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

export const STATE_LABEL: Record<TopicState, string> = {
  done: 'Completado',
  current: 'Siguiente',
  locked: 'Bloqueado',
};

const HOST_LABELS: [RegExp, string][] = [
  [/(^|\.)trailhead\.salesforce\.com$/, 'Trailhead'],
  [/(^|\.)developer\.salesforce\.com$/, 'Salesforce Developers'],
  [/(^|\.)help\.salesforce\.com$/, 'Salesforce Help'],
  [/(^|\.)chromewebstore\.google\.com$/, 'Chrome Web Store'],
  [/(^|\.)github\.com$/, 'GitHub'],
  [/(^|\.)refactoring\.guru$/, 'Refactoring Guru'],
];

/** Títulos fijos para enlaces cuya URL no da un nombre legible. */
const KNOWN_TITLES: [RegExp, string][] = [
  [/chromewebstore\.google\.com\/detail\/salesforce-inspector/, 'Salesforce Inspector'],
  [/trailhead\.salesforce\.com\/.*\/modules\/starting_force_com\b/, 'Starting Salesforce'],
  [/medium\.com\/.*understanding-salesforce-oauth-2-0-flows/, 'Understanding Salesforce OAuth 2.0'],
  [/help\.salesforce\.com\/.*remoteaccess_oauth_flows/, 'OAuth Authorization Flows'],
];

/** Etiqueta legible para un enlace: fuente (Trailhead, GitHub…) y un título derivado de la URL. */
export function describeLink(href: string): { source: string; title: string } {
  try {
    const url = new URL(href);
    const source = HOST_LABELS.find(([re]) => re.test(url.hostname))?.[1] ?? url.hostname.replace(/^www\./, '');
    const known = KNOWN_TITLES.find(([re]) => re.test(href))?.[1];
    if (known) return { source, title: known };
    const segments = url.pathname.split('/').filter(Boolean);
    // En la Chrome Web Store el último segmento es un id: el nombre va justo después de /detail/.
    const detail = segments.indexOf('detail');
    const slug = detail >= 0 && segments[detail + 1] ? segments[detail + 1] : segments.at(-1);
    const last = slug?.replace(/\.html?$/, '') ?? '';
    const title = last
      ? decodeURIComponent(last).replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
      : url.hostname;
    return { source, title };
  } catch {
    return { source: 'Enlace', title: href };
  }
}
