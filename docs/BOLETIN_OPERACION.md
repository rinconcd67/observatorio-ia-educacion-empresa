# Operación del boletín semanal (Buttondown gratuito + Web + RSS)

El Observatorio opera con un flujo semanal gratuito (`$0/mes`) que publica la edición web bilingüe y los feeds RSS 2.0 automáticamente, mientras gestiona altas y envíos por correo en **Buttondown** (`https://buttondown.com/rinconcd67`), **sin almacenar direcciones de correo ni datos personales en GitHub**.

## 1. Qué opera en vivo

- **Página pública de suscripción (Double Opt-In activo):**
  - `https://buttondown.com/rinconcd67`
- **Ediciones web en español e inglés:**
  - `https://rinconcd67.github.io/observatorio-ia-educacion-empresa/boletin/`
  - `https://rinconcd67.github.io/observatorio-ia-educacion-empresa/en/newsletter/`
- **Feeds RSS 2.0 en vivo:**
  - `https://rinconcd67.github.io/observatorio-ia-educacion-empresa/boletin/feed.xml`
  - `https://rinconcd67.github.io/observatorio-ia-educacion-empresa/en/newsletter/feed.xml`
- **Borradores semanales listos para envío bilingüe o por idioma:**
  - `reports/newsletter-draft-bilingual.html` y `reports/newsletter-draft-bilingual.md` (edición única ES+EN recomendada para el plan gratuito de Buttondown)
  - `reports/newsletter-draft-es.{md,html}` y `reports/newsletter-draft-en.{md,html}`
  - `data/processed/newsletter.json`

## 2. Flujo semanal operativo ($0/mes en Buttondown)

1. Cada lunes (`.github/workflows/weekly-newsletter.yml` a las `10:15 UTC` o manualmente con `npm run newsletter:draft`), el sistema genera `reports/newsletter-draft-bilingual.html` y `reports/newsletter-draft-bilingual.md` junto con las versiones separadas ES/EN.
2. El editor revisa el borrador en pantalla (`Human Approval Gate`), entra a `https://buttondown.com/emails`, pega el contenido de `reports/newsletter-draft-bilingual.html` (o `.md`) y envía la edición única bilingüe a la lista.
3. Las altas se realizan directamente en `https://buttondown.com/rinconcd67` (enlazado desde la portada del Observatorio y `/boletin/`) con **doble confirmación por correo** y **baja en un clic**.

## 3. Escalado futuro (cuando haya patrocinio o presupuesto)

- **Opción Buttondown Basic ($9/mes) o Standard ($29/mes):** habilita **RSS-to-Email** directo conectando `.../boletin/feed.xml` y `.../en/newsletter/feed.xml`, y **Tags** (`es` / `en` / `interest`).
- **Opción proxy HTTPS (Cloudflare Worker):** permite activar `enabled: true` y `endpoint: 'https://...'` en [`src/public/assets/newsletter-config.js`](../src/public/assets/newsletter-config.js) manteniendo las llaves API fuera de GitHub.
- Requisito invariable (`docs/PRIVACIDAD.md` y `test/impact-events.test.mjs`): `doubleOptIn` debe permanecer en `true` y nunca se guardan listas de suscriptores ni secretos en este repositorio.
