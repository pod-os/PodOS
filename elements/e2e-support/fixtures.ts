import { test as stencilTest } from '@stencil/playwright';
import { startSolidServer, stopSolidServer } from './css/server';

/**
 * Fixtures for component-level e2e tests:
 *
 * - `solidServer`: starts an in-memory Community Solid Server per worker
 *   process. Its storage is empty at first; tests deploy their own fixtures
 *   with the `pod` fixture. All state vanishes when the process stops.
 *
 * - `pod`: deploys fixtures to the in-memory pod and yields helpers to
 *   interact with it. By default, a root ACL grants public read/write, so
 *   tests can create and modify resources anonymously. Individual tests can
 *   restrict access with per-resource ACLs to test permission behavior
 *   (401/403, read-only).
 */
interface Pod {
  /** Upload a turtle fixture and return its URL */
  putTurtle(path: string, content: string): Promise<string>;
  /** Upload an HTML fixture and return its URL */
  putHtml(path: string, content: string): Promise<string>;
  /** Restrict a resource to read-only for everyone */
  makeReadOnly(path: string): Promise<void>;
}

interface TestFixtures {
  /** Deploys fixtures to the in-memory pod and yields helpers to interact with it */
  pod: Pod;
}

interface WorkerFixtures {
  /** Base URL of the worker's in-memory Solid server, e.g. `http://localhost:4100/` */
  solidServer: string;
}

export const test = stencilTest.extend<TestFixtures, WorkerFixtures>({
  solidServer: [
    async ({}, use, workerInfo) => {
      const port = 4100 + workerInfo.workerIndex;
      const baseUrl = await startSolidServer({ port });
      await use(baseUrl);
      await stopSolidServer();
    },
    { scope: 'worker' },
  ],

  pod: async ({ solidServer }, use) => {
    // grant everyone full access to the root container
    const rootAcl = `
@prefix acl: <http://www.w3.org/ns/auth/acl#> .
@prefix foaf: <http://xmlns.com/foaf/0.1/> .

<#public> a acl:Authorization ;
    acl:agentClass foaf:Agent ;
    acl:mode acl:Read, acl:Write, acl:Append, acl:Control ;
    acl:accessTo <./> ;
    acl:default <./> .
`;
    const response = await fetch(`${solidServer}.acl`, {
      method: 'PUT',
      headers: { 'content-type': 'text/turtle' },
      body: rootAcl,
    });
    if (!response.ok) {
      throw new Error(`Failed to deploy root ACL: ${response.status}`);
    }

    const pod: Pod = {
      /** Upload a turtle fixture and return its URL */
      async putTurtle(path: string, content: string) {
        const url = `${solidServer}${path}`;
        const response = await fetch(url, {
          method: 'PUT',
          headers: { 'content-type': 'text/turtle' },
          body: content,
        });
        if (!response.ok) {
          throw new Error(`Failed to deploy fixture ${path}: ${response.status}`);
        }
        return url;
      },

      /** Upload an HTML fixture and return its URL */
      async putHtml(path: string, content: string) {
        const url = `${solidServer}${path}`;
        const response = await fetch(url, {
          method: 'PUT',
          headers: { 'content-type': 'text/html' },
          body: content,
        });
        if (!response.ok) {
          throw new Error(`Failed to deploy fixture ${path}: ${response.status}`);
        }
        return url;
      },

      /** Restrict a resource to read-only for everyone */
      async makeReadOnly(path: string) {
        const acl = `
@prefix acl: <http://www.w3.org/ns/auth/acl#> .
@prefix foaf: <http://xmlns.com/foaf/0.1/> .

<#read> a acl:Authorization ;
    acl:agentClass foaf:Agent ;
    acl:mode acl:Read ;
    acl:accessTo <${solidServer}${path}> .
`;
        const response = await fetch(`${solidServer}${path}.acl`, {
          method: 'PUT',
          headers: { 'content-type': 'text/turtle' },
          body: acl,
        });
        if (!response.ok) {
          throw new Error(`Failed to deploy ACL for ${path}: ${response.status}`);
        }
      },
    };

    await use(pod);
  },
});
