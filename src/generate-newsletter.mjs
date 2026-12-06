import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
export const BASE_URL = 'https://rinconcd67.github.io/observatorio-ia-educacion-empresa/';

const esc = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

async function readJson(relPath) {
  return JSON.parse(await readFile(join(root, relPath), 'utf8'));
}

export function buildNewsletterEdition({ snapshot, news, library, skills, dateTag }) {
  const effectiveDate = dateTag || String(snapshot.generated_at || new Date().toISOString()).slice(0, 10);
  const topNews = (news.items || []).slice(0, 4);
  const latestLibrary = [...(library.items || [])]
    .sort((a, b) => (b.added_date || '').localeCompare(a.added_date || '') || (b.year ?? 0) - (a.year ?? 0))
    .slice(0, 4);
  const featuredIds = ['anthropic-claude-code-101', 'anthropic-ai-fluency-educators', 'openai-ai-foundations'];
  let featuredSkills = featuredIds
    .map((id) => (skills.items || []).find((item) => item.id === id))
    .filter(Boolean);
  if (featuredSkills.length < 3) {
    featuredSkills = (skills.items || []).slice(0, 3);
  }

  return {
    edition_date: effectiveDate,
    issue_id: `pulse-${effectiveDate}`,
    snapshot_cut_off: String(snapshot.as_of_date || effectiveDate).slice(0, 10),
    library_reviewed_date: String(library.reviewed_date || effectiveDate),
    skills_reviewed_date: String(skills.reviewed_date || effectiveDate),
    totals: {
      countries: snapshot.countries_count,
      observations: snapshot.observations_count,
      active_sources: snapshot.active_sources_count,
      healthy_sources: snapshot.healthy_sources_count,
      library_items: (library.items || []).length,
      skills_items: (skills.items || []).length,
    },
    news: topNews.map((n) => ({
      source: n.source,
      published_at: String(n.published_at || '').slice(0, 10),
      title: n.title,
      url: n.url,
    })),
    library_highlights: latestLibrary.map((item) => ({
      id: item.id,
      organization: item.organization,
      year: item.year,
      added_date: item.added_date || null,
      es: { title: item.es.title, summary: item.es.summary },
      en: { title: item.en.title, summary: item.en.summary },
    })),
    featured_skills: featuredSkills.map((s) => ({
      id: s.id,
      provider: s.provider,
      es: { title: s.es.title, summary: s.es.summary, duration: s.es.duration },
      en: { title: s.en.title, summary: s.en.summary, duration: s.en.duration },
    })),
  };
}

