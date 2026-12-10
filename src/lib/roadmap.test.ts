import { describe, expect, it } from 'vitest';
import { coreTopics, describeLink, extraTopicIds, extraTopics, isExtraPhase, roadmap } from './roadmap.ts';

describe('describeLink', () => {
  it('muestra "Salesforce Inspector" para la extensión de Chrome', () => {
    expect(
      describeLink(
        'https://chromewebstore.google.com/detail/salesforce-inspector-relo/hpijlohoihegkfehhibggnkbjhoemldh',
      ),
    ).toEqual({ source: 'Chrome Web Store', title: 'Salesforce Inspector' });
  });

  it('usa el nombre de la extensión y no el id en otras de la Chrome Web Store', () => {
    expect(describeLink('https://chromewebstore.google.com/detail/my-tool/abcdefghijklmnop').title).toBe('My Tool');
  });

  it('muestra "Starting Salesforce" para el módulo starting_force_com', () => {
    expect(describeLink('https://trailhead.salesforce.com/content/learn/modules/starting_force_com').title).toBe(
      'Starting Salesforce',
    );
  });

  it('deriva el título del último segmento en Trailhead', () => {
    expect(describeLink('https://trailhead.salesforce.com/content/learn/modules/data_modeling')).toEqual({
      source: 'Trailhead',
      title: 'Data Modeling',
    });
  });
});

describe('parte principal y extras', () => {
  it('una fase con temas Opcionales y Recomendados sigue siendo extra', () => {
    const extra = roadmap.phases.filter(isExtraPhase).map((p) => p.id);
    expect(extra).toEqual(['developer', 'developer-pro']);
    expect(extraTopicIds.has(29)).toBe(true);
  });

  it('los Recomendados de la parte principal no cuentan para el 100%, suman hasta el 150%', () => {
    expect(coreTopics.some((t) => t.id === 5)).toBe(false);
    expect(extraTopics.some((t) => t.id === 5)).toBe(true);
    expect(coreTopics.every((t) => t.priority === 'basic' || t.priority === 'required')).toBe(true);
  });
});
