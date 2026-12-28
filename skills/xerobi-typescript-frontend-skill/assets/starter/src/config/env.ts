/** Public values only. Everything read here is shipped to the browser. */
export const env = {
  appName: import.meta.env.VITE_APP_NAME ?? 'Xerobi app',
  isDev: import.meta.env.DEV,
}
