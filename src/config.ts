/** Base URL of the Metagross API, without a trailing slash. */
export const API_URL = (
  import.meta.env.VITE_API_URL ?? 'http://localhost:3000'
).replace(/\/+$/, '');
