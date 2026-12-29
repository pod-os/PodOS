import { Thing } from "../thing";
import { Store } from "../Store";
import { sym } from "rdflib";
import { schema } from "../namespaces";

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
}

/**
 * Represents a tool index document
 */
export class ToolIndex extends Thing {
  constructor(uri: string, store: Store, editable: boolean = false) {
    super(uri, store, editable);
  }

  /**
   * Lists all registrations in this tool index.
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

      return {
        uri: registrationUri,
        label,
      };
    });
  }
}