export function renderNewsletterMarkdown(edition, lang = 'es') {
  const es = lang === 'es';
  const t = edition.totals;
  if (es) {
    return [
      `# Pulso Semanal del Observatorio Global de IA (${edition.edition_date})`,
      '',
      `> Edición web pública: ${BASE_URL}boletin/ · Feed RSS: ${BASE_URL}boletin/feed.xml`,
      `> Borrador editorial semanal generado automáticamente desde datos verificados. Revisar antes de despachar por correo.`,
      '',
      '## 1. Tres señales de evidencia abierta',
      `- **Cobertura global verificada:** ${t.countries} países y economías · ${t.observations} observaciones (${t.active_sources}/${t.healthy_sources} fuentes oficiales activas, corte ${edition.snapshot_cut_off}).`,
      `- **Educación y empresa en cifras:** explora la brecha comparable empresa–educación y el Expediente 360° por país en ${BASE_URL}?view=countries`,
      `- **Biblioteca y formación abiertas:** ${t.library_items} publicaciones institucionales bilingües (revisión ${edition.library_reviewed_date}) y ${t.skills_items} fichas gratuitas en Skills (revisión ${edition.skills_reviewed_date}).`,
      '',
      '## 2. Titulares recientes de fuentes oficiales',
      ...edition.news.map((n) => `- **${n.source}** (${n.published_at}): [${n.title}](${n.url})`),
      '',
      '## 3. Novedades recientes en la Biblioteca',
      ...edition.library_highlights.map((item) => `- **${item.organization}** (${item.year ?? 's. f.'}): [${item.es.title}](${BASE_URL}biblioteca/${item.id}/) — ${item.es.summary}`),
      '',
      '## 4. Formación abierta destacada en Skills',
      ...edition.featured_skills.map((s) => `- **${s.provider}**: [${s.es.title}](${BASE_URL}skills/${s.id}/) (${s.es.duration}) — ${s.es.summary}`),
      '',
      '---',
      `Recibes este boletín por suscripción voluntaria al Observatorio Global de IA en Educación y Empresa (${BASE_URL}). Puedes cancelar tu suscripción en un clic desde tu proveedor de correo.`,
      '',
    ].join('\n');
  }

  return [
    `# Global AI Observatory Weekly Pulse (${edition.edition_date})`,
    '',
    `> Public web edition: ${BASE_URL}en/newsletter/ · RSS feed: ${BASE_URL}en/newsletter/feed.xml`,
    `> Automatically generated weekly editorial draft from verified observatory datasets. Review before email dispatch.`,
    '',
    '## 1. Three signals from open evidence',
    `- **Verified global coverage:** ${t.countries} countries and economies · ${t.observations} observations (${t.active_sources}/${t.healthy_sources} active official sources, cut-off ${edition.snapshot_cut_off}).`,
    `- **Education and business indicators:** explore comparable enterprise–education gaps and the 360° country dossier at ${BASE_URL}en/?view=countries`,
    `- **Open library and free learning:** ${t.library_items} bilingual institutional records (reviewed ${edition.library_reviewed_date}) and ${t.skills_items} free Skills records (reviewed ${edition.skills_reviewed_date}).`,
    '',
    '## 2. Recent headlines from official sources',
    ...edition.news.map((n) => `- **${n.source}** (${n.published_at}): [${n.title}](${n.url})`),
    '',
    '## 3. Recent additions to the Library',
    ...edition.library_highlights.map((item) => `- **${item.organization}** (${item.year ?? 'n.d.'}): [${item.en.title}](${BASE_URL}en/library/${item.id}/) — ${item.en.summary}`),
    '',
    '## 4. Featured free learning in Skills',
    ...edition.featured_skills.map((s) => `- **${s.provider}**: [${s.en.title}](${BASE_URL}en/skills/${s.id}/) (${s.en.duration}) — ${s.en.summary}`),
    '',
    '---',
    `You receive this weekly digest by voluntary subscription to the Global AI Observatory (${BASE_URL}en/). Unsubscribe anytime in one click.`,
    '',
  ].join('\n');
}

