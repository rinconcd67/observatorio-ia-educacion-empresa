import { mkdir, readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { readJson, writeText } from "./lib/io.mjs";
import { renderPortalFallback } from "./lib/portal-fallback.mjs";
import { buildNewsletterEdition } from "./generate-newsletter.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const templateDirectory = join(root, "src", "dashboard");
const dashboardDirectory = join(root, "dashboard");

function safeJson(value) {
  return JSON.stringify(value).replaceAll("<", "\\u003c");
}

function translateTextNodes(shell, translations) {
  return shell.replace(/>([^<>]+)</g, (match, content) => {
    const trimmed = content.trim();
    if (!trimmed || /^__[A-Z0-9_]+__$/.test(trimmed) || trimmed.includes("__OBSERVATORY_")) return match;
    const translated = translations[trimmed];
    if (translated === undefined) {
      throw new Error(`Falta traducción estática para: ${trimmed}`);
    }
    return `>${content.replace(trimmed, translated)}<`;
  });
}

function translateAttributes(shell, locale) {
  const attributes = locale === "en" ? {
    "Observatorio Global de IA": "Global AI Observatory",
    "Abrir navegación": "Open navigation",
    "Vistas del observatorio": "Observatory views",
    "Mapa mundial por indicador": "World map by indicator",
    "País o región": "Country or region",
  } : {};
  return shell.replace(/\b(aria-label|title|placeholder|alt)="([^"]+)"/g, (match, name, value) => {
    return `${name}="${attributes[value] ?? value}"`;
  });
}

function structuredData(locale, version) {
  const spanish = locale.htmlLang === "es";
  const baseUrl = "https://rinconcd67.github.io/observatorio-ia-educacion-empresa/";
  const authorObj = {
    "@type": "Person",
    name: "César David Rincón Godoy",
    identifier: "https://orcid.org/0009-0003-2112-3851",
    url: "https://scholar.google.com/citations?user=jwtoI84AAAAJ",
    affiliation: { "@type": "CollegeOrUniversity", name: "Broward International University" },
  };
  return {
    "@context": "https://schema.org",
    "@type": ["WebApplication", "Dataset"],
    name: locale.pageTitle,
    description: locale.metaDescription,
    url: locale.canonical,
    applicationCategory: "EducationalApplication",
    operatingSystem: "Web",
    inLanguage: locale.htmlLang,
    version,
    license: "https://creativecommons.org/licenses/by/4.0/",
    author: authorObj,
    creator: authorObj,
    publisher: authorObj,
    temporalCoverage: "2000/2026",
    spatialCoverage: "Global (218 countries and economies)",
    keywords: spanish
      ? ["Inteligencia artificial", "Educación", "Empresa", "Gobernanza", "América Latina", "Stanford HAI", "OCDE", "CEPAL"]
      : ["Artificial intelligence", "Education", "Business", "Governance", "Latin America", "Stanford HAI", "OECD", "ECLAC"],
    about: spanish
      ? ["Inteligencia artificial", "Educación", "Empresa", "Gobernanza"]
      : ["Artificial intelligence", "Education", "Business", "Governance"],
    isAccessibleForFree: true,
    distribution: [
      { "@type": "DataDownload", encodingFormat: "text/csv", contentUrl: `${baseUrl}data/observations.csv` },
      { "@type": "DataDownload", encodingFormat: "application/json", contentUrl: `${baseUrl}data/artifact.json` },
      { "@type": "DataDownload", encodingFormat: "application/json", contentUrl: `${baseUrl}data/cepal-context.json` },
      { "@type": "DataDownload", encodingFormat: "application/json", contentUrl: `${baseUrl}data/cima-context.json` },
      { "@type": "DataDownload", encodingFormat: "application/json", contentUrl: `${baseUrl}data/education-finance.json` },
      { "@type": "DataDownload", encodingFormat: "application/json", contentUrl: `${baseUrl}data/education-evidence.json` },
      { "@type": "DataDownload", encodingFormat: "application/json", contentUrl: `${baseUrl}data/national-ai-strategies.json` },
      { "@type": "DataDownload", encodingFormat: "application/json", contentUrl: `${baseUrl}data/ai-risk-taxonomy.json` },
      { "@type": "DataDownload", encodingFormat: "application/json", contentUrl: `${baseUrl}api/v1/index.json` },
    ],
  };
}

