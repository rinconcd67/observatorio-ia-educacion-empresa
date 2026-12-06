/* Privacy-preserving download, library and academy consultation telemetry.
 * Contract: zero cookies, zero storage, no PII, separated from pageview TOTAL.json.
 */
(() => {
  'use strict';

  const ORIGIN = 'https://rinconcd67.github.io';
  const PREFIX = '/observatorio-ia-educacion-empresa/';
  const TIMEOUT_MS = 6000;
  const SITE_CODE_RE = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
  const CF_TOKEN_RE = /^[a-f0-9]{32}$/i;

  function sanitizeSegment(value) {
    return String(value || '')
      .toLowerCase()
      .replace(/[^a-z0-9._-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'item';
  }

  function classifyAnchor(href, currentOrigin = ORIGIN) {
    if (!href || typeof href !== 'string') return null;
    let url;
    try {
      url = new URL(href, currentOrigin + PREFIX);
    } catch {
      return null;
    }
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    const path = url.pathname.toLowerCase();

    if (url.origin === currentOrigin && path.startsWith(PREFIX.toLowerCase())) {
      const rel = path.slice(PREFIX.length);
      if (rel.endsWith('observations.csv')) return 'event/download/observations-csv';
      if (rel.endsWith('artifact.json')) return 'event/download/artifact-json';
      if (rel.endsWith('skills.json')) return 'event/download/skills-json';
      if (rel.endsWith('library.json')) return 'event/download/library-json';
      if (rel.startsWith('api/v1/')) return 'event/api/' + sanitizeSegment(rel.replace(/^api\/v1\//, '').replace(/\/index\.json$/, ''));
      if (/^(?:en\/)?(?:biblioteca|library)\/[a-z0-9-]+\/?$/.test(rel)) {
        const slug = rel.replace(/\/$/, '').split('/').pop();
        return 'event/library/' + sanitizeSegment(slug);
      }
      if (/^(?:en\/)?skills\/[a-z0-9-]+\/?$/.test(rel) && !rel.includes('/rutas/') && !rel.includes('/routes/')) {
        const slug = rel.replace(/\/$/, '').split('/').pop();
        return 'event/skill/' + sanitizeSegment(slug);
      }
      return null;
    }

    const host = url.hostname.toLowerCase();
    if (host === 'academy.claude.com' || host === 'academy.openai.com' || host === 'www.skills.google' || host === 'ai.google' || host === 'developers.google.com' || host === 'edu.google.com' || host === 'course.elementsofai.com') {
      return 'event/academy/' + sanitizeSegment(host);
    }
    return null;
  }

  function buildEventUrl(siteCode, eventPath) {
    if (!SITE_CODE_RE.test(siteCode || '') || !eventPath) return null;
    const url = new URL('/count', `https://${siteCode}.goatcounter.com`);
    url.searchParams.set('p', '/' + String(eventPath).replace(/^\/+/, ''));
    url.searchParams.set('e', 'true');
    url.searchParams.set('ns', 'true');
    return url.href;
  }

  globalThis.ObservatoryImpact = Object.freeze({
    classifyAnchor,
    buildEventUrl,
    sanitizeSegment,
  });

  if (typeof document !== 'object' || typeof location !== 'object') return;
  if (window.observatoryImpactStarted) return;
  window.observatoryImpactStarted = true;

  const config = window.OBSERVATORY_IMPACT_CONFIG;
  const locale = document.documentElement?.lang === 'en' ? 'en' : 'es';
  const say = (es, en) => (locale === 'es' ? es : en);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const showText = (selector, text) => all(selector).forEach(node => { node.textContent = text; });

  function privateOrAutomated() {
    return [navigator.doNotTrack, window.doNotTrack, navigator.msDoNotTrack].some(v => v === '1' || v === 'yes')
      || navigator.globalPrivacyControl === true
      || navigator.webdriver === true
      || /bot|crawler|spider|headless|preview|lighthouse/i.test(navigator.userAgent || '')
      || window.top !== window.self;
  }

  function parseCount(payload) {
    const count = payload?.count;
    if (typeof count !== 'string' || count.length > 32) throw new Error('Invalid counter');
    if (!/^(?:0|[1-9]\d*|[1-9]\d{0,2}([,. \u00a0\u202f])\d{3}(?:\1\d{3})*)$/.test(count)) throw new Error('Invalid counter');
    const value = Number(count.replace(/[, .\u00a0\u202f]/g, ''));
    if (!Number.isSafeInteger(value) || value < 0) throw new Error('Invalid counter');
    return new Intl.NumberFormat(locale).format(value);
  }

  function isProduction() {
    return location.origin === ORIGIN && location.pathname.startsWith(PREFIX);
  }

  function sendEvent(siteCode, eventPath) {
    const target = buildEventUrl(siteCode, eventPath);
    if (!target || typeof fetch !== 'function' || typeof AbortController !== 'function') return;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
    Promise.resolve().then(() => fetch(target, {
      method: 'POST',
      mode: 'no-cors',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      keepalive: true,
      signal: controller.signal,
    })).catch(() => {}).finally(() => clearTimeout(timeout));
  }

  async function refreshEventCounter(siteCode) {
    if (!SITE_CODE_RE.test(siteCode || '') || typeof fetch !== 'function' || typeof AbortController !== 'function') return;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const response = await fetch(`https://${siteCode}.goatcounter.com/counter/TOTAL.json`, {
        method: 'GET',
        mode: 'cors',
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        signal: controller.signal,
      });
      if (!response.ok) throw new Error('Unavailable');
      const body = await response.text();
      if (body.length > 2048) throw new Error('Invalid counter');
      showText('[data-impact-downloads]', parseCount(JSON.parse(body)));
      showText('[data-impact-status]', say('Descargas y salidas académicas · GoatCounter eventos.', 'Downloads and academic clicks · GoatCounter events.'));
    } catch {
      showText('[data-impact-downloads]', say('No disponible', 'Unavailable'));
      showText('[data-impact-status]', say('Canal de eventos temporalmente no disponible.', 'Events channel temporarily unavailable.'));
    } finally {
      clearTimeout(timeout);
    }
  }

  function start() {
    if (!config || config.enabled !== true) {
      showText('[data-impact-downloads]', '—');
      showText('[data-impact-status]', say('Canal de descargas en preparación (sin mezclar con páginas vistas).', 'Download channel pending activation (kept separate from pageviews).'));
      return;
    }
    if (!isProduction() || privateOrAutomated()) return;

    const eventsSiteCode = SITE_CODE_RE.test(config.eventsSiteCode || '') ? config.eventsSiteCode : '';
    if (eventsSiteCode) {
      document.addEventListener('click', event => {
        const anchor = event.target?.closest?.('a[href]');
        if (!anchor) return;
        const explicit = anchor.getAttribute('data-impact-event');
        const eventPath = explicit ? `event/${sanitizeSegment(explicit)}` : classifyAnchor(anchor.getAttribute('href'), location.origin);
        if (eventPath) sendEvent(eventsSiteCode, eventPath);
      });
      refreshEventCounter(eventsSiteCode);
    }

    if (CF_TOKEN_RE.test(config.cloudflareToken || '') && !document.querySelector('script[data-cf-beacon]')) {
      const beacon = document.createElement('script');
      beacon.defer = true;
      beacon.src = 'https://static.cloudflareinsights.com/beacon.min.js';
      beacon.setAttribute('data-cf-beacon', JSON.stringify({ token: config.cloudflareToken }));
      document.head?.appendChild(beacon);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
