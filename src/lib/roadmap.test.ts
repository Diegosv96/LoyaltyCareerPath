import { describe, expect, it } from 'vitest';
import { describeLink } from './roadmap.ts';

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
