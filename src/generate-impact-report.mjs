import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

async function readJson(relPath) {
  return JSON.parse(await readFile(join(root, relPath), 'utf8'));
}

async function fetchCounter(siteCode, start) {
  if (!siteCode) return null;
  const url = new URL(`/counter/TOTAL.json`, `https://${siteCode}.goatcounter.com`);
  if (start) url.searchParams.set('start', start);
  const res = await fetch(url.href, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function generateImpactReport({ offline = false, write = true } = {}) {
  const [snapshot, library, skills, sources, news] = await Promise.all([
    readJson('data/processed/snapshot.json'),
    readJson('data/processed/library.json'),
    readJson('data/processed/skills.json'),
    readJson('src/content/official-sources.json'),
    readJson('data/processed/news.json'),
  ]);

  const now = new Date();
  const dateTag = now.toISOString().slice(0, 10);
  const monthStart = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}-01`;

  let pageviewsTotal = 'No consultado (modo offline)';
  let pageviewsMonth = 'No consultado (modo offline)';
  if (!offline) {
    try {
      const [tot, mon] = await Promise.all([
        fetchCounter('observatorio-ia-rinconcd67'),
        fetchCounter('observatorio-ia-rinconcd67', monthStart),
      ]);
      pageviewsTotal = tot?.count ?? 'No disponible';
      pageviewsMonth = mon?.count ?? 'No disponible';
    } catch {
      pageviewsTotal = 'No disponible (sin acceso a red)';
      pageviewsMonth = 'No disponible (sin acceso a red)';
    }
  }

  const report = [
    `# Dossier de Uso, Cobertura e Impacto Institucional (${dateTag})`,
    '',
    '**Proyecto:** Observatorio Global de Inteligencia Artificial en Educación y Empresa',
    '**Investigador Principal:** César David Rincón Godoy (ORCID: `0009-0003-2112-3851` · DOI Zenodo: `10.5281/zenodo.24140002`)',
    '**URL pública:** https://rinconcd67.github.io/observatorio-ia-educacion-empresa/',
    '',
    '## 1. Cobertura y activos públicos auditables',
    '| Dimensión | Cifra verificada | Referencia |',
    '|---|---:|---|',
    `| Países y economías | ${snapshot.countries_count} | \`data/processed/snapshot.json\` |`,
    `| Observaciones estadísticas | ${snapshot.observations_count} | Corte ${String(snapshot.as_of_date).slice(0, 10)} |`,
    `| Fuentes oficiales activas/saludables | ${snapshot.active_sources_count}/${snapshot.healthy_sources_count} | Eurostat, OCDE, Banco Mundial, FMI, Oxford |`,
    `| Publicaciones curadas (Biblioteca ES/EN) | ${library.items.length} | Revisión ${library.reviewed_date} |`,
    `| Cursos gratuitos verificados (Skills ES/EN) | ${skills.items.length} | Anthropic, OpenAI, Google, Helsinki |`,
    `| Directorio global de recursos oficiales | ${sources.items.length} | Revisión ${sources.reviewed_date} |`,
    `| Titulares oficiales monitoreados | ${(news.items || []).length} | Última verificación ${String(news.checked_at).slice(0, 10)} |`,
    '',
    '## 2. Métricas de consulta y alcance (sin cookies ni PII)',
    '| Indicador | Valor observado | Alcance metodológico |',
    '|---|---|---|',
    `| Páginas vistas totales (desde 2026-11-02) | ${pageviewsTotal} | GoatCounter \`observatorio-ia-rinconcd67\` (cargas agregadas; no personas únicas) |`,
    `| Páginas vistas del mes UTC (desde ${monthStart}) | ${pageviewsMonth} | GoatCounter \`TOTAL.json?start=${monthStart}\` |`,
    '| Descargas de datasets y salidas académicas | Canal preparado en `impact-events.js` | Separado de páginas vistas para no contaminar `TOTAL` |',
    '| Visitantes únicos y países de audiencia | Pendiente de activación en `impact-config.js` | Cloudflare Web Analytics / sesiones efímeras sin cookies |',
    '',
    '## 3. Garantías de gobernanza para convenios y acreditación',
    '- **Trazabilidad SHA-256:** Cada `artifact.json` y `observations.csv` publicado expone su huella exacta en `status.json`.',
    '- **Privacidad verificable:** Cero cookies de seguimiento, respeto a `DNT` y `Global Privacy Control`, y separación estricta de correos del boletín respecto al repositorio público.',
    '- **Independencia editorial:** Los enlaces a Anthropic, OpenAI, Google, UNESCO, OCDE, CEPAL y Banco Mundial son referencias documentales abiertas sin patrocinio comercial.',
    '',
  ].join('\n');

  if (write) {
    await mkdir(join(root, 'reports'), { recursive: true });
    await writeFile(join(root, 'reports/impacto-institucional.md'), report, 'utf8');
  }
  return { dateTag, path: 'reports/impacto-institucional.md', pageviewsTotal, pageviewsMonth };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const offline = process.argv.includes('--offline');
  const result = await generateImpactReport({ offline, write: true });
  console.log(JSON.stringify({ ok: true, ...result }));
}
