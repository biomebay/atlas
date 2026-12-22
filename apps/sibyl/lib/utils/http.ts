import ky from 'ky';

/** Shared ky client for Biomebay API requests. */
export const http = ky.create({
  timeout: 5000,
  retry: 0,
  headers: { 'user-agent': 'sibyl' },
});
