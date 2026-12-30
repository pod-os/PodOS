import { Thing } from "../thing";
import { Store } from "../Store";
import { WebIdProfile } from "../profile";
import { ToolIndex } from "../tool-index/ToolIndex";

import { OpenWithApp } from "./types";
import { APPS } from "./apps";

const appRegistrations: { [key: string]: OpenWithApp[] } = {
  "http://www.w3.org/ns/ldp#Container": [APPS.SOLID_FILE_MANAGER],
  "http://schema.org/Recipe": [APPS.UMAI],
  "https://schema.org/Recipe": [APPS.UMAI],
  "http://www.w3.org/2007/ont/link#RDFDocument": [APPS.DOKIELI_GRAPH],
  "http://www.w3.org/ns/iana/media-types/text/html#Resource": [APPS.DOKIELI],
  "http://www.w3.org/2006/vcard/ns#AddressBook": [APPS.POD_OS_CONTACTS],
};

/**
 * Returns a list of apps that can be used to open a resource
 * @param thing - The thing to open
 * @param store - The store containing the user's profile and tool index
 * @param webId - The WebID of the current user
 */
export function proposeAppsFor(
  thing: Thing,
  store?: Store,
  webId?: string,
): OpenWithApp[] {
  const apps = [APPS.DATA_BROWSER, APPS.PENNY];
  const appsForType = thing
    .types()
    .flatMap((it) => appRegistrations[it.uri])
    .filter((it) => it !== undefined);
  const builtInApps = [...apps, ...appsForType];

  if (!store || !webId) {
    return builtInApps;
  }

  const profile = store.get(webId).assume(WebIdProfile);
  const toolIndexUri = profile.getToolIndex();
  if (!toolIndexUri) {
    return builtInApps;
  }

  const toolIndex = store.get(toolIndexUri).assume(ToolIndex);
  return [...builtInApps, ...toolIndex.proposeAppsFor(thing).apps];
}