export function renderNewsletterEmailHtml(edition, lang = 'es') {
  const es = lang === 'es';
  const t = edition.totals;
  const webUrl = `${BASE_URL}${es ? 'boletin/' : 'en/newsletter/'}`;
  const rssUrl = `${BASE_URL}${es ? 'boletin/feed.xml' : 'en/newsletter/feed.xml'}`;
  const exploreUrl = `${BASE_URL}${es ? '?view=countries' : 'en/?view=countries'}`;
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(es ? `Pulso Semanal · Observatorio de IA (${edition.edition_date})` : `Weekly Pulse · AI Observatory (${edition.edition_date})`)}</title>
</head>
<body style="margin:0;padding:24px 12px;background:#f4f7fd;color:#14243a;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;line-height:1.6;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:640px;margin:0 auto;background:#ffffff;border:1px solid #d7e2f2;border-radius:14px;overflow:hidden;">
    <tr>
      <td style="padding:28px 32px;background:#14243a;color:#ffffff;">
        <p style="margin:0 0 8px;font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:#93c5fd;">${esc(es ? 'PULSO SEMANAL · OBSERVATORIO GLOBAL DE IA' : 'WEEKLY PULSE · GLOBAL AI OBSERVATORY')}</p>
        <h1 style="margin:0 0 8px;font-size:24px;line-height:1.25;">${esc(es ? 'Evidencia abierta en educación, empresa y competencias' : 'Open evidence across education, business and skills')}</h1>
        <p style="margin:0;font-size:13px;color:#cbd5e1;">${esc(es ? 'Edición' : 'Edition')} · ${esc(edition.edition_date)} · <a href="${webUrl}" style="color:#93c5fd;">${esc(es ? 'Leer en la web' : 'Read on the web')}</a></p>
      </td>
    </tr>
    <tr>
      <td style="padding:26px 32px;">
        <h2 style="margin:0 0 12px;font-size:18px;color:#14243a;">${esc(es ? '1. Tres señales de evidencia abierta' : '1. Three signals from open evidence')}</h2>
        <ul style="margin:0 0 22px;padding-left:18px;">
          <li style="margin-bottom:8px;"><strong>${esc(es ? 'Cobertura global:' : 'Global coverage:')}</strong> ${t.countries} ${esc(es ? 'países y economías' : 'countries and economies')} · ${t.observations} ${esc(es ? 'observaciones' : 'observations')} (${t.active_sources}/${t.healthy_sources} ${esc(es ? 'fuentes activas, corte' : 'active sources, cut-off')} ${esc(edition.snapshot_cut_off)}).</li>
          <li style="margin-bottom:8px;"><strong>${esc(es ? 'Brecha educación–empresa:' : 'Education–business gap:')}</strong> <a href="${exploreUrl}" style="color:#1d4ed8;">${esc(es ? 'Explorar Expediente 360° por país' : 'Explore 360° country dossiers')}</a>.</li>
          <li><strong>${esc(es ? 'Biblioteca y Skills:' : 'Library and Skills:')}</strong> ${t.library_items} ${esc(es ? 'obras curadas' : 'curated works')} · ${t.skills_items} ${esc(es ? 'cursos gratuitos verificados' : 'verified free courses')}.</li>
        </ul>

        <h2 style="margin:0 0 12px;font-size:18px;color:#14243a;">${esc(es ? '2. Titulares recientes de fuentes oficiales' : '2. Recent headlines from official sources')}</h2>
        <ul style="margin:0 0 22px;padding-left:18px;">
          ${edition.news.map((n) => `<li style="margin-bottom:8px;"><strong>${esc(n.source)}</strong> (${esc(n.published_at)}): <a href="${esc(n.url)}" style="color:#1d4ed8;">${esc(n.title)}</a></li>`).join('\n          ')}
        </ul>

        <h2 style="margin:0 0 12px;font-size:18px;color:#14243a;">${esc(es ? '3. Novedades destacadas en la Biblioteca' : '3. Highlighted Library additions')}</h2>
        <ul style="margin:0 0 22px;padding-left:18px;">
          ${edition.library_highlights.map((item) => `<li style="margin-bottom:8px;"><strong>${esc(item.organization)}</strong> (${esc(item.year ?? (es ? 's. f.' : 'n.d.'))}): <a href="${BASE_URL}${es ? 'biblioteca/' : 'en/library/'}${esc(item.id)}/" style="color:#1d4ed8;">${esc(item[lang].title)}</a></li>`).join('\n          ')}
        </ul>

        <h2 style="margin:0 0 12px;font-size:18px;color:#14243a;">${esc(es ? '4. Formación abierta destacada en Skills' : '4. Featured open learning in Skills')}</h2>
        <ul style="margin:0 0 20px;padding-left:18px;">
          ${edition.featured_skills.map((s) => `<li style="margin-bottom:8px;"><strong>${esc(s.provider)}</strong>: <a href="${BASE_URL}${es ? 'skills/' : 'en/skills/'}${esc(s.id)}/" style="color:#1d4ed8;">${esc(s[lang].title)}</a> — ${esc(s[lang].summary)}</li>`).join('\n          ')}
        </ul>

        <p style="margin:24px 0 0;padding-top:16px;border-top:1px solid #d7e2f2;font-size:12px;color:#52637a;">
          ${esc(es ? 'Edición preparada desde datos públicos verificados, sin cookies ni seguimiento. Feed RSS:' : 'Edition compiled from verified public data, without cookies or tracking. RSS feed:')} <a href="${rssUrl}" style="color:#1d4ed8;">${esc(rssUrl)}</a>.
          ${esc(es ? 'Cancela tu suscripción en un clic desde tu proveedor de correo si recibes este envío por suscripción.' : 'Unsubscribe in one click via your mail provider if you receive this digest by subscription.')}
        </p>
      </td>
    </tr>
  </table>
</body>
</html>
`;
}

export function renderNewsletterBilingualMarkdown(edition) {
  const esPart = renderNewsletterMarkdown(edition, 'es').trim();
  const enPart = renderNewsletterMarkdown(edition, 'en').trim();
  return [
    `# Pulso Semanal / Weekly Pulse · Observatorio Global de IA (${edition.edition_date})`,
    '',
    `Edición bilingüe (Español / English) · Web ES: ${BASE_URL}boletin/ · Web EN: ${BASE_URL}en/newsletter/`,
    '',
    '---',
    '',
    esPart,
    '',
    '---',
    '',
    enPart,
    '',
  ].join('\n');
}