function renderLocale(shell, css, javascript, artifact, geojson, i18n, localeName, version, officialSources, statisticalReview) {
  const locale = i18n[localeName];
  const runtimeI18n = Object.fromEntries(
    Object.entries(i18n).map(([name, configuration]) => [name, { ...configuration, static: undefined }]),
  );
  const localizedShell = localeName === "en"
    ? translateAttributes(translateTextNodes(shell, locale.static), localeName)
    : shell;
  const baseUrl = "https://rinconcd67.github.io/observatorio-ia-educacion-empresa/";
  return localizedShell
    .replace("__OBSERVATORY_PORTAL_FALLBACK__", () => renderPortalFallback(localeName, officialSources))
    .replaceAll("__LIBRARY_PATH__", localeName === "es" ? "biblioteca/" : "library/")
    .replaceAll("__TOPICS_PATH__", localeName === "es" ? "temas/" : "topics/")
    .replaceAll("__SKILLS_PATH__", localeName === "es" ? "skills/" : "skills/")
    .replaceAll("__SKIP_LABEL__", localeName === "es" ? "Saltar al contenido" : "Skip to content")
    .replaceAll("__PACKAGE_VERSION__", version)
    .replaceAll("__HTML_LANG__", locale.htmlLang)
    .replaceAll("__PAGE_TITLE__", locale.pageTitle)
    .replaceAll("__META_DESCRIPTION__", locale.metaDescription)
    .replaceAll("__CANONICAL_URL__", locale.canonical)
    .replaceAll("__OG_LOCALE__", locale.ogLocale)
    .replaceAll("__OG_DESCRIPTION__", locale.ogDescription)
    .replaceAll("__OG_IMAGE__", locale.ogImage)
    .replaceAll("__OG_IMAGE_ALT__", locale.ogImageAlt)
    .replaceAll("__ASSET_PREFIX__", locale.assetPrefix)
    .replaceAll("__MANIFEST__", locale.manifest)
    .replaceAll("__LANGUAGE_SWITCH_PATH__", locale.languageSwitchPath)
    .replaceAll("__LANGUAGE_SWITCH_TEXT__", locale.languageSwitchText)
    .replaceAll("__LANGUAGE_SWITCH_LABEL__", locale.languageSwitchLabel)
    .replaceAll("__AUTHORS_FILE__", locale.authorsFile)
    .replaceAll("__PRIVACY_FILE__", locale.privacyFile)
    .replaceAll("__DATA_POLICY_FILE__", locale.dataPolicyFile)
    .replace("__STRUCTURED_DATA__", safeJson(structuredData(locale, version)))
    .replace("__OBSERVATORY_STATISTICAL_REVIEW__", renderStatisticalReview(statisticalReview, artifact.snapshot.generatedAt, localeName))
    .replace("__OBSERVATORY_CSS__", css)
    .replace("__OBSERVATORY_DATA__", safeJson(artifact))
    .replace("__OBSERVATORY_GEOJSON__", safeJson(geojson))
    .replace("__OBSERVATORY_I18N__", safeJson(runtimeI18n))
    .replaceAll("__OBSERVATORY_LOCALE__", localeName)
    .replace("__OBSERVATORY_JS__", javascript);
}

function renderStatisticalReview(review, dataCut, localeName) {
  if (review.snapshot_generated_at !== dataCut || !/^\d{4}-\d{2}-\d{2}$/.test(review.checked_on)) return "";
  const checked = new Date(review.checked_on + "T12:00:00Z");
  const cut = new Date(dataCut);
  if (!Number.isFinite(checked.getTime()) || !Number.isFinite(cut.getTime())
      || checked.toISOString().slice(0, 10) !== review.checked_on || checked < cut) return "";
  const formatter = new Intl.DateTimeFormat(localeName === "en" ? "en-GB" : "es-ES", {
    day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
  });
  const message = localeName === "en"
    ? `Checked on ${formatter.format(checked)}: the series checked were unchanged. Data cut-off: ${formatter.format(cut)}.`
    : `Verificado el ${formatter.format(checked)}: las series consultadas no cambiaron. Corte de los datos: ${formatter.format(cut)}.`;
  return `<p class="period-context" id="statistical-review">${message}</p>`;
}

