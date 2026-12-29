import { BrokenFile as BrokenFileData, PodOS } from '@pod-os/core';
import { Component, Event, h, Host, Method, Prop, State, Watch } from '@stencil/core';

import { BrokenFile } from '../broken-file/BrokenFile';
import { PodOsAware, PodOsEventEmitter, subscribePodOs } from '../events/PodOsAware';
import session from '../../store/session';
import { UnsafeHtmlFragmentProblem, sanitizeHtmlFragment } from './sanitizeHtmlFragment';

import '@shoelace-style/shoelace/dist/components/progress-bar/progress-bar.js';

type State =
  | { kind: 'loading' }
  | { kind: 'ready'; html: string }
  | { kind: 'broken'; file: BrokenFileData }
  | { kind: 'refused'; problem: UnsafeHtmlFragmentProblem }
  | { kind: 'error'; error: Error };

/**
 * Fetches the raw bytes of an HTML fragment with the authenticated session,
 * verifies their integrity if a hash is given, sanitizes the HTML and renders
 * it inside the page.
 */
@Component({
  tag: 'pos-html-fragment',
  shadow: false,
})
export class PosHtmlFragment implements PodOsAware {
  /**
   * URL of the HTML fragment to render.
   */
  @Prop() src: string;

  /**
   * Subresource Integrity metadata (e.g. `sha384-…`) the fetched fragment must match.
   */
  @Prop() integrity?: string;

  @State() os: PodOS;

  @State() private state: State = { kind: 'loading' };

  @Event({ eventName: 'pod-os:init' }) subscribePodOs: PodOsEventEmitter;

  componentWillLoad() {
    session.onChange('isLoggedIn', () => this.fetch());
    subscribePodOs(this);
  }

  receivePodOs = (os: PodOS) => {
    this.os = os;
  };

  @Watch('os')
  @Watch('src')
  @Watch('integrity')
  async load() {
    if (!this.os || !this.src) return;

    this.state = { kind: 'loading' };

    try {
      const init: RequestInit = { headers: { Accept: 'application/octet-stream' } };
      if (this.integrity) init.integrity = this.integrity;
      const file = await this.os.files().fetchFile(this.src, init);
      const blob = file.blob();
      if (!blob) {
        this.state = { kind: 'broken', file: file as BrokenFileData };
        return;
      }

      const result = sanitizeHtmlFragment(await blob.text());
      this.state = result.isOk() ? { kind: 'ready', html: result.value } : { kind: 'refused', problem: result.error };
    } catch (err) {
      this.state = { kind: 'error', error: err as Error };
    }
  }

  /**
   * Re-fetches the fragment from `src`.
   */
  @Method()
  async fetch() {
    await this.load();
  }

  render() {
    switch (this.state.kind) {
      case 'loading':
        return <sl-progress-bar indeterminate />;

      case 'broken':
        return <BrokenFile file={this.state.file} />;

      case 'refused':
        return (
          <details class="error">
            <summary title="Click to expand">⚠ Sorry, something went wrong</summary>
            <p>{this.state.problem.title}</p>
            <p>{this.state.problem.detail}</p>
            <p>
              You can try to open the fragment outside PodOS: <a href={this.src}>{this.src}</a>
            </p>
          </details>
        );

      case 'error':
        return (
          <details class="error">
            <summary title="Click to expand">⚠ Sorry, something went wrong</summary>
            <p>{this.state.error.message}</p>
            <p>
              You can try to open the fragment outside PodOS: <a href={this.src}>{this.src}</a>
            </p>
          </details>
        );

      case 'ready':
        return <Host innerHTML={this.state.html}></Host>;
    }
  }
}