export function renderNewsletterBilingualHtml(edition) {
  const t = edition.totals;
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Pulso Semanal / Weekly Pulse · Observatorio Global de IA (${esc(edition.edition_date)})</title>
</head>
<body style="margin:0;padding:24px 12px;background:#f4f7fd;color:#14243a;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;line-height:1.6;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:640px;margin:0 auto;background:#ffffff;border:1px solid #d7e2f2;border-radius:14px;overflow:hidden;">
    <tr>
      <td style="padding:28px 32px;background:#14243a;color:#ffffff;">
        <p style="margin:0 0 8px;font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:#93c5fd;">PULSO SEMANAL / WEEKLY PULSE · OBSERVATORIO GLOBAL DE IA</p>
        <h1 style="margin:0 0 8px;font-size:24px;line-height:1.25;">Evidencia abierta en IA · Educación, empresa y competencias</h1>
        <p style="margin:0;font-size:13px;color:#cbd5e1;">Edición bilingüe · ${esc(edition.edition_date)} · <a href="${BASE_URL}boletin/" style="color:#93c5fd;">Leer en español</a> · <a href="${BASE_URL}en/newsletter/" style="color:#93c5fd;">Read in English</a></p>
      </td>
    </tr>
    <tr>
      <td style="padding:26px 32px;">
        <p style="margin:0 0 10px;font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:#1d4ed8;">ESPAÑOL</p>
        <h2 style="margin:0 0 12px;font-size:18px;color:#14243a;">1. Señales de evidencia abierta</h2>
        <ul style="margin:0 0 18px;padding-left:18px;">
          <li style="margin-bottom:6px;"><strong>Cobertura global:</strong> ${t.countries} países y economías · ${t.observations} observaciones (${t.active_sources}/${t.healthy_sources} fuentes activas, corte ${esc(edition.snapshot_cut_off)}).</li>
          <li style="margin-bottom:6px;"><strong>Biblioteca y Skills:</strong> ${t.library_items} obras curadas · ${t.skills_items} cursos gratuitos verificados.</li>
        </ul>
        <h3 style="margin:0 0 8px;font-size:15px;color:#14243a;">Titulares oficiales</h3>
        <ul style="margin:0 0 18px;padding-left:18px;">
          ${edition.news.map((n) => `<li style="margin-bottom:6px;"><strong>${esc(n.source)}</strong> (${esc(n.published_at)}): <a href="${esc(n.url)}" style="color:#1d4ed8;">${esc(n.title)}</a></li>`).join('\n          ')}
        </ul>
        <h3 style="margin:0 0 8px;font-size:15px;color:#14243a;">Novedades en Biblioteca y Skills</h3>
        <ul style="margin:0 0 24px;padding-left:18px;">
          ${edition.library_highlights.map((item) => `<li style="margin-bottom:6px;"><strong>${esc(item.organization)}</strong> (${esc(item.year ?? 's. f.')}): <a href="${BASE_URL}biblioteca/${esc(item.id)}/" style="color:#1d4ed8;">${esc(item.es.title)}</a></li>`).join('\n          ')}
          ${edition.featured_skills.map((s) => `<li style="margin-bottom:6px;"><strong>${esc(s.provider)}</strong>: <a href="${BASE_URL}skills/${esc(s.id)}/" style="color:#1d4ed8;">${esc(s.es.title)}</a></li>`).join('\n          ')}
        </ul>

        <hr style="border:0;border-top:1px solid #d7e2f2;margin:24px 0;">

        <p style="margin:0 0 10px;font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:#1d4ed8;">ENGLISH</p>
        <h2 style="margin:0 0 12px;font-size:18px;color:#14243a;">1. Open evidence signals</h2>
        <ul style="margin:0 0 18px;padding-left:18px;">
          <li style="margin-bottom:6px;"><strong>Global coverage:</strong> ${t.countries} countries &amp; economies · ${t.observations} observations (${t.active_sources}/${t.healthy_sources} active sources, cut-off ${esc(edition.snapshot_cut_off)}).</li>
          <li style="margin-bottom:6px;"><strong>Library &amp; Skills:</strong> ${t.library_items} curated works · ${t.skills_items} verified free courses.</li>
        </ul>
        <h3 style="margin:0 0 8px;font-size:15px;color:#14243a;">Recent library additions &amp; free courses</h3>
        <ul style="margin:0 0 22px;padding-left:18px;">
          ${edition.library_highlights.map((item) => `<li style="margin-bottom:6px;"><strong>${esc(item.organization)}</strong> (${esc(item.year ?? 'n.d.')}): <a href="${BASE_URL}en/library/${esc(item.id)}/" style="color:#1d4ed8;">${esc(item.en.title)}</a></li>`).join('\n          ')}
          ${edition.featured_skills.map((s) => `<li style="margin-bottom:6px;"><strong>${esc(s.provider)}</strong>: <a href="${BASE_URL}en/skills/${esc(s.id)}/" style="color:#1d4ed8;">${esc(s.en.title)}</a></li>`).join('\n          ')}
        </ul>

        <p style="margin:20px 0 0;padding-top:16px;border-top:1px solid #d7e2f2;font-size:12px;color:#52637a;">
          RSS ES: <a href="${BASE_URL}boletin/feed.xml" style="color:#1d4ed8;">feed.xml</a> · RSS EN: <a href="${BASE_URL}en/newsletter/feed.xml" style="color:#1d4ed8;">feed.xml</a> · Sin cookies ni seguimiento / Cookie-free &amp; open evidence.
        </p>
      </td>
    </tr>
  </table>
</body>
</html>
`;
}

export async function generateNewsletterDrafts({ write = true, dateTag } = {}) {
  const [snapshot, news, library, skills] = await Promise.all([
    readJson('data/processed/snapshot.json'),
    readJson('data/processed/news.json'),
    readJson('data/processed/library.json'),
    readJson('data/processed/skills.json'),
  ]);

  const edition = buildNewsletterEdition({
    snapshot,
    news,
    library,
    skills,
    dateTag: dateTag || new Date().toISOString().slice(0, 10),
  });
  const esBody = renderNewsletterMarkdown(edition, 'es');
  const enBody = renderNewsletterMarkdown(edition, 'en');
  const esHtml = renderNewsletterEmailHtml(edition, 'es');
  const enHtml = renderNewsletterEmailHtml(edition, 'en');
  const biBody = renderNewsletterBilingualMarkdown(edition);
  const biHtml = renderNewsletterBilingualHtml(edition);

  if (write) {
    await mkdir(join(root, 'reports'), { recursive: true });
    await Promise.all([
      writeFile(join(root, 'reports/newsletter-draft-es.md'), esBody, 'utf8'),
      writeFile(join(root, 'reports/newsletter-draft-en.md'), enBody, 'utf8'),
      writeFile(join(root, 'reports/newsletter-draft-es.html'), esHtml, 'utf8'),
      writeFile(join(root, 'reports/newsletter-draft-en.html'), enHtml, 'utf8'),
      writeFile(join(root, 'reports/newsletter-draft-bilingual.md'), biBody, 'utf8'),
      writeFile(join(root, 'reports/newsletter-draft-bilingual.html'), biHtml, 'utf8'),
      writeFile(join(root, 'data/processed/newsletter.json'), JSON.stringify(edition, null, 2) + '\n', 'utf8'),
    ]);
  }
  return {
    dateTag: edition.edition_date,
    esPath: 'reports/newsletter-draft-es.md',
    enPath: 'reports/newsletter-draft-en.md',
    esHtmlPath: 'reports/newsletter-draft-es.html',
    enHtmlPath: 'reports/newsletter-draft-en.html',
    bilingualPath: 'reports/newsletter-draft-bilingual.md',
    bilingualHtmlPath: 'reports/newsletter-draft-bilingual.html',
    jsonPath: 'data/processed/newsletter.json',
    newsCount: edition.news.length,
    skillsCount: edition.featured_skills.length,
    edition,
  };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const result = await generateNewsletterDrafts({ write: true });
  console.log(JSON.stringify({
    ok: true,
    dateTag: result.dateTag,
    esPath: result.esPath,
    enPath: result.enPath,
    esHtmlPath: result.esHtmlPath,
    enHtmlPath: result.enHtmlPath,
    bilingualPath: result.bilingualPath,
    bilingualHtmlPath: result.bilingualHtmlPath,
    jsonPath: result.jsonPath,
    newsCount: result.newsCount,
    skillsCount: result.skillsCount,
  }));
}
