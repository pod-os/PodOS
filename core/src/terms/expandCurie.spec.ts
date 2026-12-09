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

  it("expands a CURIE to the namespace URI if referene is missing", () => {
    const result = expand("foaf:");
    expect(result).toEqual(ok("http://xmlns.com/foaf/0.1/"));
  });

  it("expands a CURIE with a colon in the reference", () => {
    const result = expand("foaf:foo:bar");
    expect(result).toEqual(ok("http://xmlns.com/foaf/0.1/foo:bar"));
  });

  it("expands a CURIE with a leading colon in the reference", () => {
    const result = expand("foaf::bar");
    expect(result).toEqual(ok("http://xmlns.com/foaf/0.1/:bar"));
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

  it("returns an error, if the prefix is not defined and reference is missing", () => {
    const result = expand("unknown:");
    expect(result).toEqual(
      err({
        type: "undefined-prefix",
        prefix: "unknown",
        title: "Undefined prefix: unknown",
        detail:
          '"unknown:" could not be expanded to a full URI, because the prefix "unknown" is not defined',
      }),
    );
  });

  it("returns an error, if the curie does not contain a colon", () => {
    const result = expand("withoutcolon");
    expect(result).toEqual(
      err({
        type: "missing-prefix",
        prefix: "",
        title: "Missing prefix",
        detail:
          '"withoutcolon" could not be expanded to a full URI, because the prefix is empty',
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
