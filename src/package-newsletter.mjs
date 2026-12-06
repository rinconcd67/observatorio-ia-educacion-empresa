import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, posix } from 'node:path';
import { buildNewsletterEdition, renderNewsletterEmailHtml } from './generate-newsletter.mjs';

const esc = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const rel = (from, to) => (posix.relative(from, to) || '.') + (to.endsWith('/') ? '/' : '');

function escapeCdata(html) {
  return String(html).replaceAll(']]>', ']]]]><![CDATA[>');
}

export function renderRssFeed(edition, lang, base) {
  const es = lang === 'es';
  const pageUrl = `${base}${es ? 'boletin/' : 'en/newsletter/'}`;
  const feedUrl = `${base}${es ? 'boletin/feed.xml' : 'en/newsletter/feed.xml'}`;
  const title = es
    ? 'Pulso Semanal · Observatorio Global de IA en Educación y Empresa'
    : 'Weekly Pulse · Global AI Observatory for Education and Business';
  const description = es
    ? 'Edición semanal con señales verificadas, titulares oficiales, novedades de biblioteca y formación gratuita en IA.'
    : 'Weekly digest with verified signals, official headlines, library additions and free AI learning opportunities.';
  const pubDate = new Date(`${edition.edition_date}T10:15:00Z`).toUTCString();
  const itemHtml = renderNewsletterEmailHtml(edition, lang);

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${esc(title)}</title>
    <link>${esc(pageUrl)}</link>
    <atom:link href="${esc(feedUrl)}" rel="self" type="application/rss+xml"/>
    <description>${esc(description)}</description>
    <language>${es ? 'es' : 'en'}</language>
    <lastBuildDate>${esc(pubDate)}</lastBuildDate>
    <generator>observatorio-ia-educacion-empresa</generator>
    <item>
      <title>${esc(es ? `Pulso Semanal (${edition.edition_date})` : `Weekly Pulse (${edition.edition_date})`)}</title>
      <link>${esc(pageUrl)}</link>
      <guid isPermaLink="false">${esc(`${edition.issue_id}-${lang}`)}</guid>
      <pubDate>${esc(pubDate)}</pubDate>
      <description><![CDATA[${escapeCdata(itemHtml)}]]></description>
    </item>
  </channel>
</rss>
`;
}

export async function packageNewsletter({ root, base, save }) {
  const [snapshot, news, library, skills, newsletterConfig] = await Promise.all([
    readFile(join(root, 'data/processed/snapshot.json'), 'utf8').then(JSON.parse),
    readFile(join(root, 'data/processed/news.json'), 'utf8').then(JSON.parse),
    readFile(join(root, 'data/processed/library.json'), 'utf8').then(JSON.parse),
    readFile(join(root, 'data/processed/skills.json'), 'utf8').then(JSON.parse),
    readFile(join(root, 'src/public/assets/newsletter-config.js'), 'utf8'),
  ]);

  const edition = buildNewsletterEdition({ snapshot, news, library, skills });
  await mkdir(join(root, '_site/data'), { recursive: true });
  await writeFile(join(root, '_site/data/newsletter.json'), JSON.stringify(edition, null, 2) + '\n', 'utf8');

  const css = `
.pulse-wrap{max-width:1040px;margin:0 auto;padding:8px 0 36px}
.pulse-hero{display:grid;grid-template-columns:1.2fr .8fr;gap:24px;padding:28px;border:1px solid #d4e0f2;border-radius:16px;background:linear-gradient(135deg,#f8fbff 0%,#eef4ff 100%);margin-bottom:28px}
.pulse-hero h1{margin:6px 0 12px;font-size:clamp(28px,3.3vw,40px);line-height:1.15}
.pulse-meta{display:flex;flex-wrap:wrap;gap:10px;margin-top:14px;font-size:13px;color:#475569}
.pulse-pill{display:inline-block;padding:4px 10px;border-radius:999px;background:#fff;border:1px solid #cbd5e1;font-weight:600;color:#1e293b}
.pulse-rss-box{padding:20px;border-radius:12px;background:#fff;border:1px solid #c8d9f4;align-self:start}
.pulse-rss-box h2{margin:0 0 8px;font-size:18px}
.pulse-rss-box p{font-size:14px;color:#475569;margin:0 0 12px}
.pulse-feed-url{display:block;padding:9px 11px;border-radius:8px;background:#f8fafc;border:1px solid #cbd5e1;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;word-break:break-all;margin-bottom:12px;color:#0f172a}
.pulse-actions{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
.pulse-btn{display:inline-flex;align-items:center;gap:6px;padding:9px 15px;border-radius:8px;border:0;background:#1d4ed8;color:#fff;font-weight:650;font-size:13px;text-decoration:none;cursor:pointer}
.pulse-btn:hover{background:#1644b8;color:#fff}
.pulse-btn-sec{display:inline-flex;align-items:center;padding:8px 13px;border-radius:8px;border:1px solid #93c5fd;background:#fff;color:#1d4ed8;font-weight:650;font-size:13px;text-decoration:none;cursor:pointer}
.pulse-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;margin:16px 0 28px}
.pulse-stat{padding:18px;border-radius:12px;border:1px solid #e2e8f0;background:#fff}
.pulse-stat strong{display:block;font-size:24px;color:#1d4ed8;margin-bottom:4px}
.pulse-section{margin:28px 0;padding-top:20px;border-top:1px solid #e2e8f0}
.pulse-list{display:grid;gap:12px;padding:0;list-style:none;margin:14px 0 0}
.pulse-list li{padding:14px 16px;border:1px solid #e2e8f0;border-radius:10px;background:#fff}
.pulse-list small{display:block;color:#64748b;margin-bottom:4px}
.pulse-note{margin-top:24px;padding:16px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0;font-size:13px;color:#475569}
@media(max-width:860px){.pulse-hero,.pulse-grid{grid-template-columns:1fr}}
`;

  for (const lang of ['es', 'en']) {
    const es = lang === 'es';
    const other = es ? 'en' : 'es';
    const pagePath = es ? 'boletin/' : 'en/newsletter/';
    const altPath = es ? 'en/newsletter/' : 'boletin/';
    const feedRel = 'feed.xml';
    const feedCanonical = base + pagePath + feedRel;
    const libRoot = es ? 'biblioteca/' : 'en/library/';
    const skillsRoot = es ? 'skills/' : 'en/skills/';
    const homeRoot = es ? '' : 'en/';
    const t = edition.totals;
    const title = es ? 'Pulso Semanal · Boletín del Observatorio' : 'Weekly Pulse · Observatory Newsletter';
    const description = es
      ? `Edición abierta del ${edition.edition_date}: señales verificadas en ${t.countries} países, titulares oficiales, novedades de la Biblioteca y cursos gratuitos.`
      : `Open edition (${edition.edition_date}): verified signals across ${t.countries} countries, official headlines, Library additions and free AI learning.`;

    const body = `<style>${css}</style>
<div class="pulse-wrap">
  <div class="breadcrumb"><a href="${rel(pagePath, homeRoot)}">${es ? 'Observatorio' : 'Observatory'}</a> / ${es ? 'Boletín semanal' : 'Weekly newsletter'}</div>
  <section class="pulse-hero">
    <div>
      <p class="eyebrow">${es ? 'PULSO SEMANAL · EDICIÓN ABIERTA' : 'WEEKLY PULSE · OPEN EDITION'}</p>
      <h1>${es ? 'Evidencia abierta en educación, empresa y competencias' : 'Open evidence across education, business and skills'}</h1>
      <p class="deck">${esc(description)}</p>
      <div class="pulse-meta">
        <span class="pulse-pill">${es ? 'Edición' : 'Edition'}: ${esc(edition.edition_date)}</span>
        <span class="pulse-pill">${es ? 'Corte de datos' : 'Data cut-off'}: ${esc(edition.snapshot_cut_off)}</span>
        <span class="pulse-pill">${es ? 'Sin cookies · Sin seguimiento' : 'Cookie-free · No tracking'}</span>
      </div>
    </div>
    <aside class="pulse-rss-box">
      <h2>${es ? 'Suscripción abierta vía RSS' : 'Open RSS subscription'}</h2>
      <p>${es ? 'Sigue cada edición semanal en tu lector RSS o conecta este feed directo a tu proveedor de correo (p. ej. Buttondown o Brevo RSS-to-Email) sin guardar correos en GitHub.' : 'Follow each weekly edition in any RSS reader or connect this feed to your mail provider (e.g. Buttondown or Brevo RSS-to-Email) without storing emails on GitHub.'}</p>
      <code class="pulse-feed-url" id="pulse-feed-url">${esc(feedCanonical)}</code>
      <div class="pulse-actions">
        <a class="pulse-btn" href="${feedRel}">${es ? 'Abrir feed RSS 2.0' : 'Open RSS 2.0 feed'} ↗</a>
        <button class="pulse-btn-sec" type="button" id="copy-rss-btn">${es ? 'Copiar URL RSS' : 'Copy RSS URL'}</button>
        <a class="pulse-btn-sec" href="${rel(pagePath, 'data/newsletter.json')}">JSON</a>
      </div>
      <p id="copy-rss-status" role="status" aria-live="polite" style="margin-top:8px;font-size:12px;"></p>
    </aside>
  </section>

  <section>
    <h2>${es ? '1. Tres señales de evidencia abierta' : '1. Three signals from open evidence'}</h2>
    <div class="pulse-grid">
      <article class="pulse-stat">
        <strong>${t.countries} ${es ? 'países' : 'countries'}</strong>
        <p>${t.observations} ${es ? 'observaciones normalizadas' : 'normalised observations'} (${t.active_sources}/${t.healthy_sources} ${es ? 'fuentes activas' : 'active sources'}).</p>
        <a href="${rel(pagePath, homeRoot)}?view=countries">${es ? 'Abrir Expediente 360°' : 'Open 360° dossier'} →</a>
      </article>
      <article class="pulse-stat">
        <strong>${t.library_items} ${es ? 'obras' : 'works'}</strong>
        <p>${es ? 'Biblioteca curada bilingüe con reseñas y enlaces oficiales verificados.' : 'Bilingual curated library with editorial summaries and verified official links.'}</p>
        <a href="${rel(pagePath, libRoot)}">${es ? 'Explorar Biblioteca' : 'Explore Library'} →</a>
      </article>
      <article class="pulse-stat">
        <strong>${t.skills_items} ${es ? 'cursos' : 'courses'}</strong>
        <p>${es ? 'Rutas de formación gratuita oficial de Helsinki, Anthropic, Google y OpenAI.' : 'Free official learning paths from Helsinki, Anthropic, Google and OpenAI.'}</p>
        <a href="${rel(pagePath, skillsRoot)}">${es ? 'Explorar Skills' : 'Explore Skills'} →</a>
      </article>
    </div>
  </section>

  <section class="pulse-section">
    <h2>${es ? '2. Titulares recientes de fuentes oficiales' : '2. Recent headlines from official sources'}</h2>
    <ul class="pulse-list">
      ${edition.news.map((n) => `<li><small>${esc(n.source)} · ${esc(n.published_at)}</small><a href="${esc(n.url)}" target="_blank" rel="noopener noreferrer">${esc(n.title)} ↗</a></li>`).join('\n      ')}
    </ul>
  </section>

  <section class="pulse-section">
    <h2>${es ? '3. Novedades recientes en la Biblioteca' : '3. Recent additions to the Library'}</h2>
    <ul class="pulse-list">
      ${edition.library_highlights.map((item) => `<li><small>${esc(item.organization)} · ${esc(item.year ?? (es ? 's. f.' : 'n.d.'))}${item.added_date ? ` · ${es ? 'Incorporado' : 'Added'} ${esc(item.added_date)}` : ''}</small><a href="${rel(pagePath, libRoot + item.id + '/')}"><strong>${esc(item[lang].title)}</strong></a><p style="margin:6px 0 0;font-size:14px;color:#475569;">${esc(item[lang].summary)}</p></li>`).join('\n      ')}
    </ul>
  </section>

  <section class="pulse-section">
    <h2>${es ? '4. Formación abierta destacada en Skills' : '4. Featured free learning in Skills'}</h2>
    <ul class="pulse-list">
      ${edition.featured_skills.map((s) => `<li><small>${esc(s.provider)} · ${esc(s[lang].duration)}</small><a href="${rel(pagePath, skillsRoot + s.id + '/')}"><strong>${esc(s[lang].title)}</strong></a><p style="margin:6px 0 0;font-size:14px;color:#475569;">${esc(s[lang].summary)}</p></li>`).join('\n      ')}
    </ul>
  </section>

  <section class="pulse-section" id="pulse-email-bridge">
    <h2>${es ? 'Suscripción por correo electrónico' : 'Email subscription'}</h2>
    <div id="pulse-email-status"></div>
  </section>

  <p class="pulse-note">${es ? 'Transparencia editorial: edición generada automáticamente cada lunes desde los datos verificados del Observatorio (sin almacenamiento de correos en GitHub). Si se conecta un servicio externo en newsletter-config.js, las altas exigen doble confirmación por correo y baja en un clic.' : 'Editorial transparency: weekly edition generated automatically every Monday from verified Observatory datasets (no emails stored on GitHub). When an external mail provider is linked in newsletter-config.js, sign-ups enforce double opt-in and one-click unsubscribe.'}</p>
</div>
<script>${newsletterConfig}
(() => {
  const btn = document.getElementById('copy-rss-btn');
  const status = document.getElementById('copy-rss-status');
  const feedUrl = document.getElementById('pulse-feed-url')?.textContent || '';
  if (btn && navigator.clipboard) {
    btn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(feedUrl);
        status.textContent = ${JSON.stringify(es ? 'URL RSS copiada al portapapeles.' : 'RSS URL copied to clipboard.')};
      } catch {
        status.textContent = ${JSON.stringify(es ? 'Selecciona y copia el enlace superior.' : 'Select and copy the feed URL above.')};
      }
    });
  }
  const box = document.getElementById('pulse-email-status');
  const cfg = window.OBSERVATORY_NEWSLETTER_CONFIG || {};
  const ok = cfg.enabled === true && typeof cfg.endpoint === 'string' && cfg.endpoint.startsWith('https://');
  const publicPage = typeof cfg.publicPage === 'string' && cfg.publicPage.startsWith('https://') ? cfg.publicPage : '';
  if (box) {
    if (ok) {
      box.innerHTML = '<p>' + ${JSON.stringify(es ? 'El envío semanal por correo está activo desde la portada del Observatorio.' : 'Weekly email sign-up is active on the Observatory homepage.')} + ' <a href="${rel(pagePath, homeRoot)}#newsletter">' + ${JSON.stringify(es ? 'Ir al formulario de suscripción' : 'Go to sign-up form')} + ' →</a></p>';
    } else if (publicPage) {
      box.innerHTML = '<p>' + ${JSON.stringify(es ? 'La suscripción gratuita por correo se gestiona en la página oficial de Buttondown del Observatorio (envío bilingüe semanal con doble confirmación por correo y baja en un clic; nunca guardamos correos en GitHub).' : 'Free weekly email sign-up is hosted on the Observatory official Buttondown page (bilingual weekly digest with double opt-in and one-click unsubscribe; emails are never stored on GitHub).')} + '</p><p class="pulse-actions" style="margin-top:12px;"><a class="pulse-btn" href="' + publicPage + '" target="_blank" rel="noopener noreferrer">' + ${JSON.stringify(es ? 'Suscribirme por correo (Buttondown) ↗' : 'Subscribe by email (Buttondown) ↗')} + '</a></p>';
    } else {
      box.innerHTML = '<p>' + ${JSON.stringify(es ? 'El envío automatizado por correo se activa al conectar un endpoint HTTPS externo (Buttondown, Brevo o Cloudflare Worker) en newsletter-config.js. Mientras tanto, esta edición web y el feed RSS 2.0 se actualizan con cada compilación semanal.' : 'Automated email delivery activates once an external HTTPS provider endpoint (Buttondown, Brevo or Cloudflare Worker) is configured in newsletter-config.js. Meanwhile, this web edition and the RSS 2.0 feed update on every weekly build.')} + '</p>';
    }
  }
})();
</script>`;

    await save(pagePath, altPath, lang, title, description, body, {
      '@type': 'WebPage',
      name: title,
      description,
      inLanguage: lang,
      dateModified: edition.edition_date,
      url: base + pagePath,
    });

    await mkdir(join(root, '_site', pagePath), { recursive: true });
    await writeFile(join(root, '_site', pagePath, feedRel), renderRssFeed(edition, lang, base), 'utf8');
  }

  return { pages: 2, feeds: 2, editionDate: edition.edition_date };
}
