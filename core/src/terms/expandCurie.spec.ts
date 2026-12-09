import { describe, expect, it } from "vitest";
import { expandCurie } from "./expandCurie";

describe("expand CURIE", () => {
  it("expands a CURIE based on the prefix defined in the context", () => {
    const result = expandCurie("foaf:name", {
      "@context": {
        foaf: "http://xmlns.com/foaf/0.1/",
      },
    });
    expect(result).toEqual("http://xmlns.com/foaf/0.1/name");
  });
});
