/* Public configuration for the weekly newsletter subscription form.
 * Keep enabled: false until an external provider (Buttondown, Brevo, MailerLite
 * or Cloudflare Worker HTTPS endpoint) with double opt-in and one-click
 * unsubscribe is connected. Never store subscriber emails in GitHub.
 */
window.OBSERVATORY_NEWSLETTER_CONFIG = Object.freeze({
  enabled: false,
  provider: '',
  endpoint: '',
  doubleOptIn: true,
});
