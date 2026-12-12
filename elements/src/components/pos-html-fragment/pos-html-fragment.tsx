import { BrokenFile as BrokenFileData, PodOS } from '@pod-os/core';
import { Component, Event, h, Host, Prop, State, Watch } from '@stencil/core';

import { BrokenFile } from '../broken-file/BrokenFile';
import { PodOsAware, PodOsEventEmitter, subscribePodOs } from '../events/PodOsAware';
import { sanitizeHtmlFragment } from './sanitizeHtmlFragment';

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

  @State() private loading: boolean = true;

  @Event({ eventName: 'pod-os:init' }) subscribePodOs: PodOsEventEmitter;

  componentWillLoad() {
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
        }
      } else {
        this.brokenFile = file as BrokenFileData;
      }
    } finally {
      this.loading = false;
    }
  }

  render() {
    if (this.loading) {
      return <sl-progress-bar indeterminate />;
    }

    if (this.brokenFile) {
      return <BrokenFile file={this.brokenFile} />;
    }

    return <Host innerHTML={this.html}></Host>;
  }
}
