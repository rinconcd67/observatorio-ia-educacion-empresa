/* Public configuration for the weekly newsletter subscription form.
 * Keep enabled: false until a CORS-compatible HTTPS API proxy (with double
 * opt-in and one-click unsubscribe) is connected. While enabled is false,
 * production uses publicPage (Buttondown Free hosted Double Opt-In sign-up).
 * Never store subscriber emails or API keys in GitHub.
 */
window.OBSERVATORY_NEWSLETTER_CONFIG = Object.freeze({
  enabled: false,
  provider: 'buttondown',
  endpoint: '',
  publicPage: 'https://buttondown.com/rinconcd67',
  doubleOptIn: true,
});
