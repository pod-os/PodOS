import { err, ok, Result } from "neverthrow";
import { Problem } from "../problems";

/**
 * Create a function to expands a CURIE based on the prefixes defined in the given context
 * @param context - a JSON-LD context with prefix definitions
 */
export const expandCurie =
  (context: {
    "@context": {
      [prefix: string]: string;
    };
  }) =>
  /**
   * expands a Compact URI to a full URI
   * @param curie - a Compact URI as defined in https://www.w3.org/TR/curie/
   */
  (curie: string): Result<string, ExpandCurieProblem> => {
    const parts = curie.split(":");

    if (parts.length === 1) {
      return err({
        type: "missing-prefix",
        title: `Missing prefix`,
        detail: `"${curie}" could not be expanded to a full URI, because the prefix is empty`,
        prefix: "",
      });
    }

    const prefix = parts[0];
    const reference = parts[1];

    if (!prefix) {
      return err({
        type: "missing-prefix",
        title: `Missing prefix`,
        detail: `"${curie}" could not be expanded to a full URI, because the prefix is empty`,
        prefix,
      });
    }

    const namespace = context["@context"][prefix];
    if (!namespace) {
      return err({
        type: "undefined-prefix",
        title: `Undefined prefix: ${prefix}`,
        detail: `"${curie}" could not be expanded to a full URI, because the prefix "${prefix}" is not defined`,
        prefix,
      });
    }
    return ok(namespace + reference);
  };

export interface ExpandCurieProblem extends Problem {
  type: "undefined-prefix" | "invalid-curie" | "missing-prefix";
  prefix: string;
}