async function packageDashboard() {
  const [shell, css, javascript, artifact, geojson, i18n, packageDefinition, library, skills] = await Promise.all([
    readFile(join(templateDirectory, "shell.html"), "utf8"),
    readFile(join(templateDirectory, "app.css"), "utf8"),
    readFile(join(templateDirectory, "app.js"), "utf8"),
    readJson(join(root, "dashboard", "artifact.json")),
    readJson(join(root, "data", "reference", "world.geo.json")),
    readJson(join(templateDirectory, "i18n.json")),
    readJson(join(root, "package.json")),
    readJson(join(root, "data", "processed", "library.json")),
    readJson(join(root, "data", "processed", "skills.json")),
  ]);

  if (artifact.manifest.version !== 4 || artifact.snapshot.version !== 4) {
    throw new Error("El contrato analítico no corresponde a la versión esperada.");
  }
  if (geojson.features.length < 170) {
    throw new Error("La geometría mundial contiene menos de 170 países.");
  }

  const news = await readJson(join(root, "data", "processed", "news.json"));
  news.editorial_items = (await readJson(join(root, "data/processed/editorial-news.json"))).items;
  const baseline = await readJson(join(root, "data", "baselines", "published-snapshot.json"));
  const current = await readJson(join(root, "data", "processed", "snapshot.json"));
  const statisticalReview = await readJson(join(root, "src/content/statistical-review.json"));
  const key = (r) => [r.source_id, r.metric_id, r.iso3, r.year].join("|");
  const oldRows = new Map(baseline.observations.map(r => [key(r), r.value]));
  const newRows = new Map(current.observations.map(r => [key(r), r.value]));
  const change = {
    added: [...newRows].filter(([k]) => !oldRows.has(k)).length,
    removed: [...oldRows].filter(([k]) => !newRows.has(k)).length,
    changed: [...newRows].filter(([k,v]) => oldRows.has(k) && oldRows.get(k) !== v).length,
    baseline: baseline.generated_at,
  };
  const visitsConfig = await readFile(join(root, "src/public/assets/visits-config.js"), "utf8");
  const visits = await readFile(join(root, "src/public/assets/visits.js"), "utf8");
  const impactConfig = await readFile(join(root, "src/public/assets/impact-config.js"), "utf8");
  const impactEvents = await readFile(join(root, "src/public/assets/impact-events.js"), "utf8");
  const newsletterConfig = await readFile(join(root, "src/public/assets/newsletter-config.js"), "utf8");
  const discoveryCore = await readFile(join(templateDirectory, "discovery-core.js"), "utf8");
  const discovery = await readFile(join(templateDirectory, "discovery.js"), "utf8");
  const discoveryCss = await readFile(join(templateDirectory, "discovery.css"), "utf8");
  const officialSources = await readJson(join(root, "src/content/official-sources.json"));
  const nationalStrategies = await readJson(join(root, "src/content/national-ai-strategies.json"));
  const riskTaxonomy = await readJson(join(root, "src/content/ai-risk-taxonomy.json"));
  const portal = await readFile(join(templateDirectory, "portal.js"), "utf8");
  const educationEvidence = await readJson(join(root, "data/processed/education-evidence.json"));
  const educationJs = await readFile(join(templateDirectory, "education-evidence.js"), "utf8");
  const cima = await readJson(join(root, "data/processed/cima-context.json"));
  const cimaJs = await readFile(join(templateDirectory, "cima-context.js"), "utf8");
  const finance = await readJson(join(root, "data/processed/education-finance.json"));
  const financeJs = await readFile(join(templateDirectory, "education-finance.js"), "utf8");
  const cepal = await readJson(join(root, "data/processed/cepal-context.json"));
  const cepalJs = await readFile(join(templateDirectory, "cepal-context.js"), "utf8");
  const stanfordScholarJs = await readFile(join(templateDirectory, "stanford-scholar.js"), "utf8");
  const editorialFreshness = {
    news_checked_at: news.checked_at,
    library_reviewed_date: library.reviewed_date,
  };
  const newsletterEdition = buildNewsletterEdition({ snapshot: current, news, library, skills });
  const runtime = [
    "window.OBSERVATORY_NEWSLETTER=" + safeJson(newsletterEdition) + ";",
    "window.OBSERVATORY_NEWS=" + safeJson(news) + ";",
    "window.OBSERVATORY_CHANGES=" + safeJson(change) + ";",
    "window.OBSERVATORY_EDITORIAL_FRESHNESS=" + safeJson(editorialFreshness) + ";",
    "window.OBSERVATORY_LIBRARY=" + safeJson(library) + ";",
    "window.OBSERVATORY_SKILLS=" + safeJson(skills) + ";",
    "window.OBSERVATORY_EDUCATION_EVIDENCE=" + safeJson(educationEvidence) + ";",
    "window.OBSERVATORY_CIMA=" + safeJson({ ...cima, source_runs: undefined }) + ";",
    "window.OBSERVATORY_FINANCE=" + safeJson({ ...finance, source_runs: undefined }) + ";",
    "window.OBSERVATORY_CEPAL=" + safeJson({ ...cepal, source_runs: undefined }) + ";",
    "window.OBSERVATORY_OFFICIAL_SOURCES=" + safeJson(officialSources) + ";",
    "window.OBSERVATORY_NATIONAL_STRATEGIES=" + safeJson(nationalStrategies) + ";",
    "window.OBSERVATORY_RISK_TAXONOMY=" + safeJson(riskTaxonomy) + ";",
    javascript,
    portal,
    educationJs,
    cimaJs,
    financeJs,
    cepalJs,
    stanfordScholarJs,
    discoveryCore,
    newsletterConfig,
    discovery,
    visitsConfig,
    visits,
    impactConfig,
    impactEvents,
  ].join("\n");
  const outputs = {};
  for (const localeName of ["es", "en"]) {
    const outputPath = join(dashboardDirectory, i18n[localeName].output);
    const html = renderLocale(shell, css + "\n" + discoveryCss, runtime, artifact, geojson, i18n, localeName, packageDefinition.version, officialSources, statisticalReview);
    await mkdir(dirname(outputPath), { recursive: true });
    await writeText(outputPath, html);
    outputs[localeName] = { path: outputPath, bytes: Buffer.byteLength(html) };
  }
  return {
    outputs,
    countries: artifact.snapshot.datasets.country_profile.length,
    regions: artifact.snapshot.datasets.regional_summary.length,
    views: 8,
    locales: 2,
  };
}

packageDashboard()
  .then((result) => console.log(JSON.stringify({ ok: true, ...result })))
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
