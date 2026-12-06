/* Public configuration for separated aggregate download/query events
 * and optional Cloudflare Web Analytics. No secrets or tokens belong here.
 * Keep eventsSiteCode separate from visits-config.js siteCode so pageview
 * totals remain strictly pageviews (docs/visits.md).
 */
window.OBSERVATORY_IMPACT_CONFIG = Object.freeze({
  enabled: false,
  eventsSiteCode: '',
  cloudflareToken: '',
});
