import { err, ok, Result } from "neverthrow";
import { Problem } from "../problems";

/**
 * expands a CURIE based on the prefix defined in the given context
 * @param curie - a Compact URI as defined in https://www.w3.org/TR/curie/
 * @param context - a JSON-LD context with prefix definitions
 */
export function expandCurie(
  curie: string,
  context: {
    "@context": {
      [prefix: string]: string;
    };
  },
): Result<string, ExpandCurieProblem> {
  const parts = curie.split(":");
  const prefix = parts[0];
  const reference = parts[1];

  const namespace = context["@context"][prefix];
  if (!namespace) {
    return err({
      type: "undefined-prefix",
      title: `Undefined prefix: ${prefix}`,
      detail: `"${curie}" could not be expanded to a full URI, because the prefix "foaf" is not defined`,
      prefix,
    });
  }
  return ok(namespace + reference);
}

export interface ExpandCurieProblem extends Problem {
  type: "undefined-prefix";
  prefix: string;
}
