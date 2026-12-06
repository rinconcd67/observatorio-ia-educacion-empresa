# Operación del boletín semanal (Web + RSS + envío por correo)

El Observatorio publica automáticamente la edición semanal en formato web, HTML listo para correo, Markdown y feed RSS 2.0, **sin almacenar direcciones de correo ni datos personales en GitHub**.

## 1. Qué ya opera en vivo

- **Ediciones web en español e inglés:**
  - `https://rinconcd67.github.io/observatorio-ia-educacion-empresa/boletin/`
  - `https://rinconcd67.github.io/observatorio-ia-educacion-empresa/en/newsletter/`
- **Feeds RSS 2.0 en vivo:**
  - `https://rinconcd67.github.io/observatorio-ia-educacion-empresa/boletin/feed.xml`
  - `https://rinconcd67.github.io/observatorio-ia-educacion-empresa/en/newsletter/feed.xml`
- **Datos estructurados y plantillas semanales:**
  - `data/processed/newsletter.json` (y `_site/data/newsletter.json`)
  - `reports/newsletter-draft-es.md` y `reports/newsletter-draft-es.html`
  - `reports/newsletter-draft-en.md` y `reports/newsletter-draft-en.html`
- **Generación programada (`.github/workflows/weekly-newsletter.yml`):** todos los lunes (`15 10 * * 1` UTC) genera los borradores ES/EN en Markdown, HTML y JSON y los publica como artefacto de revisión humana (`weekly-newsletter-drafts`).

## 2. Cómo activar el envío automático por correo (sin correos en GitHub)

### Opción recomendada sin servidor propio: Buttondown (RSS-to-Email + API)
1. Crear cuenta en [Buttondown](https://buttondown.com/) y activar **Double Opt-In** (doble confirmación obligatoria) y baja en un clic.
2. En **Automation / RSS-to-Email**, conectar uno o ambos feeds RSS del Observatorio:
   - Español: `https://rinconcd67.github.io/observatorio-ia-educacion-empresa/boletin/feed.xml`
   - Inglés: `https://rinconcd67.github.io/observatorio-ia-educacion-empresa/en/newsletter/feed.xml`
3. Para activar el formulario del portal (`#newsletter-form`) sin exponer llaves privadas en GitHub Pages:
   - Desplegar un Cloudflare Worker proxy o formulario directo autorizado con CORS hacia tu endpoint HTTPS público de suscripción (que únicamente reenvía `{ email, interest, locale, consent: true }` con tu token en secreto de entorno del Worker, nunca en el repositorio).
   - Editar [`src/public/assets/newsletter-config.js`](../src/public/assets/newsletter-config.js) cambiando:
     ```js
     window.OBSERVATORY_NEWSLETTER_CONFIG = Object.freeze({
       enabled: true,
       provider: 'buttondown-worker',
       endpoint: 'https://tu-worker.ejemplo.workers.dev/subscribe',
       doubleOptIn: true,
     });
     ```

### Alternativa: Brevo (Sendinblue) o Cloudflare Worker
- Con **Brevo**: usar su campaña semanal importando el HTML de `reports/newsletter-draft-es.html` / `reports/newsletter-draft-en.html` (generado con estilos en línea listos para cliente de correo) y un Cloudflare Worker para `POST /subscribe` hacia la API de contactos de Brevo con DOI (`doubleOptInRedirectUrl`).
- Requisito invariable (`docs/PRIVACIDAD.md` y `test/impact-events.test.mjs`):
  - El endpoint debe usar `https://` sin credenciales embebidas.
  - `doubleOptIn` debe permanecer en `true`.
  - Nunca guardar listas de suscriptores ni secretos API dentro de este repositorio.
