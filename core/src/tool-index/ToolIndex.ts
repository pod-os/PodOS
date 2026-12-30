import { Thing } from "../thing";
import { Store } from "../Store";
import { sym } from "rdflib";
import { ac, hydra, odrl, schema, tools } from "../namespaces";
import { OpenWithApp } from "../open-with";
import { parseTemplate, Template } from "url-template";

/**
 * Maps a URI template variable to the property it represents
 */
export interface UriTemplateMapping {
  /**
   * Name of the variable in the URI template
   */
  variable: string;
  /**
   * URI of the property the variable represents
   */
  property: string;
}

/**
 * Invocation by navigation: the Consumer expands the template, resolves the
 * result against the application's deployment IRI, and navigates the user
 * agent to it via HTTP GET.
 */
export interface UriTemplateInvocation {
  /**
   * Discriminator for URI-template invocations
   */
  kind: "uri-template";
  /**
   * URI template expanded to invoke the app
   */
  appUrlTemplate: string;
  /**
   * Mappings of template variables to properties
   */
  mappings: UriTemplateMapping[];
}

/**
 * How a capability is invoked
 */
export type ToolInvocation = UriTemplateInvocation;

/**
 * A capability of a tool, describing an action on resource types
 */
export interface ToolCapability {
  /**
   * URI describing the action the tool can perform
   */
  action: string;
  /**
   * URIs of the resource types the action can be performed on
   */
  resourceTypes: string[];
  /**
   * How the capability is invoked
   */
  invocation: ToolInvocation;
}

/**
 * Registration of a tool in the tool index
 */
export interface ToolRegistration {
  /**
   * URI of the tool registration
   */
  uri: string;
  /**
   * Short label for the tool
   */
  label: string;
  /**
   * Capabilities of the tool
   */
  capabilities: ToolCapability[];
}

/**
 * Represents a tool index document
 */
export class ToolIndex extends Thing {
  constructor(uri: string, store: Store, editable: boolean = false) {
    super(uri, store, editable);
  }

  /**
   * Lists all registrations in this tool index, including their capabilities.
   */
  listAll(): ToolRegistration[] {
    const registrationStatements = this.store.statementsMatching(
      sym(this.uri),
      tools("registration"),
      null,
      sym(this.uri),
    );

    return registrationStatements.map((statement) => {
      const registrationUri = statement.object.value;
      const label =
        this.store.anyValue(
          sym(registrationUri),
          schema("name"),
          null,
          sym(this.uri),
        ) ?? "";
      const capabilities = this.store
        .statementsMatching(
          sym(registrationUri),
          ac("capability"),
          null,
          sym(this.uri),
        )
        .flatMap((it) => this.readCapability(it.object.value) ?? []);

      return {
        uri: registrationUri,
        label,
        capabilities,
      };
    });
  }

  /**
   * Proposes apps whose display capability matches the resource's type.
   */
  proposeAppsFor(resource: Thing): OpenWithApp[] {
    const resourceTypeUris = resource.types().map((it) => it.uri);

    return this.listAll().flatMap((registration) =>
      registration.capabilities
        .filter(
          (capability) =>
            capability.action === odrl("display").value &&
            capability.resourceTypes.some((it) =>
              resourceTypeUris.includes(it),
            ) &&
            capability.invocation.kind === "uri-template",
        )
        .map((capability): OpenWithApp => {
          const template = parseTemplate(capability.invocation.appUrlTemplate);
          const openMapping = capability.invocation.mappings.find(
            (it) => it.property === ac("open").value,
          );
          if (!openMapping) {
            return { name: registration.label, urlTemplate: template };
          }

          const urlTemplate: Template = {
            expand: (context) =>
              template.expand({
                ...context,
                [openMapping.variable]: context.uri,
              }),
          };

          return { name: registration.label, urlTemplate };
        }),
    );
  }

  private readCapability(capabilityUri: string): ToolCapability | undefined {
    const capability = this.store.get(capabilityUri);
    const invocation = this.readInvocation(capability);
    if (!invocation) {
      return undefined;
    }

    return {
      action: capability.anyValue(ac("action").value) ?? "",
      resourceTypes: capability
        .relations(ac("resourceType").value)
        .flatMap((it) => it.uris),
      invocation,
    };
  }

  private readInvocation(capability: Thing): ToolInvocation | undefined {
    const [invocationUri] = capability
      .relations(ac("invocation").value)
      .flatMap((it) => it.uris);
    if (!invocationUri) {
      return undefined;
    }

    const invocation = this.store.get(invocationUri);
    const hasUriTemplateInvocationType = invocation
      .types()
      .map((it) => it.uri)
      .includes(ac("UriTemplateInvocation").value);
    if (!hasUriTemplateInvocationType) {
      return undefined;
    }

    const appUrlTemplate = invocation.anyValue(hydra("template").value);
    if (appUrlTemplate === undefined) {
      return undefined;
    }

    const mappings = this.store
      .statementsMatching(
        sym(invocationUri),
        hydra("mapping"),
        null,
        sym(this.uri),
      )
      .flatMap((statement) => {
        const mappingNode = statement.object;
        if (
          mappingNode.termType !== "BlankNode" &&
          mappingNode.termType !== "NamedNode"
        ) {
          return [];
        }

        const variableNode = this.store.any(
          mappingNode,
          hydra("variable"),
          null,
          sym(this.uri),
        );
        const propertyNode = this.store.any(
          mappingNode,
          hydra("property"),
          null,
          sym(this.uri),
        );
        if (
          variableNode?.termType !== "Literal" ||
          propertyNode?.termType !== "NamedNode"
        ) {
          return [];
        }

        return [{ variable: variableNode.value, property: propertyNode.value }];
      });

    return {
      kind: "uri-template",
      appUrlTemplate,
      mappings,
    };
  }
}
