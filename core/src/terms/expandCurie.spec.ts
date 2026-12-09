import { describe, expect, it } from "vitest";
import { expandCurie } from "./expandCurie";
import { err, ok } from "neverthrow";

describe("expand CURIE", () => {
  it("expands a CURIE based on the prefix defined in the context", () => {
    const result = expandCurie("foaf:name", {
      "@context": {
        foaf: "http://xmlns.com/foaf/0.1/",
      },
    });
    expect(result).toEqual(ok("http://xmlns.com/foaf/0.1/name"));
  });

  it("returns an error, if the prefix is not defined", () => {
    const result = expandCurie("foaf:name", {
      "@context": {},
    });
    expect(result).toEqual(
      err({
        type: "undefined-prefix",
        prefix: "foaf",
        title: "Undefined prefix: foaf",
        detail:
          '"foaf:name" could not be expanded to a full URI, because the prefix "foaf" is not defined',
      }),
    );
  });
});
