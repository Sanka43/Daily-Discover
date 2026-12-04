// Consent helpers (client-side). Stored in localStorage as 'granted' | 'denied'.
export const CONSENT_KEY = 'dd_consent';
const EU_UK_TZ = /^(Europe\/|Atlantic\/(Canary|Madeira|Azores|Faroe|Reykjavik))/;

/** Best-effort EU/UK/EEA detection via timezone. Unknown regions are treated as consent-required only in Europe. */
export function consentRequired(): boolean {
  try { return EU_UK_TZ.test(Intl.DateTimeFormat().resolvedOptions().timeZone || ''); } catch { return true; }
}
export function getConsent(): 'granted' | 'denied' | null {
  try { const v = localStorage.getItem(CONSENT_KEY); return v === 'granted' || v === 'denied' ? v : null; } catch { return null; }
}
/** True when ads may load: explicit grant, or no consent needed and not declined. */
export function hasConsent(): boolean {
  const c = getConsent();
  if (c) return c === 'granted';
  return !consentRequired();
}
export function setConsent(v: 'granted' | 'denied') {
  try { localStorage.setItem(CONSENT_KEY, v); } catch {}
  window.dispatchEvent(new CustomEvent('dd:consent-updated', { detail: { consent: v } }));
}
