import { beforeEach, describe, expect, it } from "vitest";
import { blankNode, graph, IndexedFormula, lit, quad, sym } from "rdflib";
import { PodOsSession } from "../authentication";
import { ToolIndex } from "./ToolIndex";
import { ac, flow, hydra, odrl, schema, tools } from "../namespaces";
import { Store } from "../Store";
import { rdf } from "@solid-data-modules/rdflib-utils";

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
          tools("registration"),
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
          tools("registration"),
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
          ac("capability"),
          sym(capabilityUri),
          sym(toolIndexUri),
        ),
        quad(
          sym(capabilityUri),
          ac("action"),
          odrl("display"),
          sym(toolIndexUri),
        ),
        quad(
          sym(capabilityUri),
          ac("resourceType"),
          flow("Task"),
          sym(toolIndexUri),
        ),
        quad(
          sym(capabilityUri),
          ac("invocation"),
          sym(invocationUri),
          sym(toolIndexUri),
        ),
        quad(
          sym(invocationUri),
          rdf("type"),
          ac("UriTemplateInvocation"),
          sym(toolIndexUri),
        ),
        quad(
          sym(invocationUri),
          hydra("template"),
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
              action: odrl("display").value,
              resourceTypes: [flow("Task").value],
              invocation: {
                kind: "uri-template",
                appUrlTemplate: "https://issues.example/index.html?uri={uri}",
                mappings: [],
              },
            },
          ],
        },
      ]);
    });

    it("returns a registration with the invocation's variable mapping", () => {
      // Given: a tool index with one registration whose invocation has a mapping
      const toolIndexUri = "https://alice.test/settings/tool-index.ttl";
      const registrationUri = `${toolIndexUri}#issues-app`;
      const capabilityUri = `${toolIndexUri}#issues-app-task-display`;
      const invocationUri = `${toolIndexUri}#issues-app-task-display-inv`;
      const mapping = blankNode();

      internalStore.addAll([
        quad(
          sym(toolIndexUri),
          tools("registration"),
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
          ac("capability"),
          sym(capabilityUri),
          sym(toolIndexUri),
        ),
        quad(
          sym(capabilityUri),
          ac("action"),
          odrl("display"),
          sym(toolIndexUri),
        ),
        quad(
          sym(capabilityUri),
          ac("resourceType"),
          flow("Task"),
          sym(toolIndexUri),
        ),
        quad(
          sym(capabilityUri),
          ac("invocation"),
          sym(invocationUri),
          sym(toolIndexUri),
        ),
        quad(
          sym(invocationUri),
          rdf("type"),
          ac("UriTemplateInvocation"),
          sym(toolIndexUri),
        ),
        quad(
          sym(invocationUri),
          hydra("template"),
          lit("https://issues.example/index.html?issue={issue}"),
          sym(toolIndexUri),
        ),
        quad(
          sym(invocationUri),
          hydra("mapping"),
          mapping,
          sym(toolIndexUri),
        ),
        quad(
          mapping,
          hydra("variable"),
          lit("issue"),
          sym(toolIndexUri),
        ),
        quad(
          mapping,
          hydra("property"),
          ac("open"),
          sym(toolIndexUri),
        ),
      ]);

      const toolIndex = new ToolIndex(toolIndexUri, store);

      // When: listing all registrations
      const registrations = toolIndex.listAll();

      // Then: the registration is returned with its capability and mapping
      expect(registrations).toEqual([
        {
          uri: "https://alice.test/settings/tool-index.ttl#issues-app",
          label: "Issues",
          capabilities: [
            {
              action: odrl("display").value,
              resourceTypes: [flow("Task").value],
              invocation: {
                kind: "uri-template",
                appUrlTemplate: "https://issues.example/index.html?issue={issue}",
                mappings: [
                  {
                    variable: "issue",
                    property: "https://www.w3.org/ns/ac#open",
                  },
                ],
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
          tools("registration"),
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
          ac("capability"),
          sym(capabilityUri),
          sym(toolIndexUri),
        ),
        quad(
          sym(capabilityUri),
          ac("action"),
          odrl("display"),
          sym(toolIndexUri),
        ),
        quad(
          sym(capabilityUri),
          ac("resourceType"),
          flow("Task"),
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

  describe("proposeAppsFor", () => {
    it("proposes an app whose capability matches the resource type", () => {
      // Given: a tool index with an Issues app registration for wf:Task
      const toolIndexUri = "https://alice.test/settings/tool-index.ttl";
      const registrationUri = `${toolIndexUri}#issues-app`;
      const capabilityUri = `${toolIndexUri}#issues-app-task-display`;
      const invocationUri = `${toolIndexUri}#issues-app-task-display-inv`;
      const resourceUri = "https://alice.test/tasks/task-1";
      const mapping = blankNode();

      internalStore.addAll([
        quad(
          sym(toolIndexUri),
          tools("registration"),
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
          ac("capability"),
          sym(capabilityUri),
          sym(toolIndexUri),
        ),
        quad(
          sym(capabilityUri),
          ac("action"),
          odrl("display"),
          sym(toolIndexUri),
        ),
        quad(
          sym(capabilityUri),
          ac("resourceType"),
          flow("Task"),
          sym(toolIndexUri),
        ),
        quad(
          sym(capabilityUri),
          ac("invocation"),
          sym(invocationUri),
          sym(toolIndexUri),
        ),
        quad(
          sym(invocationUri),
          rdf("type"),
          ac("UriTemplateInvocation"),
          sym(toolIndexUri),
        ),
        quad(
          sym(invocationUri),
          hydra("template"),
          lit("https://issues.example/index.html?uri={uri}"),
          sym(toolIndexUri),
        ),
        quad(
          sym(invocationUri),
          hydra("mapping"),
          mapping,
          sym(toolIndexUri),
        ),
        quad(
          mapping,
          hydra("variable"),
          lit("uri"),
          sym(toolIndexUri),
        ),
        quad(mapping, hydra("property"), ac("open"), sym(toolIndexUri)),
        quad(
          sym(resourceUri),
          rdf("type"),
          flow("Task"),
          sym(resourceUri),
        ),
      ]);

      const toolIndex = new ToolIndex(toolIndexUri, store);
      const resource = store.get(resourceUri);

      // When: proposing apps for the resource
      const result = toolIndex.proposeAppsFor(resource);

      // Then: the Issues app is proposed
      const { apps, problems } = result;
      expect(problems).toEqual([]);
      expect(apps).toHaveLength(1);
      expect(apps[0].name).toEqual("Issues");
      expect(apps[0].urlTemplate.expand({ uri: resourceUri })).toEqual(
        "https://issues.example/index.html?uri=https%3A%2F%2Falice.test%2Ftasks%2Ftask-1",
      );
    });

    it("proposes an app using the mapped ac:open variable", () => {
      // Given: a tool index with an Issues app registration for wf:Task whose template uses a mapped variable
      const toolIndexUri = "https://alice.test/settings/tool-index.ttl";
      const registrationUri = `${toolIndexUri}#issues-app`;
      const capabilityUri = `${toolIndexUri}#issues-app-task-display`;
      const invocationUri = `${toolIndexUri}#issues-app-task-display-inv`;
      const resourceUri = "https://alice.test/tasks/task-1";
      const mapping = blankNode();

      internalStore.addAll([
        quad(
          sym(toolIndexUri),
          tools("registration"),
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
          ac("capability"),
          sym(capabilityUri),
          sym(toolIndexUri),
        ),
        quad(
          sym(capabilityUri),
          ac("action"),
          odrl("display"),
          sym(toolIndexUri),
        ),
        quad(
          sym(capabilityUri),
          ac("resourceType"),
          flow("Task"),
          sym(toolIndexUri),
        ),
        quad(
          sym(capabilityUri),
          ac("invocation"),
          sym(invocationUri),
          sym(toolIndexUri),
        ),
        quad(
          sym(invocationUri),
          rdf("type"),
          ac("UriTemplateInvocation"),
          sym(toolIndexUri),
        ),
        quad(
          sym(invocationUri),
          hydra("template"),
          lit("https://issues.example/index.html?issue={issue}"),
          sym(toolIndexUri),
        ),
        quad(
          sym(invocationUri),
          hydra("mapping"),
          mapping,
          sym(toolIndexUri),
        ),
        quad(
          mapping,
          hydra("variable"),
          lit("issue"),
          sym(toolIndexUri),
        ),
        quad(
          mapping,
          hydra("property"),
          ac("open"),
          sym(toolIndexUri),
        ),
        quad(
          sym(resourceUri),
          rdf("type"),
          flow("Task"),
          sym(resourceUri),
        ),
      ]);

      const toolIndex = new ToolIndex(toolIndexUri, store);
      const resource = store.get(resourceUri);

      // When: proposing apps for the resource
      const result = toolIndex.proposeAppsFor(resource);

      // Then: the Issues app is proposed with the resource URI in the mapped variable
      const { apps, problems } = result;
      expect(problems).toEqual([]);
      expect(apps).toHaveLength(1);
      expect(apps[0].name).toEqual("Issues");
      expect(apps[0].urlTemplate.expand({ uri: resourceUri })).toEqual(
        "https://issues.example/index.html?issue=https%3A%2F%2Falice.test%2Ftasks%2Ftask-1",
      );
    });

    it("skips an invocation that lacks an ac:open variable mapping", () => {
      // Given: a tool index with an Issues app whose template uses {open} without a mapping
      const toolIndexUri = "https://alice.test/settings/tool-index.ttl";
      const registrationUri = `${toolIndexUri}#issues-app`;
      const capabilityUri = `${toolIndexUri}#issues-app-task-display`;
      const invocationUri = `${toolIndexUri}#issues-app-task-display-inv`;
      const resourceUri = "https://alice.test/tasks/task-1";

      internalStore.addAll([
        quad(
          sym(toolIndexUri),
          tools("registration"),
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
          ac("capability"),
          sym(capabilityUri),
          sym(toolIndexUri),
        ),
        quad(
          sym(capabilityUri),
          ac("action"),
          odrl("display"),
          sym(toolIndexUri),
        ),
        quad(
          sym(capabilityUri),
          ac("resourceType"),
          flow("Task"),
          sym(toolIndexUri),
        ),
        quad(
          sym(capabilityUri),
          ac("invocation"),
          sym(invocationUri),
          sym(toolIndexUri),
        ),
        quad(
          sym(invocationUri),
          rdf("type"),
          ac("UriTemplateInvocation"),
          sym(toolIndexUri),
        ),
        quad(
          sym(invocationUri),
          hydra("template"),
          lit("https://issues.example/index.html?open={open}"),
          sym(toolIndexUri),
        ),
        quad(
          sym(resourceUri),
          rdf("type"),
          flow("Task"),
          sym(resourceUri),
        ),
      ]);

      const toolIndex = new ToolIndex(toolIndexUri, store);
      const resource = store.get(resourceUri);

      // When: proposing apps for the resource
      const result = toolIndex.proposeAppsFor(resource);

      // Then: the invocation is skipped and reported instead of inferring the variable name
      expect(result).toEqual({
        apps: [],
        problems: [
          {
            type: "missing-open-mapping",
            title: "No ac:open mapping for URI template invocation",
            detail:
              'The invocation template "https://issues.example/index.html?open={open}" has no mapping to ac:open',
            template: "https://issues.example/index.html?open={open}",
          },
        ],
      });
    });

    it("still proposes valid apps when another invocation is skipped", () => {
      // Given: an Issues app with one valid mapped invocation and one invalid unmapped invocation
      const toolIndexUri = "https://alice.test/settings/tool-index.ttl";
      const registrationUri = `${toolIndexUri}#issues-app`;
      const validCapabilityUri = `${toolIndexUri}#issues-app-task-display`;
      const validInvocationUri = `${toolIndexUri}#issues-app-task-display-inv`;
      const invalidCapabilityUri = `${toolIndexUri}#issues-app-task-display-2`;
      const invalidInvocationUri = `${toolIndexUri}#issues-app-task-display-inv-2`;
      const resourceUri = "https://alice.test/tasks/task-1";
      const mapping = blankNode();

      internalStore.addAll([
        quad(
          sym(toolIndexUri),
          tools("registration"),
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
          ac("capability"),
          sym(validCapabilityUri),
          sym(toolIndexUri),
        ),
        quad(
          sym(validCapabilityUri),
          ac("action"),
          odrl("display"),
          sym(toolIndexUri),
        ),
        quad(
          sym(validCapabilityUri),
          ac("resourceType"),
          flow("Task"),
          sym(toolIndexUri),
        ),
        quad(
          sym(validCapabilityUri),
          ac("invocation"),
          sym(validInvocationUri),
          sym(toolIndexUri),
        ),
        quad(
          sym(validInvocationUri),
          rdf("type"),
          ac("UriTemplateInvocation"),
          sym(toolIndexUri),
        ),
        quad(
          sym(validInvocationUri),
          hydra("template"),
          lit("https://issues.example/index.html?uri={uri}"),
          sym(toolIndexUri),
        ),
        quad(
          sym(validInvocationUri),
          hydra("mapping"),
          mapping,
          sym(toolIndexUri),
        ),
        quad(
          mapping,
          hydra("variable"),
          lit("uri"),
          sym(toolIndexUri),
        ),
        quad(mapping, hydra("property"), ac("open"), sym(toolIndexUri)),
        quad(
          sym(registrationUri),
          ac("capability"),
          sym(invalidCapabilityUri),
          sym(toolIndexUri),
        ),
        quad(
          sym(invalidCapabilityUri),
          ac("action"),
          odrl("display"),
          sym(toolIndexUri),
        ),
        quad(
          sym(invalidCapabilityUri),
          ac("resourceType"),
          flow("Task"),
          sym(toolIndexUri),
        ),
        quad(
          sym(invalidCapabilityUri),
          ac("invocation"),
          sym(invalidInvocationUri),
          sym(toolIndexUri),
        ),
        quad(
          sym(invalidInvocationUri),
          rdf("type"),
          ac("UriTemplateInvocation"),
          sym(toolIndexUri),
        ),
        quad(
          sym(invalidInvocationUri),
          hydra("template"),
          lit("https://issues.example/index.html?open={open}"),
          sym(toolIndexUri),
        ),
        quad(
          sym(resourceUri),
          rdf("type"),
          flow("Task"),
          sym(resourceUri),
        ),
      ]);

      const toolIndex = new ToolIndex(toolIndexUri, store);
      const resource = store.get(resourceUri);

      // When: proposing apps for the resource
      const result = toolIndex.proposeAppsFor(resource);

      // Then: the valid app is proposed and the invalid invocation is reported
      const { apps, problems } = result;
      expect(apps).toHaveLength(1);
      expect(apps[0].name).toEqual("Issues");
      expect(apps[0].urlTemplate.expand({ uri: resourceUri })).toEqual(
        "https://issues.example/index.html?uri=https%3A%2F%2Falice.test%2Ftasks%2Ftask-1",
      );
      expect(problems).toHaveLength(1);
      expect(problems[0].template).toEqual(
        "https://issues.example/index.html?open={open}",
      );
    });

    it("proposes no apps when the resource type does not match", () => {
      // Given: a tool index with an Issues app registration for wf:Task
      const toolIndexUri = "https://alice.test/settings/tool-index.ttl";
      const registrationUri = `${toolIndexUri}#issues-app`;
      const capabilityUri = `${toolIndexUri}#issues-app-task-display`;
      const invocationUri = `${toolIndexUri}#issues-app-task-display-inv`;
      const resourceUri = "https://alice.test/projects/project-1";

      internalStore.addAll([
        quad(
          sym(toolIndexUri),
          tools("registration"),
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
          ac("capability"),
          sym(capabilityUri),
          sym(toolIndexUri),
        ),
        quad(
          sym(capabilityUri),
          ac("action"),
          odrl("display"),
          sym(toolIndexUri),
        ),
        quad(
          sym(capabilityUri),
          ac("resourceType"),
          flow("Task"),
          sym(toolIndexUri),
        ),
        quad(
          sym(capabilityUri),
          ac("invocation"),
          sym(invocationUri),
          sym(toolIndexUri),
        ),
        quad(
          sym(invocationUri),
          rdf("type"),
          ac("UriTemplateInvocation"),
          sym(toolIndexUri),
        ),
        quad(
          sym(invocationUri),
          hydra("template"),
          lit("https://issues.example/index.html?uri={uri}"),
          sym(toolIndexUri),
        ),
        quad(
          sym(resourceUri),
          rdf("type"),
          sym("https://vocab.example#Project"),
          sym(resourceUri),
        ),
      ]);

      const toolIndex = new ToolIndex(toolIndexUri, store);
      const resource = store.get(resourceUri);

      // When: proposing apps for the resource
      const result = toolIndex.proposeAppsFor(resource);

      // Then: no apps are proposed
      expect(result).toEqual({ apps: [], problems: [] });
    });
  });
});
