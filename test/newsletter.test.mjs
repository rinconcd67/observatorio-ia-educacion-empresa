import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import {
  buildNewsletterEdition,
  generateNewsletterDrafts,
} from "../src/generate-newsletter.mjs";
import { renderRssFeed } from "../src/package-newsletter.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

test("buildNewsletterEdition produce edicion con lecturas recientes y Claude Code 101", async () => {
  const [snapshot, news, library, skills] = await Promise.all([
    readFile(join(root, "data/processed/snapshot.json"), "utf8").then(JSON.parse),
    readFile(join(root, "data/processed/news.json"), "utf8").then(JSON.parse),
    readFile(join(root, "data/processed/library.json"), "utf8").then(JSON.parse),
    readFile(join(root, "data/processed/skills.json"), "utf8").then(JSON.parse),
  ]);

  const edition = buildNewsletterEdition({ snapshot, news, library, skills });
  assert.ok(edition.edition_date);
  assert.equal(edition.totals.library_items, library.items.length);
  assert.equal(edition.totals.skills_items, skills.items.length);
  assert.equal(edition.featured_skills.length, 3);
  assert.equal(edition.featured_skills[0].id, "anthropic-claude-code-101");
  const newest = [...library.items].sort((a, b) => (b.added_date || "").localeCompare(a.added_date || ""))[0];
  assert.equal(
    edition.library_highlights[0].id,
    newest.id,
    "Debe priorizar la incorporación más reciente de la Biblioteca"
  );
});

test("renderRssFeed genera XML RSS 2.0 valido con enlaces canonicos", async () => {
  const [snapshot, news, library, skills] = await Promise.all([
    readFile(join(root, "data/processed/snapshot.json"), "utf8").then(JSON.parse),
    readFile(join(root, "data/processed/news.json"), "utf8").then(JSON.parse),
    readFile(join(root, "data/processed/library.json"), "utf8").then(JSON.parse),
    readFile(join(root, "data/processed/skills.json"), "utf8").then(JSON.parse),
  ]);
  const edition = buildNewsletterEdition({ snapshot, news, library, skills });
  const base = "https://rinconcd67.github.io/observatorio-ia-educacion-empresa/";

  const xmlEs = renderRssFeed(edition, "es", base);
  assert.match(xmlEs, /^<\?xml version="1\.0" encoding="UTF-8"\?>/);
  assert.match(xmlEs, /<rss version="2\.0" xmlns:atom="http:\/\/www\.w3\.org\/2005\/Atom">/);
  assert.match(xmlEs, /<atom:link href="https:\/\/rinconcd67\.github\.io\/observatorio-ia-educacion-empresa\/boletin\/feed\.xml"/);
  assert.match(xmlEs, /anthropic-claude-code-101/);
  assert.match(xmlEs, new RegExp(edition.library_highlights[0].id));

  const xmlEn = renderRssFeed(edition, "en", base);
  assert.match(xmlEn, /<language>en<\/language>/);
  assert.match(xmlEn, /en\/newsletter\/feed\.xml/);
});

test("generateNewsletterDrafts genera borradores Markdown, HTML, bilingue y JSON", async () => {
  const result = await generateNewsletterDrafts({ write: true });
  assert.ok(result.dateTag);
  assert.ok(result.newsCount > 0);
  assert.equal(result.skillsCount, 3);
  for (const rel of [
    result.esPath,
    result.enPath,
    result.esHtmlPath,
    result.enHtmlPath,
    result.bilingualPath,
    result.bilingualHtmlPath,
    result.jsonPath,
  ]) {
    await access(join(root, rel));
  }
  const esHtml = await readFile(join(root, result.esHtmlPath), "utf8");
  assert.match(esHtml, /<!DOCTYPE html>/i);
  assert.match(esHtml, /Claude Code 101/);
  const biHtml = await readFile(join(root, result.bilingualHtmlPath), "utf8");
  assert.match(biHtml, /ESPAÑOL/);
  assert.match(biHtml, /ENGLISH/);
  assert.match(biHtml, /Claude Code 101/);
});

test("paquete _site publica ediciones web, feeds RSS bilingues y enlace Buttondown sin PII", async () => {
  const required = [
    "_site/boletin/index.html",
    "_site/en/newsletter/index.html",
    "_site/boletin/feed.xml",
    "_site/en/newsletter/feed.xml",
    "_site/data/newsletter.json",
  ];
  for (const rel of required) {
    await access(join(root, rel));
  }

  const esPage = await readFile(join(root, "_site/boletin/index.html"), "utf8");
  assert.match(esPage, /rel="canonical"/);
  assert.match(esPage, /hreflang="en"/);
  assert.match(esPage, /href="feed\.xml"/);
  assert.match(esPage, /boletin\/feed\.xml/);
  assert.match(esPage, /https:\/\/buttondown\.com\/rinconcd67/);
  assert.match(esPage, /Claude Code 101/);
  assert.doesNotMatch(esPage, /@gmail\.com|@hotmail\.com|subscribers_list/i);

  const enPage = await readFile(join(root, "_site/en/newsletter/index.html"), "utf8");
  assert.match(enPage, /rel="canonical"/);
  assert.match(enPage, /hreflang="es"/);
  assert.match(enPage, /href="feed\.xml"/);
  assert.match(enPage, /en\/newsletter\/feed\.xml/);

  const sitemap = await readFile(join(root, "_site/sitemap.xml"), "utf8");
  assert.match(sitemap, /\/boletin\//);
  assert.match(sitemap, /\/en\/newsletter\//);
});
