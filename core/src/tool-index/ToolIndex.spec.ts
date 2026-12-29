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

      internalStore.add(
        quad(
          sym(toolIndexUri),
          sym("https://pod-os.org/vocab/tools#registration"),
          sym(registrationUri),
          sym(toolIndexUri),
        ),
      );
      internalStore.add(
        quad(
          sym(registrationUri),
          schema("name"),
          lit("Issues"),
          sym(toolIndexUri),
        ),
      );

      const toolIndex = new ToolIndex(toolIndexUri, store);

      // When: listing all registrations
      const registrations = toolIndex.listAll();

      // Then: the registration is returned with its label
      expect(registrations).toEqual([
        {
          uri: "https://alice.test/settings/tool-index.ttl#issues-app",
          label: "Issues",
        },
      ]);
    });
  });
});
