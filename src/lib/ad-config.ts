// Adsterra configuration. All values come from PUBLIC_ADSTERRA_* env vars (paste from the
// Adsterra dashboard). Empty strings keep the site safe: slots render as reserved placeholders.
const env = import.meta.env;

export interface AdConfig {
  /** Native Banner: full invoke script URL, e.g. https://pl123.example.com/abcd1234/invoke.js */
  native: { scriptUrl: string; containerId: string };
  /** Banner 300x250: the 32-char zone key from the Adsterra banner code */
  banner300x250: { key: string; host: string };
  /** Social Bar: full script URL from the dashboard */
  socialBar: { scriptUrl: string };
}

export const adConfig: AdConfig = {
  native: {
    scriptUrl: env.PUBLIC_ADSTERRA_NATIVE_SCRIPT ?? '',
    containerId: env.PUBLIC_ADSTERRA_NATIVE_CONTAINER ?? '',
  },
  banner300x250: {
    key: env.PUBLIC_ADSTERRA_BANNER_300X250 ?? '',
    host: env.PUBLIC_ADSTERRA_BANNER_HOST || 'www.highperformanceformat.com',
  },
  socialBar: { scriptUrl: env.PUBLIC_ADSTERRA_SOCIALBAR ?? '' },
};

const isHttps = (u: string) => /^https:\/\/[\w.-]+\/[\w./-]+\.js$/i.test(u);

export const adsEnabled = {
  native: isHttps(adConfig.native.scriptUrl) && /^[\w-]+$/.test(adConfig.native.containerId),
  banner300x250: /^[a-f0-9]{32}$/i.test(adConfig.banner300x250.key),
  socialBar: isHttps(adConfig.socialBar.scriptUrl),
};
