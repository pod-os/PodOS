import { describe, expect, it } from "vitest";
import { expandCurie } from "./expandCurie";
import { err, ok } from "neverthrow";

describe("expand CURIE", () => {
  const expand = expandCurie({
    "@context": {
      foaf: "http://xmlns.com/foaf/0.1/",
    },
  });

  it("expands a CURIE based on the prefix defined in the context", () => {
    const result = expand("foaf:name");
    expect(result).toEqual(ok("http://xmlns.com/foaf/0.1/name"));
  });

  it("returns an error, if the prefix is not defined", () => {
    const result = expand("unknown:name");
    expect(result).toEqual(
      err({
        type: "undefined-prefix",
        prefix: "unknown",
        title: "Undefined prefix: unknown",
        detail:
          '"unknown:name" could not be expanded to a full URI, because the prefix "unknown" is not defined',
      }),
    );
  });

  it("returns an error, if the curie does not contain a colon", () => {
    const result = expand("withoutcolon");
    expect(result).toEqual(
      err({
        type: "invalid-curie",
        prefix: "withoutcolon",
        title: 'Invalid CURIE: "withoutcolon" is missing a reference',
      }),
    );
  });

  it("returns an error, if the curie does not contain a reference after the colon", () => {
    const result = expand("prefixonly:");
    expect(result).toEqual(
      err({
        type: "invalid-curie",
        prefix: "prefixonly",
        title: 'Invalid CURIE: "prefixonly:" is missing a reference',
      }),
    );
  });

  it("returns an error, if the curie prefix is empty", () => {
    const result = expand(":reference");
    expect(result).toEqual(
      err({
        type: "missing-prefix",
        prefix: "",
        title: "Missing prefix",
        detail:
          '":reference" could not be expanded to a full URI, because the prefix is empty',
      }),
    );
  });
});
