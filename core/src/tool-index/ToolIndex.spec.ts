import { beforeEach, describe, expect, it } from "vitest";
import { graph, IndexedFormula, lit, quad, sym } from "rdflib";
import { PodOsSession } from "../authentication";
import { ToolIndex } from "./ToolIndex";
import { schema } from "../namespaces";
import { Store } from "../Store";

describe("ToolIndex", () => {
  let internalStore: IndexedFormula;
  const mockSession = {} as unknown as PodOsSession;
  let store: Store;

  beforeEach(() => {
    internalStore = graph();
    store = new Store(mockSession, undefined, undefined, internalStore);
  });

  describe("listAll", () => {
    it("returns empty list if nothing is in store", () => {
      // Given: a tool index with an empty store
      const toolIndex = new ToolIndex(
        "https://alice.test/settings/tool-index.ttl",
        store,
      );

      // When: calling listAll
      const registrations = toolIndex.listAll();

      // Then: an empty array is returned
      expect(registrations).toEqual([]);
    });

    it("returns a registration with its label", () => {
      // Given: a tool index with one registration
      const toolIndexUri = "https://alice.test/settings/tool-index.ttl";
      const registrationUri = `${toolIndexUri}#issues-app`;

      internalStore.addAll([
        quad(
          sym(toolIndexUri),
          sym("https://pod-os.org/vocab/tools#registration"),
          sym(registrationUri),
          sym(toolIndexUri),
        ),
        quad(
          sym(registrationUri),
          schema("name"),
          lit("Issues"),
          sym(toolIndexUri),
        ),
      ]);

      const toolIndex = new ToolIndex(toolIndexUri, store);

      // When: listing all registrations
      const registrations = toolIndex.listAll();

      // Then: the registration is returned with its label and no capabilities
      expect(registrations).toEqual([
        {
          uri: "https://alice.test/settings/tool-index.ttl#issues-app",
          label: "Issues",
          capabilities: [],
        },
      ]);
    });

    it("returns a registration with its capabilities", () => {
      // Given: a tool index with one registration that has a capability
      const toolIndexUri = "https://alice.test/settings/tool-index.ttl";
      const registrationUri = `${toolIndexUri}#issues-app`;
      const capabilityUri = `${toolIndexUri}#issues-app-task-display`;
      const invocationUri = `${toolIndexUri}#issues-app-task-display-inv`;

      internalStore.addAll([
        quad(
          sym(toolIndexUri),
          sym("https://pod-os.org/vocab/tools#registration"),
          sym(registrationUri),
          sym(toolIndexUri),
        ),
        quad(
          sym(registrationUri),
          schema("name"),
          lit("Issues"),
          sym(toolIndexUri),
        ),
        quad(
          sym(registrationUri),
          sym("https://www.w3.org/ns/ac#capability"),
          sym(capabilityUri),
          sym(toolIndexUri),
        ),
        quad(
          sym(capabilityUri),
          sym("https://www.w3.org/ns/ac#action"),
          sym("http://www.w3.org/ns/odrl/2/display"),
          sym(toolIndexUri),
        ),
        quad(
          sym(capabilityUri),
          sym("https://www.w3.org/ns/ac#resourceType"),
          sym("http://www.w3.org/2005/01/wf/flow#Task"),
          sym(toolIndexUri),
        ),
        quad(
          sym(capabilityUri),
          sym("https://www.w3.org/ns/ac#invocation"),
          sym(invocationUri),
          sym(toolIndexUri),
        ),
        quad(
          sym(invocationUri),
          sym("http://www.w3.org/1999/02/22-rdf-syntax-ns#type"),
          sym("https://www.w3.org/ns/ac#UriTemplateInvocation"),
          sym(toolIndexUri),
        ),
        quad(
          sym(invocationUri),
          sym("http://www.w3.org/ns/hydra/core#template"),
          lit("https://issues.example/index.html?uri={uri}"),
          sym(toolIndexUri),
        ),
      ]);

      const toolIndex = new ToolIndex(toolIndexUri, store);

      // When: listing all registrations
      const registrations = toolIndex.listAll();

      // Then: the registration is returned with its capability
      expect(registrations).toEqual([
        {
          uri: "https://alice.test/settings/tool-index.ttl#issues-app",
          label: "Issues",
          capabilities: [
            {
              action: "http://www.w3.org/ns/odrl/2/display",
              resourceTypes: ["http://www.w3.org/2005/01/wf/flow#Task"],
              invocation: {
                kind: "uri-template",
                appUrlTemplate: "https://issues.example/index.html?uri={uri}",
              },
            },
          ],
        },
      ]);
    });

    it("omits a capability without an invocation", () => {
      // Given: a tool index with one registration that has a capability without an invocation
      const toolIndexUri = "https://alice.test/settings/tool-index.ttl";
      const registrationUri = `${toolIndexUri}#issues-app`;
      const capabilityUri = `${toolIndexUri}#issues-app-task-display`;

      internalStore.addAll([
        quad(
          sym(toolIndexUri),
          sym("https://pod-os.org/vocab/tools#registration"),
          sym(registrationUri),
          sym(toolIndexUri),
        ),
        quad(
          sym(registrationUri),
          schema("name"),
          lit("Issues"),
          sym(toolIndexUri),
        ),
        quad(
          sym(registrationUri),
          sym("https://www.w3.org/ns/ac#capability"),
          sym(capabilityUri),
          sym(toolIndexUri),
        ),
        quad(
          sym(capabilityUri),
          sym("https://www.w3.org/ns/ac#action"),
          sym("http://www.w3.org/ns/odrl/2/display"),
          sym(toolIndexUri),
        ),
        quad(
          sym(capabilityUri),
          sym("https://www.w3.org/ns/ac#resourceType"),
          sym("http://www.w3.org/2005/01/wf/flow#Task"),
          sym(toolIndexUri),
        ),
      ]);

      const toolIndex = new ToolIndex(toolIndexUri, store);

      // When: listing all registrations
      const registrations = toolIndex.listAll();

      // Then: the registration is returned without the capability
      expect(registrations).toEqual([
        {
          uri: "https://alice.test/settings/tool-index.ttl#issues-app",
          label: "Issues",
          capabilities: [],
        },
      ]);
    });
  });
});
