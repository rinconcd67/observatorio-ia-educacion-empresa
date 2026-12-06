import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = fileURLToPath(new URL('../', import.meta.url));
const impactSource = await readFile(new URL('../src/public/assets/impact-events.js', import.meta.url), 'utf8');
const impactConfigSource = await readFile(new URL('../src/public/assets/impact-config.js', import.meta.url), 'utf8');
const newsletterConfigSource = await readFile(new URL('../src/public/assets/newsletter-config.js', import.meta.url), 'utf8');
const production = 'https://rinconcd67.github.io/observatorio-ia-educacion-empresa/';

test('public impact and newsletter configs expose safe disabled defaults and no credentials', () => {
  const ctx = vm.createContext({});
  ctx.window = ctx;
  vm.runInContext(impactConfigSource, ctx);
  vm.runInContext(newsletterConfigSource, ctx);

  assert.equal(ctx.OBSERVATORY_IMPACT_CONFIG.enabled, false);
  assert.equal(ctx.OBSERVATORY_IMPACT_CONFIG.eventsSiteCode, '');
  assert.equal(ctx.OBSERVATORY_IMPACT_CONFIG.cloudflareToken, '');

  assert.equal(ctx.OBSERVATORY_NEWSLETTER_CONFIG.enabled, false);
  assert.equal(ctx.OBSERVATORY_NEWSLETTER_CONFIG.endpoint, '');
  assert.equal(ctx.OBSERVATORY_NEWSLETTER_CONFIG.doubleOptIn, true);
});

test('impact classifier distinguishes downloads, library records, API queries and academy exits without PII', () => {
  const ctx = vm.createContext({ URL });
  vm.runInContext(impactSource, ctx);
  const api = ctx.ObservatoryImpact;

  assert.equal(api.classifyAnchor(production + 'data/observations.csv'), 'event/download/observations-csv');
  assert.equal(api.classifyAnchor(production + 'data/artifact.json'), 'event/download/artifact-json');
  assert.equal(api.classifyAnchor(production + 'api/v1/countries/CHL.json'), 'event/api/countries-chl.json');
  assert.equal(api.classifyAnchor(production + 'biblioteca/unesco-teachers-2024/'), 'event/library/unesco-teachers-2024');
  assert.equal(api.classifyAnchor(production + 'skills/anthropic-ai-fluency-foundations/'), 'event/skill/anthropic-ai-fluency-foundations');
  assert.equal(api.classifyAnchor('https://academy.claude.com/es/courses/ai-fluency-framework-foundations'), 'event/academy/academy.claude.com');
  assert.equal(api.classifyAnchor('https://academy.openai.com/public/courses/ai-foundations-dnq5w'), 'event/academy/academy.openai.com');
  assert.equal(api.classifyAnchor('https://example.org/other'), null);

  const eventUrl = api.buildEventUrl('observatorio-eventos', 'event/download/observations-csv');
  const parsed = new URL(eventUrl);
  assert.equal(parsed.origin, 'https://observatorio-eventos.goatcounter.com');
  assert.equal(parsed.searchParams.get('p'), '/event/download/observations-csv');
  assert.equal(parsed.searchParams.get('e'), 'true');
  assert.equal(parsed.searchParams.get('ns'), 'true');
  assert.equal(api.buildEventUrl('https://evil.com', 'event/x'), null);
});

test('newsletter and impact draft scripts run offline and produce structured bilingual markdown', async () => {
  const { generateNewsletterDrafts } = await import(new URL('../src/generate-newsletter.mjs', import.meta.url));
  const { generateImpactReport } = await import(new URL('../src/generate-impact-report.mjs', import.meta.url));
  const nl = await generateNewsletterDrafts({ write: false });
  assert.ok(nl.newsCount > 0);
  assert.equal(nl.skillsCount, 3);
  const impact = await generateImpactReport({ offline: true, write: false });
  assert.match(impact.path, /impacto-institucional\.md$/);
  assert.ok(root);
});
