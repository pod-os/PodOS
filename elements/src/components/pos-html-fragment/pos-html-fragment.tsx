import { BrokenFile as BrokenFileData, PodOS } from '@pod-os/core';
import { Component, Event, h, Host, Method, Prop, State, Watch } from '@stencil/core';

import { BrokenFile } from '../broken-file/BrokenFile';
import { PodOsAware, PodOsEventEmitter, subscribePodOs } from '../events/PodOsAware';
import session from '../../store/session';
import { UnsafeHtmlFragmentProblem, sanitizeHtmlFragment } from './sanitizeHtmlFragment';

import '@shoelace-style/shoelace/dist/components/progress-bar/progress-bar.js';

@Component({
  tag: 'pos-html-fragment',
  shadow: false,
})
export class PosHtmlFragment implements PodOsAware {
  @Prop() src: string;

  @State() os: PodOS;

  @State() private html?: string;

  @State() private brokenFile?: BrokenFileData;

  @State() private unsafeFragment?: UnsafeHtmlFragmentProblem;

  @State() private loading: boolean = true;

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
  async load() {
    if (!this.os || !this.src) return;

    this.loading = true;
    try {
      const file = await this.os.files().fetchFile(this.src);
      const blob = file.blob();
      if (blob) {
        const result = sanitizeHtmlFragment(await blob.text());
        if (result.isOk()) {
          this.html = result.value;
        } else {
          this.unsafeFragment = result.error;
        }
      } else {
        this.brokenFile = file as BrokenFileData;
      }
    } finally {
      this.loading = false;
    }
  }

  @Method()
  async fetch() {
    await this.load();
  }

  render() {
    if (this.loading) {
      return <sl-progress-bar indeterminate />;
    }

    if (this.brokenFile) {
      return <BrokenFile file={this.brokenFile} />;
    }

    if (this.unsafeFragment) {
      return (
        <details class="error">
          <summary title="Click to expand">⚠ Sorry, something went wrong</summary>
          <p>{this.unsafeFragment.title}</p>
          <p>{this.unsafeFragment.detail}</p>
          <p>
            You can try to open the fragment outside PodOS: <a href={this.src}>{this.src}</a>
          </p>
        </details>
      );
    }

    return <Host innerHTML={this.html}></Host>;
  }
}
