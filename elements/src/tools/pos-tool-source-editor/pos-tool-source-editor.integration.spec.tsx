import { describe, expect, h, it, render } from '@stencil/vitest';
import { server, turtleFile } from '../../test/msw';
import { getByShadowRole } from 'shadow-dom-testing-library';

describe('pos-tool-source-editor', () => {
  it('shows the source of a turtle file', async () => {
    // given a readable and writable turtle file on a pod
    server.use(turtleFile('https://pod.test/public/file.ttl', `<> <https://schema.org/name> "Test Data" .`));

    // when a page renders a pos-tool-source-editor for that resource
    const page = await render(
      <pos-app>
        <pos-resource uri="https://pod.test/public/file.ttl">
          <pos-tool-source-editor></pos-tool-source-editor>
        </pos-resource>
      </pos-app>,
    );

    // then a textbox contains the raw turtle source
    const textbox = getByShadowRole(page.root, 'textbox');
    expect(textbox).toHaveTextContent('<> <https://schema.org/name> "Test Data" .');
  });
});
