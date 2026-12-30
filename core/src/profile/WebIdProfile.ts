import { sym } from "rdflib";
import { Thing } from "../thing";
import { Store } from "../Store";
import { ProfileQuery } from "@solid-data-modules/rdflib-utils";
import { tools } from "../namespaces";

/**
 * Allows finding things related to the WebID and their profile document
 */
export class WebIdProfile extends Thing {
  private readonly profileQuery: ProfileQuery;
  readonly webId: string;

  constructor(webId: string, store: Store, editable: boolean = false) {
    super(webId, store, editable);
    this.webId = webId;
    this.profileQuery = this.store.profileQuery(this.webId);
  }

  /**
   * Returns the URI of the preferences document
   */
  getPreferencesFile() {
    return this.profileQuery.queryPreferencesFile()?.value;
  }

  /**
   * Returns the URI of the public type index document
   * @since 0.24.0
   */
  getPublicTypeIndex() {
    return this.profileQuery.queryPublicTypeIndex()?.value;
  }

  /**
   * Returns the URI of the private type index document
   * @since 0.24.0
   */
  getPrivateTypeIndex() {
    const preferences = this.profileQuery.queryPreferencesFile();
    if (!preferences) return undefined;
    const query = this.store.preferencesQuery(this.webId, preferences);
    return query.queryPrivateTypeIndex()?.value;
  }

  /**
   * Returns the URI of the tool index document
   */
  getToolIndex(): string | undefined {
    const profileToolIndex = this.store.each(
      sym(this.webId),
      tools("toolIndex"),
      undefined,
      sym(this.webId).doc(),
    )[0];
    if (profileToolIndex) {
      return profileToolIndex.value;
    }

    const preferences = this.getPreferencesFile();
    if (!preferences) {
      return undefined;
    }
    return this.store.each(
      sym(this.webId),
      tools("toolIndex"),
      undefined,
      sym(preferences),
    )[0]?.value;
  }

  /**
   * Returns the URIs of the private label indexes
   */
  getPrivateLabelIndexes(): string[] {
    const profileNodes = this.store.each(
      sym(this.webId),
      sym("http://www.w3.org/ns/solid/terms#privateLabelIndex"),
      undefined,
      sym(this.webId).doc(),
    );

    const preferences = this.getPreferencesFile();
    if (preferences) {
      const preferencesNodes = this.store.each(
        sym(this.webId),
        sym("http://www.w3.org/ns/solid/terms#privateLabelIndex"),
        undefined,
        sym(preferences),
      );
      return [...profileNodes, ...preferencesNodes].map((it) => it.value);
    } else {
      return profileNodes.map((it) => it.value);
    }
  }
}
