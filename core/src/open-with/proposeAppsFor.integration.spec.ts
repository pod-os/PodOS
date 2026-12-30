import { describe, expect, it, vi } from "vitest";
import { Store } from "../Store";
import { PodOsSession } from "../authentication";
import { ProfileGateway } from "../profile";
import { mockTurtleDocument } from "../test-support";
import { proposeAppsFor } from "./proposeAppsFor";

describe("proposeAppsFor", () => {
  it("proposes apps from the user's tool index", async () => {
    // given an authenticated session
    const fetchMock = vi.fn();
    const session = {
      authenticatedFetch: fetchMock,
    } as unknown as PodOsSession;
    const store = new Store(session);
    const webId = "https://alice.test/profile/card#me";
    const resourceUri = "https://alice.test/tasks/task-1";

    // and alice's profile, preferences, tool index and a task resource
    mockTurtleDocument(
      fetchMock,
      "https://alice.test/profile/card",
      `<https://alice.test/profile/card#me> <http://www.w3.org/ns/pim/space#preferencesFile> <https://alice.test/settings/prefs.ttl> .`,
    );
    mockTurtleDocument(
      fetchMock,
      "https://alice.test/settings/prefs.ttl",
      `<https://alice.test/profile/card#me> <https://pod-os.org/vocab/tools#toolIndex> <https://alice.test/settings/tool-index.ttl> .`,
    );
    mockTurtleDocument(
      fetchMock,
      "https://alice.test/settings/tool-index.ttl",
      `
      @prefix ac: <https://www.w3.org/ns/ac#> .
      @prefix hydra: <http://www.w3.org/ns/hydra/core#> .
      @prefix odrl: <http://www.w3.org/ns/odrl/2/> .
      @prefix schema: <https://schema.org/> .
      @prefix tools: <https://pod-os.org/vocab/tools#> .
      @prefix wf: <http://www.w3.org/2005/01/wf/flow#> .

      <> a tools:ToolIndex ;
        tools:registration <#issues-app> .

      <#issues-app> a tools:AppRegistration ;
        schema:name "Issues" ;
        ac:capability <#issues-app-task> .

      <#issues-app-task> a ac:Capability ;
        ac:action odrl:display ;
        ac:resourceType wf:Task ;
        ac:invocation <#issues-app-task-inv> .

      <#issues-app-task-inv> a ac:UriTemplateInvocation ;
        hydra:template "https://issues.example/index.html?uri={uri}" ;
        hydra:mapping [
          hydra:variable "uri" ;
          hydra:property ac:open
        ] .
      `,
    );
    mockTurtleDocument(
      fetchMock,
      resourceUri,
      `<https://alice.test/tasks/task-1> a <http://www.w3.org/2005/01/wf/flow#Task> .`,
    );

    // and the profile and task resource are loaded
    await new ProfileGateway(store).fetchProfile(webId);
    await store.fetch(resourceUri);

    // when proposing apps for the task
    const apps = proposeAppsFor(store.get(resourceUri), store, webId);

    // then the registered Issues app is proposed alongside the built-ins
    expect(apps.map((it) => it.name)).toEqual(
      expect.arrayContaining(["Issues", "Data Browser (SolidOS)"]),
    );
    const issues = apps.find((it) => it.name === "Issues");
    expect(
      issues?.urlTemplate.expand({
        uri: resourceUri,
      }),
    ).toEqual(
      "https://issues.example/index.html?uri=https%3A%2F%2Falice.test%2Ftasks%2Ftask-1",
    );
  });
});
