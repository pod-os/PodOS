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
) {
  const parts = curie.split(":");
  const prefix = parts[0];
  const suffix = parts[1];

  return context["@context"][prefix] + suffix;
}
