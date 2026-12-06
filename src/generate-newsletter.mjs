import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE_URL = 'https://rinconcd67.github.io/observatorio-ia-educacion-empresa/';

async function readJson(relPath) {
  return JSON.parse(await readFile(join(root, relPath), 'utf8'));
}

export async function generateNewsletterDrafts({ write = true } = {}) {
  const [snapshot, news, library, skills] = await Promise.all([
    readJson('data/processed/snapshot.json'),
    readJson('data/processed/news.json'),
    readJson('data/processed/library.json'),
    readJson('data/processed/skills.json'),
  ]);

  const dateTag = new Date().toISOString().slice(0, 10);
  const topNews = (news.items || []).slice(0, 4);
  const latestLibrary = (library.items || []).slice(-3).reverse();
  const featuredSkills = (skills.items || []).filter(item =>
    ['anthropic-ai-fluency-foundations', 'openai-ai-foundations', 'google-generative-ai'].includes(item.id)
  );

  const esBody = [
    `# Pulso Semanal del Observatorio Global de IA (${dateTag})`,
    '',
    `> Borrador editorial semanal generado automáticamente desde datos verificados. Revisar antes de despachar.`,
    '',
    '## 1. Tres señales de evidencia abierta',
    `- **Cobertura global verificada:** ${snapshot.countries_count} países y economías · ${snapshot.observations_count} observaciones (${snapshot.active_sources_count}/${snapshot.healthy_sources_count} fuentes oficiales activas, corte ${String(snapshot.as_of_date).slice(0, 10)}).`,
    `- **Educación y empresa en cifras:** explora la brecha comparable empresa–educación y el Expediente 360° por país en ${BASE_URL}?view=countries`,
    `- **Biblioteca curada:** ${library.items.length} publicaciones institucionales bilingües (revisión ${library.reviewed_date}).`,
    '',
    '## 2. Titulares recientes de fuentes oficiales',
    ...topNews.map(n => `- **${n.source}** (${String(n.published_at).slice(0, 10)}): [${n.title}](${n.url})`),
    '',
    '## 3. Lecturas destacadas de la Biblioteca',
    ...latestLibrary.map(item => `- **${item.organization}** (${item.year}): [${item.es.title}](${BASE_URL}biblioteca/${item.id}/)`),
    '',
    '## 4. Formación gratuita y abierta en IA',
    ...featuredSkills.map(s => `- **${s.provider}**: [${s.es.title}](${BASE_URL}skills/${s.id}/) — ${s.es.summary}`),
    '',
    '---',
    `Recibes este boletín por suscripción voluntaria al Observatorio Global de IA en Educación y Empresa (${BASE_URL}). Puedes cancelar tu suscripción en un clic desde tu proveedor de correo.`,
    '',
  ].join('\n');

  const enBody = [
    `# Global AI Observatory Weekly Pulse (${dateTag})`,
    '',
    `> Automatically generated weekly editorial draft from verified observatory datasets. Review before sending.`,
    '',
    '## 1. Three signals from open evidence',
    `- **Verified global coverage:** ${snapshot.countries_count} countries and economies · ${snapshot.observations_count} observations (${snapshot.active_sources_count}/${snapshot.healthy_sources_count} active official sources, cut-off ${String(snapshot.as_of_date).slice(0, 10)}).`,
    `- **Education and business indicators:** explore comparable enterprise–education gaps and the 360° country dossier at ${BASE_URL}en/?view=countries`,
    `- **Curated library:** ${library.items.length} bilingual institutional records (reviewed ${library.reviewed_date}).`,
    '',
    '## 2. Recent headlines from official sources',
    ...topNews.map(n => `- **${n.source}** (${String(n.published_at).slice(0, 10)}): [${n.title}](${n.url})`),
    '',
    '## 3. Highlighted readings in the Library',
    ...latestLibrary.map(item => `- **${item.organization}** (${item.year}): [${item.en.title}](${BASE_URL}en/library/${item.id}/)`),
    '',
    '## 4. Free and open AI learning',
    ...featuredSkills.map(s => `- **${s.provider}**: [${s.en.title}](${BASE_URL}en/skills/${s.id}/) — ${s.en.summary}`),
    '',
    '---',
    `You receive this weekly digest by voluntary subscription to the Global AI Observatory (${BASE_URL}en/). Unsubscribe anytime in one click.`,
    '',
  ].join('\n');

  if (write) {
    await mkdir(join(root, 'reports'), { recursive: true });
    await writeFile(join(root, 'reports/newsletter-draft-es.md'), esBody, 'utf8');
    await writeFile(join(root, 'reports/newsletter-draft-en.md'), enBody, 'utf8');
  }
  return { dateTag, esPath: 'reports/newsletter-draft-es.md', enPath: 'reports/newsletter-draft-en.md', newsCount: topNews.length, skillsCount: featuredSkills.length };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const result = await generateNewsletterDrafts({ write: true });
  console.log(JSON.stringify({ ok: true, ...result }));
}
