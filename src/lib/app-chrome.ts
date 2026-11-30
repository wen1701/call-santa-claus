/** Static at install/launch time: iOS does not reliably re-read this style in a call. */
export const iosAppMeta = [
  { name: 'apple-mobile-web-app-capable', content: 'yes' },
  { name: 'apple-mobile-web-app-title', content: 'Call Santa' },
  { name: 'apple-mobile-web-app-status-bar-style', content: 'black-translucent' },
  { name: 'format-detection', content: 'telephone=no' },
];
