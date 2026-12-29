import { Thing } from "../thing";
import { Store } from "../Store";
import { sym } from "rdflib";
import { schema } from "../namespaces";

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
      sym("https://pod-os.org/vocab/tools#registration"),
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
          sym("https://www.w3.org/ns/ac#capability"),
          null,
          sym(this.uri),
        )
        .map((it) => this.readCapability(it.object.value));

      return {
        uri: registrationUri,
        label,
        capabilities,
      };
    });
  }

  private readCapability(capabilityUri: string): ToolCapability {
    const action =
      this.store.anyValue(
        sym(capabilityUri),
        sym("https://www.w3.org/ns/ac#action"),
        null,
        sym(this.uri),
      ) ?? "";
    const resourceTypes = this.store
      .statementsMatching(
        sym(capabilityUri),
        sym("https://www.w3.org/ns/ac#resourceType"),
        null,
        sym(this.uri),
      )
      .map((it) => it.object.value);

    return {
      action,
      resourceTypes,
    };
  }
}
