import { WebIdProfile } from "./WebIdProfile";
import { Store } from "../Store";

/**
 * Gateway for profile-related operations on Solid Pods and the store.
 * @since 0.24.0
 */
export class ProfileGateway {
  private readonly store: Store;

  constructor(store: Store) {
    this.store = store;
  }

  /**
   * Fetches the profile for the given WebID and all linked documents
   * @since 0.24.0
   * @param webId The WebID to fetch the profile for
   * @returns {Promise<WebIdProfile>} The fetched profile
   */
  async fetchProfile(webId: string): Promise<WebIdProfile> {
    await this.store.fetch(webId);
    const profile: WebIdProfile = this.store.get(webId).assume(WebIdProfile);
    const preferences = profile.getPreferencesFile();
    if (preferences) {
      try {
        await this.store.fetch(preferences);
      } catch (error) {
        console.warn(`Failed to fetch preferences file ${preferences}:`, error);
      }
    }
    const publicTypeIndex = profile.getPublicTypeIndex();
    const privateTypeIndex = profile.getPrivateTypeIndex();
    const toolIndex = profile.getToolIndex();
    await this.store.fetchAll(
      [privateTypeIndex, publicTypeIndex, toolIndex].filter(
        (it) => it !== undefined,
      ),
    );
    return profile;
  }
}
