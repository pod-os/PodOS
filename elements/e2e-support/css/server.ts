/**
 * Starts an in-memory Community Solid Server for component-level E2E tests.
 * Uses WebACL authorization, so tests can exercise real permission behavior.
 *
 * Resources only exist in memory and vanish when the process stops.
 *
 * The config is a copy of CSS's stock `memory-subdomains.json` with exactly
 * one change: `initialize-root.json` instead of `static-root.json`, so the
 * root container is created with an (empty) ACL that tests can PUT their own
 * root ACL over. With static-root there is no root ACL and everything 401s.
 */
import { AppRunner } from '@solid/community-server';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const configPath = path.join(path.dirname(fileURLToPath(import.meta.url)), 'memory-wac.json');
// The CSS package is hoisted to the repo root node_modules; components.js needs
// a real filesystem path there to resolve the css: config import prefixes.
const mainModulePath = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../node_modules');

let app: Awaited<ReturnType<AppRunner['create']>> | undefined;

export async function startSolidServer({ port = 4100 }: { port?: number } = {}): Promise<string> {
  app = await new AppRunner().create({
    loaderProperties: {
      mainModulePath,
    },
    config: configPath,
    shorthand: {
      port,
      rootFilePath: '/tmp', // unused by the memory storage, but required by the config
      loggingLevel: 'error',
      baseUrl: `http://localhost:${port}/`,
    },
  });
  await app.start();
  return `http://localhost:${port}/`;
}

export async function stopSolidServer(): Promise<void> {
  if (app) {
    await app.stop();
    app = undefined;
  }
}
