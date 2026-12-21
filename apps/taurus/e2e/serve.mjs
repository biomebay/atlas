import { spawn } from 'node:child_process';
import process from 'node:process';

/**
 * Test server for Playwright: starts the api mock and `vike dev` with test env values, so
 * the run never talks to the real backend.
 */
const port = process.env.E2E_PORT ?? '3101';
const mockPort = process.env.MOCK_PORT ?? '4546';

const env = {
  ...process.env,
  VITE_API_URL: `http://127.0.0.1:${mockPort}`,
  PUBLIC_ENV__TG_NAME: 'biomebay',
  VITE_LANDING_URL: `http://127.0.0.1:${port}`,
  VITE_WIKI_URL: 'https://wiki.example.test',
  VITE_UMAMI_URL: 'https://umami.example.test',
  VITE_VOLUME_URL: 'https://volume.example.test',
  VITE_APP_URL: 'https://app.example.test',
  VITE_MAIN_DOMAIN: 'example.test',
  VITE_SUPPORT_EMAIL: 'support@example.test',
};

const children = [];

const mock = spawn('node', ['e2e/mock-backend.mjs'], { env, stdio: 'inherit' });
children.push(mock);

const app = spawn('pnpm', ['exec', 'vike', 'dev', '--port', port], { env, stdio: 'inherit' });
children.push(app);

const shutdown = (code = 0) => {
  for (const child of children) child.kill('SIGTERM');
  process.exit(code);
};

process.on('SIGTERM', () => shutdown(0));
process.on('SIGINT', () => shutdown(0));

app.on('exit', (code) => shutdown(code ?? 1));
