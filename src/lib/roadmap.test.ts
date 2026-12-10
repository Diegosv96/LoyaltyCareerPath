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

  it('muestra "Understanding Salesforce Oauth 2.0" para el artículo de Medium', () => {
    expect(
      describeLink(
        'https://medium.com/@dcheng_93016/understanding-salesforce-oauth-2-0-flows-a-practical-guide-ab2986eca610',
      ).title,
    ).toBe('Understanding Salesforce Oauth 2.0');
  });

  it('muestra "OAuth Authorization Flows" para el artículo de la ayuda de Salesforce', () => {
    expect(
      describeLink('https://help.salesforce.com/s/articleView?id=xcloud.remoteaccess_oauth_flows.htm&type=5').title,
    ).toBe('OAuth Authorization Flows');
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

  it('los Recomendados cuentan en la parte en la que están', () => {
    expect(coreTopics.some((t) => t.id === 5)).toBe(true);
    expect(extraTopics.some((t) => t.id === 29)).toBe(true);
    expect(coreTopics.length + extraTopics.length).toBe(31);
  });
});
