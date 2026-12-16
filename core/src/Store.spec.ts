import { beforeEach, describe, expect, it, Mock, vi } from "vitest";
import { blankNode, graph, IndexedFormula, quad, sym, lit } from "rdflib";
import { Parser as SparqlParser, Update } from "sparqljs";
import { PodOsSession } from "./authentication";
import { Store } from "./Store";
import { Thing } from "./thing";

vi.mock("./authentication");

describe("Store", () => {
  describe("additions$", () => {
    it("emits quads as they are added to the store", async () => {
      const mockSession = {} as unknown as PodOsSession;
      const internalStore = new IndexedFormula();
      const store = new Store(mockSession, undefined, undefined, internalStore);
      const subscriber = vi.fn();
      store.additions$?.subscribe(subscriber);
      const quads = [
        quad(
          sym("http://recipe.test/1"),
          sym("http://www.w3.org/1999/02/22-rdf-syntax-ns#type"),
          sym("http://schema.org/Recipe"),
        ),
        quad(
          sym("http://movie.test/1"),
          sym("http://www.w3.org/1999/02/22-rdf-syntax-ns#type"),
          sym("http://movie.test/MovieClass"),
        ),
      ];
      internalStore.addAll(quads);
      expect(subscriber).toHaveBeenNthCalledWith(1, quads[0]);
      expect(subscriber).toHaveBeenNthCalledWith(2, quads[1]);
    });
  });

  describe("removals$", () => {
    it("emits quads as they are removed from the store", async () => {
      const mockSession = {} as unknown as PodOsSession;
      const internalStore = new IndexedFormula();
      const store = new Store(mockSession, undefined, undefined, internalStore);
      const subscriber = vi.fn();
      store.removals$?.subscribe(subscriber);
      const quads = [
        quad(
          sym("http://recipe.test/1"),
          sym("http://www.w3.org/1999/02/22-rdf-syntax-ns#type"),
          sym("http://schema.org/Recipe"),
        ),
        quad(
          sym("http://movie.test/1"),
          sym("http://www.w3.org/1999/02/22-rdf-syntax-ns#type"),
          sym("http://movie.test/MovieClass"),
        ),
      ];
      internalStore.addAll(quads);
      internalStore.removeStatement(quads[0]);
      internalStore.removeStatement(quads[1]);
      expect(subscriber).toHaveBeenCalledTimes(2);
      expect(subscriber).toHaveBeenNthCalledWith(1, quads[0]);
      expect(subscriber).toHaveBeenNthCalledWith(2, quads[1]);
    });
  });

  describe("fetch", () => {
    it("fetches and parses turtle data", async () => {
      const mockSession = {
        authenticatedFetch: vi.fn(),
      } as unknown as PodOsSession;
      vi.when(mockSession.authenticatedFetch)
        .calledWith("https://pod.test/resource", expect.anything())
        .thenResolve({
          ok: true,
          status: 200,
          statusText: "OK",
          headers: new Headers({
            "Content-Type": "text/turtle",
          }),
          text: () =>
            Promise.resolve(
              '<https://pod.test/resource#it> <https://pod.test/vocab/predicate> "literal value" .',
            ),
        } as Response);
      const internalStore = graph();
      const store = new Store(mockSession, undefined, undefined, internalStore);
      await store.fetch("https://pod.test/resource");
      expect(
        internalStore.statementsMatching(
          null,
          null,
          null,
          sym("https://pod.test/resource"),
        ),
      ).toEqual([
        {
          graph: {
            classOrder: 5,
            termType: "NamedNode",
            value: "https://pod.test/resource",
          },
          object: {
            classOrder: 1,
            datatype: {
              classOrder: 5,
              termType: "NamedNode",
              value: "http://www.w3.org/2001/XMLSchema#string",
            },
            isVar: 0,
            language: "",
            termType: "Literal",
            value: "literal value",
          },
          predicate: {
            classOrder: 5,
            termType: "NamedNode",
            value: "https://pod.test/vocab/predicate",
          },
          subject: {
            classOrder: 5,
            termType: "NamedNode",
            value: "https://pod.test/resource#it",
          },
        },
      ]);
    });

    it("auto-fetches metadata document linked via describedby from Link header", async () => {
      const mockSession = {
        authenticatedFetch: vi.fn(),
      } as unknown as PodOsSession;

      vi.when(mockSession.authenticatedFetch)
        .calledWith("https://pod.test/report.pdf", expect.anything())
        .thenResolve({
          ok: true,
          status: 200,
          statusText: "OK",
          headers: new Headers({
            "Content-Type": "application/pdf",
            Link: '<https://pod.test/report.pdf.meta>; rel="describedby"',
          }),
        } as Response);

      vi.when(mockSession.authenticatedFetch)
        .calledWith("https://pod.test/report.pdf.meta", expect.anything())
        .thenResolve({
          ok: true,
          status: 200,
          statusText: "OK",
          headers: new Headers({
            "Content-Type": "text/turtle",
          }),
          text: () =>
            Promise.resolve(
              '<https://pod.test/report.pdf> <http://purl.org/dc/terms/title> "Annual Report" .',
            ),
        } as Response);

      const internalStore = graph();
      const store = new Store(mockSession, undefined, undefined, internalStore);

      await store.fetch("https://pod.test/report.pdf");

      expect(
        internalStore.holds(
          sym("https://pod.test/report.pdf"),
          sym("http://purl.org/dc/terms/title"),
          lit("Annual Report"),
        ),
      ).toBe(true);

      expect(
        internalStore.holds(
          sym("https://pod.test/report.pdf"),
          sym("http://www.iana.org/assignments/link-relations/describedby"),
          sym("https://pod.test/report.pdf.meta"),
          sym("urn:pod-os:internal"),
        ),
      ).toBe(true);
    });

    it("does not make additional fetches when there is no describedby link", async () => {
      const mockSession = {
        authenticatedFetch: vi.fn(),
      } as unknown as PodOsSession;
      vi.when(mockSession.authenticatedFetch)
        .calledWith("https://pod.test/resource", expect.anything())
        .thenResolve({
          ok: true,
          status: 200,
          statusText: "OK",
          headers: new Headers({
            "Content-Type": "text/turtle",
          }),
          text: () =>
            Promise.resolve(
              '<https://pod.test/resource#it> <https://pod.test/vocab/predicate> "literal value" .',
            ),
        } as Response);
      const internalStore = graph();
      const store = new Store(mockSession, undefined, undefined, internalStore);
      await store.fetch("https://pod.test/resource");
      // authenticatedFetch should only be called once (for the original resource)
      expect(mockSession.authenticatedFetch).toHaveBeenCalledTimes(1);
    });

    it("serves an already fetched document from the store without re-fetching it", async () => {
      const mockSession = {
        authenticatedFetch: vi.fn(),
      } as unknown as PodOsSession;
      vi.when(mockSession.authenticatedFetch)
        .calledWith("https://pod.test/resource", expect.anything())
        .thenResolve({
          ok: true,
          status: 200,
          statusText: "OK",
          headers: new Headers({
            "Content-Type": "text/turtle",
          }),
          text: () =>
            Promise.resolve(
              '<https://pod.test/resource#it> <https://pod.test/vocab/predicate> "literal value" .',
            ),
        } as Response);
      const internalStore = graph();
      const store = new Store(mockSession, undefined, undefined, internalStore);

      await store.fetch("https://pod.test/resource");
      await store.fetch("https://pod.test/resource");

      expect(mockSession.authenticatedFetch).toHaveBeenCalledTimes(1);
    });

    it("does not fetch a forged describedby link", async () => {
      const mockSession = {
        authenticatedFetch: vi.fn(),
      } as unknown as PodOsSession;
      vi.when(mockSession.authenticatedFetch)
        .calledWith("https://pod.test/resource", expect.anything())
        .thenResolve({
          ok: true,
          status: 200,
          statusText: "OK",
          headers: new Headers({
            "Content-Type": "text/turtle",
          }),
          text: () =>
            Promise.resolve(
              `<https://pod.test/resource> <http://www.iana.org/assignments/link-relations/describedby> <https://fake.test/forged> .`,
            ),
        } as Response);
      const internalStore = graph();
      const store = new Store(mockSession, undefined, undefined, internalStore);
      await store.fetch("https://pod.test/resource");
      // authenticatedFetch should only be called once (for the original resource)
      expect(mockSession.authenticatedFetch).toHaveBeenCalledTimes(1);
      expect((mockSession.authenticatedFetch as Mock).mock.calls[0][0]).toEqual(
        "https://pod.test/resource",
      );
    });

    it("still returns original data when describedby metadata fetch fails", async () => {
      const mockSession = {
        authenticatedFetch: vi.fn(),
      } as unknown as PodOsSession;

      // First fetch: a binary resource with a Link header pointing to a .meta document
      vi.when(mockSession.authenticatedFetch)
        .calledWith("https://pod.test/report.pdf", expect.anything())
        .thenResolve({
          ok: true,
          status: 200,
          statusText: "OK",
          headers: new Headers({
            "Content-Type": "application/pdf",
            Link: '<https://pod.test/report.pdf.meta>; rel="describedby"',
          }),
        } as Response);

      // Second fetch: the .meta document fails
      vi.when(mockSession.authenticatedFetch)
        .calledWith("https://pod.test/report.pdf.meta", expect.anything())
        .thenResolve({
          ok: false,
          status: 404,
          statusText: "Not Found",
          headers: new Headers({
            "Content-Type": "text/plain",
          }),
          text: () => Promise.resolve("Not Found"),
        } as Response);

      const internalStore = graph();
      const store = new Store(mockSession, undefined, undefined, internalStore);

      // Should not throw even though metadata fetch fails
      await expect(
        store.fetch("https://pod.test/report.pdf"),
      ).resolves.toBeUndefined();

      // The describedby triple parsed from Link header should still be in the store
      expect(
        internalStore.holds(
          sym("https://pod.test/report.pdf"),
          sym("http://www.iana.org/assignments/link-relations/describedby"),
          sym("https://pod.test/report.pdf.meta"),
          sym("urn:pod-os:internal"),
        ),
      ).toBe(true);
    });

    it("does not auto-fetch rel=seeAlso links", async () => {
      const mockSession = {
        authenticatedFetch: vi.fn(),
      } as unknown as PodOsSession;

      vi.when(mockSession.authenticatedFetch)
        .calledWith("https://pod.test/resource", expect.anything())
        .thenResolve({
          ok: true,
          status: 200,
          statusText: "OK",
          headers: new Headers({
            "Content-Type": "text/turtle",
            Link: '<https://pod.test/other>; rel="seeAlso"',
          }),
          text: () =>
            Promise.resolve(
              '<https://pod.test/resource#it> <https://pod.test/vocab/predicate> "value" .',
            ),
        } as Response);

      const internalStore = graph();
      const store = new Store(mockSession, undefined, undefined, internalStore);
      await store.fetch("https://pod.test/resource");

      // seeAlso link should NOT be auto-fetched — only describedby
      expect(mockSession.authenticatedFetch).toHaveBeenCalledTimes(1);
    });

    it("does not auto-fetch rel=alternate links", async () => {
      const mockSession = {
        authenticatedFetch: vi.fn(),
      } as unknown as PodOsSession;

      vi.when(mockSession.authenticatedFetch)
        .calledWith("https://pod.test/resource", expect.anything())
        .thenResolve({
          ok: true,
          status: 200,
          statusText: "OK",
          headers: new Headers({
            "Content-Type": "text/html",
            Link: '<https://pod.test/alternate>; rel="alternate"',
          }),
          text: () => Promise.resolve("<html></html>"),
        } as Response);

      const internalStore = graph();
      const store = new Store(mockSession, undefined, undefined, internalStore);
      await store.fetch("https://pod.test/resource");

      // alternate link should NOT be auto-fetched — only describedby
      expect(mockSession.authenticatedFetch).toHaveBeenCalledTimes(1);
    });

    it("fetches image type", async () => {
      const mockSession = {
        authenticatedFetch: vi.fn(),
      } as unknown as PodOsSession;
      vi.when(mockSession.authenticatedFetch)
        .calledWith("https://pod.test/resource.png", expect.anything())
        .thenResolve({
          ok: true,
          status: 200,
          statusText: "OK",
          headers: new Headers({
            "Content-Type": "image/png",
          }),
        } as unknown as Response);
      const internalStore = graph();
      const store = new Store(mockSession, undefined, undefined, internalStore);
      await store.fetch("https://pod.test/resource.png");
      expect(
        internalStore.holds(
          sym("https://pod.test/resource.png"),
          sym("http://www.w3.org/1999/02/22-rdf-syntax-ns#type"),
          sym("http://purl.org/dc/terms/Image"),
        ),
      ).toBe(true);
      expect(
        internalStore.holds(
          sym("https://pod.test/resource.png"),
          sym("http://www.w3.org/1999/02/22-rdf-syntax-ns#type"),
          sym("http://www.w3.org/ns/iana/media-types/image/png#Resource"),
        ),
      ).toBe(true);
    });
  });

  describe("refresh document", () => {
    it("force re-fetches a things document", async () => {
      // given a thing has been fetched to the store
      const mockSession = {
        authenticatedFetch: vi.fn(),
      } as unknown as PodOsSession;
      vi.when(mockSession.authenticatedFetch)
        .calledWith("https://pod.test/resource", expect.anything())
        .thenResolveOnce({
          ok: true,
          status: 200,
          statusText: "OK",
          headers: new Headers({
            "Content-Type": "text/turtle",
          }),
          text: () =>
            Promise.resolve(
              '<https://pod.test/resource#it> <https://pod.test/vocab/predicate> "literal value" .',
            ),
        } as Response);
      const internalStore = graph();
      const store = new Store(mockSession, undefined, undefined, internalStore);
      await store.fetch("https://pod.test/resource#it");

      // and the next time it is fetched, the document returns updated data
      vi.when(mockSession.authenticatedFetch)
        .calledWith("https://pod.test/resource", expect.anything())
        .thenResolveOnce({
          ok: true,
          status: 200,
          statusText: "OK",
          headers: new Headers({
            "Content-Type": "text/turtle",
          }),
          text: () =>
            Promise.resolve(
              '<https://pod.test/resource#it> <https://pod.test/vocab/predicate> "updated value" .',
            ),
        } as Response);

      // when the document is refreshed
      await store.refreshDocument("https://pod.test/resource#it");
      // then the document is re-fetched
      expect(mockSession.authenticatedFetch).toHaveBeenCalledTimes(2);
      // and the store contains updated data only
      expect(
        internalStore.statementsMatching(
          null,
          null,
          null,
          sym("https://pod.test/resource"),
        ),
      ).toEqual([
        {
          graph: {
            classOrder: 5,
            termType: "NamedNode",
            value: "https://pod.test/resource",
          },
          object: {
            classOrder: 1,
            datatype: {
              classOrder: 5,
              termType: "NamedNode",
              value: "http://www.w3.org/2001/XMLSchema#string",
            },
            isVar: 0,
            language: "",
            termType: "Literal",
            value: "updated value",
          },
          predicate: {
            classOrder: 5,
            termType: "NamedNode",
            value: "https://pod.test/vocab/predicate",
          },
          subject: {
            classOrder: 5,
            termType: "NamedNode",
            value: "https://pod.test/resource#it",
          },
        },
      ]);
    });

    it("re-fetches the metadata document of a non-rdf resource", async () => {
      // given a non-rdf document and the respective meta file has been fetched
      const mockSession = {
        authenticatedFetch: vi.fn(),
      } as unknown as PodOsSession;

      vi.when(mockSession.authenticatedFetch)
        .calledWith("https://pod.test/report.pdf", expect.anything())
        .thenResolve({
          ok: true,
          status: 200,
          statusText: "OK",
          headers: new Headers({
            "Content-Type": "application/pdf",
            Link: '<https://pod.test/report.pdf.meta>; rel="describedby"',
          }),
        } as Response);

      vi.when(mockSession.authenticatedFetch)
        .calledWith("https://pod.test/report.pdf.meta", expect.anything())
        .thenResolve({
          ok: true,
          status: 200,
          statusText: "OK",
          headers: new Headers({
            "Content-Type": "text/turtle",
          }),
          text: () =>
            Promise.resolve(
              '<https://pod.test/report.pdf> <http://purl.org/dc/terms/title> "Annual Report" .',
            ),
        } as Response);

      const internalStore = graph();
      const store = new Store(mockSession, undefined, undefined, internalStore);

      await store.fetch("https://pod.test/report.pdf");

      // and the next time the meta document is fetched, it returns updated data
      vi.when(mockSession.authenticatedFetch)
        .calledWith("https://pod.test/report.pdf.meta", expect.anything())
        .thenResolve({
          ok: true,
          status: 200,
          statusText: "OK",
          headers: new Headers({
            "Content-Type": "text/turtle",
          }),
          text: () =>
            Promise.resolve(
              '<https://pod.test/report.pdf> <http://purl.org/dc/terms/title> "Updated Report" .',
            ),
        } as Response);

      // when the document is refreshed
      await store.refreshDocument("https://pod.test/report.pdf");
      // then the document is re-fetched
      expect(mockSession.authenticatedFetch).toHaveBeenCalledTimes(3);
      // and the store contains updated data only
      expect(
        internalStore.holds(
          sym("https://pod.test/report.pdf"),
          sym("http://purl.org/dc/terms/title"),
          lit("Annual Report"),
        ),
      ).toBe(false);
      expect(
        internalStore.holds(
          sym("https://pod.test/report.pdf"),
          sym("http://purl.org/dc/terms/title"),
          lit("Updated Report"),
        ),
      ).toBe(true);
    });

    it("re-fetches nothing for non-rdf documents without linked metadata", async () => {
      // given a non-rdf document without meta has been fetched
      const mockSession = {
        authenticatedFetch: vi.fn(),
      } as unknown as PodOsSession;

      vi.when(mockSession.authenticatedFetch)
        .calledWith("https://pod.test/report.pdf", expect.anything())
        .thenResolve({
          ok: true,
          status: 200,
          statusText: "OK",
          headers: new Headers({
            "Content-Type": "application/pdf",
          }),
        } as Response);

      const internalStore = graph();
      const store = new Store(mockSession, undefined, undefined, internalStore);

      await store.fetch("https://pod.test/report.pdf");
      (mockSession.authenticatedFetch as Mock).mockReset();

      // when the document is refreshed
      await store.refreshDocument("https://pod.test/report.pdf");
      // then no additional fetch occurs
      expect(mockSession.authenticatedFetch).not.toHaveBeenCalled();
    });
  });

  describe("fetch all", () => {
    it("fetches and parses turtle data", async () => {
      // given
      const mockSession = {
        authenticatedFetch: vi.fn(),
      } as unknown as PodOsSession;
      vi.when(mockSession.authenticatedFetch)
        .calledWith("https://pod.test/resource1", expect.anything())
        .thenResolve({
          ok: true,
          status: 200,
          statusText: "OK",
          headers: new Headers({
            "Content-Type": "text/turtle",
          }),
          text: () =>
            Promise.resolve(
              '<https://pod.test/resource1#it> <https://pod.test/vocab/predicate> "literal value 1" .',
            ),
        } as Response);
      vi.when(mockSession.authenticatedFetch)
        .calledWith("https://pod.test/resource2", expect.anything())
        .thenResolve({
          ok: true,
          status: 200,
          statusText: "OK",
          headers: new Headers({
            "Content-Type": "text/turtle",
          }),
          text: () =>
            Promise.resolve(
              '<https://pod.test/resource2#it> <https://pod.test/vocab/predicate> "literal value 2" .',
            ),
        } as Response);
      const internalStore = graph();
      const store = new Store(mockSession, undefined, undefined, internalStore);
      // when
      await store.fetchAll([
        "https://pod.test/resource1",
        "https://pod.test/resource2",
      ]);
      // then
      expect(
        internalStore.statementsMatching(
          null,
          null,
          null,
          sym("https://pod.test/resource1"),
        ),
      ).toEqual([
        {
          graph: {
            classOrder: 5,
            termType: "NamedNode",
            value: "https://pod.test/resource1",
          },
          object: {
            classOrder: 1,
            datatype: {
              classOrder: 5,
              termType: "NamedNode",
              value: "http://www.w3.org/2001/XMLSchema#string",
            },
            isVar: 0,
            language: "",
            termType: "Literal",
            value: "literal value 1",
          },
          predicate: {
            classOrder: 5,
            termType: "NamedNode",
            value: "https://pod.test/vocab/predicate",
          },
          subject: {
            classOrder: 5,
            termType: "NamedNode",
            value: "https://pod.test/resource1#it",
          },
        },
      ]);
      expect(
        internalStore.statementsMatching(
          null,
          null,
          null,
          sym("https://pod.test/resource2"),
        ),
      ).toEqual([
        {
          graph: {
            classOrder: 5,
            termType: "NamedNode",
            value: "https://pod.test/resource2",
          },
          object: {
            classOrder: 1,
            datatype: {
              classOrder: 5,
              termType: "NamedNode",
              value: "http://www.w3.org/2001/XMLSchema#string",
            },
            isVar: 0,
            language: "",
            termType: "Literal",
            value: "literal value 2",
          },
          predicate: {
            classOrder: 5,
            termType: "NamedNode",
            value: "https://pod.test/vocab/predicate",
          },
          subject: {
            classOrder: 5,
            termType: "NamedNode",
            value: "https://pod.test/resource2#it",
          },
        },
      ]);
    });

    it("fetches data from second resource even if first failed", async () => {
      // given
      const mockSession = {
        authenticatedFetch: vi.fn(),
      } as unknown as PodOsSession;
      vi.when(mockSession.authenticatedFetch)
        .calledWith("https://pod.test/resource1", expect.anything())
        .thenResolve({
          ok: false,
          status: 500,
          statusText: "Internal Server Error",
          headers: new Headers({
            "Content-Type": "text/plain",
          }),
          text: () => Promise.resolve("Internal Server Error"),
        } as Response);
      vi.when(mockSession.authenticatedFetch)
        .calledWith("https://pod.test/resource2", expect.anything())
        .thenResolve({
          ok: true,
          status: 200,
          statusText: "OK",
          headers: new Headers({
            "Content-Type": "text/turtle",
          }),
          text: () =>
            Promise.resolve(
              '<https://pod.test/resource2#it> <https://pod.test/vocab/predicate> "literal value 2" .',
            ),
        } as Response);
      const internalStore = graph();
      const store = new Store(mockSession, undefined, undefined, internalStore);
      // when
      const result = await store.fetchAll([
        "https://pod.test/resource1",
        "https://pod.test/resource2",
      ]);
      // then
      expect(result.length).toBe(2);
      expect(result[0].status).toBe("rejected");
      expect(result[1].status).toBe("fulfilled");
      expect(
        internalStore.statementsMatching(
          null,
          null,
          null,
          sym("https://pod.test/resource2"),
        ),
      ).toEqual([
        {
          graph: {
            classOrder: 5,
            termType: "NamedNode",
            value: "https://pod.test/resource2",
          },
          object: {
            classOrder: 1,
            datatype: {
              classOrder: 5,
              termType: "NamedNode",
              value: "http://www.w3.org/2001/XMLSchema#string",
            },
            isVar: 0,
            language: "",
            termType: "Literal",
            value: "literal value 2",
          },
          predicate: {
            classOrder: 5,
            termType: "NamedNode",
            value: "https://pod.test/vocab/predicate",
          },
          subject: {
            classOrder: 5,
            termType: "NamedNode",
            value: "https://pod.test/resource2#it",
          },
        },
      ]);
    });
  });

  describe("get", () => {
    it("returns a new read-only Thing", async () => {
      const mockSession = {
        authenticatedFetch: vi.fn(),
      } as unknown as PodOsSession;

      vi.when(mockSession.authenticatedFetch)
        .calledWith("https://pod.test/resource", expect.anything())
        .thenResolve({
          ok: true,
          status: 200,
          statusText: "OK",
          headers: new Headers({
            "Content-Type": "text/turtle",
            "wac-allow": 'user="read",public="read"',
            "accept-patch": "application/sparql-update",
          }),
          text: () =>
            Promise.resolve(
              '<https://pod.test/resource#it> <https://pod.test/vocab/predicate> "literal value" .',
            ),
        } as Response);

      const store = new Store(mockSession);

      await store.fetch("https://pod.test/resource");

      const result = store.get("https://pod.test/resource");

      expect(result).toBeInstanceOf(Thing);
      expect(result.uri).toEqual("https://pod.test/resource");
      expect(result.editable).toBe(false);
    });

    it("returns an editable Thing", async () => {
      const mockSession = {
        authenticatedFetch: vi.fn(),
      } as unknown as PodOsSession;

      vi.when(mockSession.authenticatedFetch)
        .calledWith("https://pod.test/resource", expect.anything())
        .thenResolve({
          ok: true,
          status: 200,
          statusText: "OK",
          headers: new Headers({
            "Content-Type": "text/turtle",
            "wac-allow": 'user="read write append control",public="read"',
            "accept-patch": "application/sparql-update",
          }),
          text: () =>
            Promise.resolve(
              '<https://pod.test/resource#it> <https://pod.test/vocab/predicate> "literal value" .',
            ),
        } as Response);

      const store = new Store(mockSession);

      await store.fetch("https://pod.test/resource");

      const result = store.get("https://pod.test/resource");

      expect(result.editable).toBe(true);
    });
  });

  describe("add property value", () => {
    it("sends sparql insert via updater", async () => {
      const fetchMock = vi.fn();
      const mockSession = {
        authenticatedFetch: fetchMock,
      } as unknown as PodOsSession;
      vi.when(fetchMock)
        .calledWith("https://pod.test/resource", expect.anything())
        .thenResolve({
          ok: true,
          status: 200,
          statusText: "OK",
          headers: new Headers({
            "Content-Type": "text/turtle",
            "wac-allow": 'user="read write append control",public="read"',
            "accept-patch": "application/sparql-update",
          }),
          text: () =>
            Promise.resolve(
              '<https://pod.test/resource#it> <https://pod.test/vocab/predicate> "literal value" .',
            ),
        } as Response);
      const store = new Store(mockSession);
      await store.fetch("https://pod.test/resource");
      const thing = store.get("https://pod.test/resource");
      await store.addPropertyValue(
        thing,
        "https://vocab.example#property",
        "the value",
      );
      thenSparqlUpdateIsSentToUrl(
        fetchMock,
        "https://pod.test/resource",
        `
      INSERT DATA {
        <https://pod.test/resource>
          <https://vocab.example#property> "the value" .
      }`,
      );
    });

    it("updates the description resource if target is non-RDF document", async () => {
      const fetchMock = vi.fn();
      const mockSession = {
        authenticatedFetch: fetchMock,
      } as unknown as PodOsSession;
      // given a non-RDF resource can be fetched and links to a description resource
      vi.when(fetchMock)
        .calledWith("https://pod.test/resource.pdf", expect.anything())
        .thenResolve({
          ok: true,
          status: 200,
          statusText: "OK",
          headers: new Headers({
            "Content-Type": "application/pdf",
            "wac-allow": 'user="read write append control",public="read"',
            "accept-patch": "application/sparql-update",
            link: '<https://pod.test/resource.pdf.meta>; rel="describedby"',
          }),
          text: () => Promise.resolve(""),
        } as Response);
      // and the description resource can be fetched and is writable
      vi.when(fetchMock)
        .calledWith("https://pod.test/resource.pdf.meta", expect.anything())
        .thenResolve({
          ok: true,
          status: 200,
          statusText: "OK",
          headers: new Headers({
            "Content-Type": "text/turtle",
            "wac-allow": 'user="read write append control",public="read"',
            "accept-patch": "application/sparql-update",
          }),
          text: () => Promise.resolve(""),
        } as Response);
      // and the store already fetched the resource (and implicitly the description resource)
      const store = new Store(mockSession);
      await store.fetch("https://pod.test/resource.pdf");

      // when a property is added to the resource
      const thing = store.get("https://pod.test/resource.pdf#thing");
      await store.addPropertyValue(
        thing,
        "https://vocab.example#property",
        "the value",
      );
      // then the update targets the description resource
      thenSparqlUpdateIsSentToUrl(
        fetchMock,
        "https://pod.test/resource.pdf.meta",
        `
      INSERT DATA {
        <https://pod.test/resource.pdf#thing>
          <https://vocab.example#property> "the value" .
      }`,
      );
    });

    it("throws an error if document to update could not be determined", async () => {
      const fetchMock = vi.fn();
      const mockSession = {
        authenticatedFetch: fetchMock,
      } as unknown as PodOsSession;
      // given a non-RDF resource can be fetched but does not link to a description resource
      vi.when(fetchMock)
        .calledWith("https://pod.test/resource.pdf", expect.anything())
        .thenResolve({
          ok: true,
          status: 200,
          statusText: "OK",
          headers: new Headers({
            "Content-Type": "application/pdf",
            "wac-allow": 'user="read write append control",public="read"',
            "accept-patch": "application/sparql-update",
          }),
          text: () => Promise.resolve(""),
        } as Response);
      // and the store already fetched the resource
      const store = new Store(mockSession);
      await store.fetch("https://pod.test/resource.pdf");

      // when a property is added to the resource
      const thing = store.get("https://pod.test/resource.pdf#thing");
      const promise = store.addPropertyValue(
        thing,
        "https://vocab.example#property",
        "the value",
      );
      // then an error is thrown
      // noinspection ES6RedundantAwait (await is a MUST https://vitest.dev/guide/learn/async.html#resolves-and-rejects)
      await expect(promise).rejects.toThrow(
        "Could not determine document to update",
      );
    });
  });

  describe("edit property value", () => {
    it("sends sparql delete and insert via updater", async () => {
      const fetchMock = vi.fn();
      const mockSession = {
        authenticatedFetch: fetchMock,
      } as unknown as PodOsSession;
      vi.when(fetchMock)
        .calledWith("https://pod.test/resource", expect.anything())
        .thenResolve({
          ok: true,
          status: 200,
          statusText: "OK",
          headers: new Headers({
            "Content-Type": "text/turtle",
            "wac-allow": 'user="read write append control",public="read"',
            "accept-patch": "application/sparql-update",
          }),
          text: () =>
            Promise.resolve(
              '<https://pod.test/resource#it> <https://pod.test/vocab/predicate> "literal value" .',
            ),
        } as Response);
      const store = new Store(mockSession);
      await store.fetch("https://pod.test/resource#it");
      const thing = store.get("https://pod.test/resource#it");
      await store.editPropertyValue(
        thing,
        "https://pod.test/vocab/predicate",
        "literal value",
        "updated value",
      );
      thenSparqlUpdateIsSentToUrl(
        fetchMock,
        "https://pod.test/resource",
        `DELETE DATA {
        <https://pod.test/resource#it>
          <https://pod.test/vocab/predicate> "literal value" .
      };
      INSERT DATA {
        <https://pod.test/resource#it>
          <https://pod.test/vocab/predicate> "updated value" .
      }`,
      );
    });
  });

  describe("add relation", () => {
    it("sends sparql insert via updater", async () => {
      const fetchMock = vi.fn();
      const mockSession = {
        authenticatedFetch: fetchMock,
      } as unknown as PodOsSession;
      vi.when(fetchMock)
        .calledWith("https://pod.test/resource", expect.anything())
        .thenResolve({
          ok: true,
          status: 200,
          statusText: "OK",
          headers: new Headers({
            "Content-Type": "text/turtle",
            "wac-allow": 'user="read write append control",public="read"',
            "accept-patch": "application/sparql-update",
          }),
          text: () =>
            Promise.resolve(
              '<https://pod.test/resource#it> <https://pod.test/vocab/predicate> "literal value" .',
            ),
        } as Response);
      const store = new Store(mockSession);
      await store.fetch("https://pod.test/resource");
      const thing = store.get("https://pod.test/resource");
      await store.addRelation(
        thing,
        "https://vocab.example#property",
        "https://pod.test/other-resource",
      );
      thenSparqlUpdateIsSentToUrl(
        fetchMock,
        "https://pod.test/resource",
        `
      INSERT DATA {
        <https://pod.test/resource>
          <https://vocab.example#property> <https://pod.test/other-resource> .
      }`,
      );
    });

    it("updates the description resource if target is non-RDF document", async () => {
      const fetchMock = vi.fn();
      const mockSession = {
        authenticatedFetch: fetchMock,
      } as unknown as PodOsSession;
      // given a non-RDF resource can be fetched and links to a description resource
      vi.when(fetchMock)
        .calledWith("https://pod.test/resource.pdf", expect.anything())
        .thenResolve({
          ok: true,
          status: 200,
          statusText: "OK",
          headers: new Headers({
            "Content-Type": "application/pdf",
            "wac-allow": 'user="read write append control",public="read"',
            "accept-patch": "application/sparql-update",
            link: '<https://pod.test/resource.pdf.meta>; rel="describedby"',
          }),
          text: () => Promise.resolve(""),
        } as Response);
      // and the description resource can be fetched and is writable
      vi.when(fetchMock)
        .calledWith("https://pod.test/resource.pdf.meta", expect.anything())
        .thenResolve({
          ok: true,
          status: 200,
          statusText: "OK",
          headers: new Headers({
            "Content-Type": "text/turtle",
            "wac-allow": 'user="read write append control",public="read"',
            "accept-patch": "application/sparql-update",
          }),
          text: () => Promise.resolve(""),
        } as Response);
      // and the store already fetched the resource (and implicitly the description resource)
      const store = new Store(mockSession);
      await store.fetch("https://pod.test/resource.pdf");

      // when a relation is added
      const thing = store.get("https://pod.test/resource.pdf#thing");
      await store.addRelation(
        thing,
        "https://vocab.example#property",
        "https://pod.test/other-resource",
      );
      // then the update targets the description resource
      thenSparqlUpdateIsSentToUrl(
        fetchMock,
        "https://pod.test/resource.pdf.meta",
        `
      INSERT DATA {
        <https://pod.test/resource.pdf#thing>
          <https://vocab.example#property> <https://pod.test/other-resource> .
      }`,
      );
    });

    it("throws an error if document to update could not be determined", async () => {
      const fetchMock = vi.fn();
      const mockSession = {
        authenticatedFetch: fetchMock,
      } as unknown as PodOsSession;
      // given a non-RDF resource can be fetched but does not link to a description resource
      vi.when(fetchMock)
        .calledWith("https://pod.test/resource.pdf", expect.anything())
        .thenResolve({
          ok: true,
          status: 200,
          statusText: "OK",
          headers: new Headers({
            "Content-Type": "application/pdf",
            "wac-allow": 'user="read write append control",public="read"',
            "accept-patch": "application/sparql-update",
          }),
          text: () => Promise.resolve(""),
        } as Response);
      // and the store already fetched the resource
      const store = new Store(mockSession);
      await store.fetch("https://pod.test/resource.pdf");

      // when a relation is added
      const thing = store.get("https://pod.test/resource.pdf#thing");
      const promise = store.addRelation(
        thing,
        "https://vocab.example#property",
        "https://pod.test/other-resource",
      );
      // then an error is thrown
      // noinspection ES6RedundantAwait (await is a MUST https://vitest.dev/guide/learn/async.html#resolves-and-rejects)
      await expect(promise).rejects.toThrow(
        "Could not determine document to update",
      );
    });
  });

  describe("add new thing", () => {
    it("sends sparql insert via updater", async () => {
      const fetchMock = vi.fn();
      const mockSession = {
        authenticatedFetch: fetchMock,
      } as unknown as PodOsSession;
      vi.when(fetchMock)
        .calledWith("https://pod.test/new-thing", expect.anything())
        .thenResolve({
          ok: true,
          status: 404,
          statusText: "Not found",
          headers: new Headers({
            "Content-Type": "text/plain",
            "wac-allow": 'user="read write append control",public="read"',
            "accept-patch": "application/sparql-update",
            allow: "PATCH, PUT",
          }),
          text: () => Promise.resolve("Not found"),
        } as Response);

      const store = new Store(mockSession);
      await store.addNewThing(
        "https://pod.test/new-thing#it",
        "A new thing",
        "https://vocab.example/Thing",
      );

      thenSparqlUpdateIsSentToUrl(
        fetchMock,
        "https://pod.test/new-thing",
        `
      INSERT DATA {
        <https://pod.test/new-thing#it>
          <http://www.w3.org/1999/02/22-rdf-syntax-ns#type> <https://vocab.example/Thing> ;
          <http://www.w3.org/2000/01/rdf-schema#label> "A new thing" .
      }`,
      );
    });

    it("creates an update without type, if no type is given", async () => {
      const fetchMock = vi.fn();
      const mockSession = {
        authenticatedFetch: fetchMock,
      } as unknown as PodOsSession;
      vi.when(fetchMock)
        .calledWith("https://pod.test/new-thing", expect.anything())
        .thenResolve({
          ok: true,
          status: 404,
          statusText: "Not found",
          headers: new Headers({
            "Content-Type": "text/plain",
            "wac-allow": 'user="read write append control",public="read"',
            "accept-patch": "application/sparql-update",
            allow: "PATCH, PUT",
          }),
          text: () => Promise.resolve("Not found"),
        } as Response);

      const store = new Store(mockSession);
      await store.addNewThing(
        "https://pod.test/new-thing#it",
        "A new thing without a type",
      );

      thenSparqlUpdateIsSentToUrl(
        fetchMock,
        "https://pod.test/new-thing",
        `
      INSERT DATA {
        <https://pod.test/new-thing#it>
          <http://www.w3.org/2000/01/rdf-schema#label> "A new thing without a type" .
      }`,
      );
    });
  });

  describe("findTypes", () => {
    let store: Store;
    beforeEach(() => {
      const internalStore = graph();
      store = new Store(
        {} as PodOsSession,
        undefined,
        undefined,
        internalStore,
      );
      internalStore.addAll([
        quad(
          sym("http://recipe.test/1"),
          sym("http://www.w3.org/1999/02/22-rdf-syntax-ns#type"),
          sym("http://schema.org/Recipe"),
        ),
        quad(
          sym("http://recipe.test/RecipeClass"),
          sym("http://www.w3.org/2000/01/rdf-schema#subClassOf"),
          sym("http://schema.org/Recipe"),
        ),
        quad(
          sym("http://recipe.test/2"),
          sym("http://www.w3.org/1999/02/22-rdf-syntax-ns#type"),
          sym("http://recipe.test/RecipeClass"),
        ),
        quad(
          sym("http://movie.test/1"),
          sym("http://www.w3.org/1999/02/22-rdf-syntax-ns#type"),
          sym("http://movie.test/MovieClass"),
        ),
        quad(
          blankNode("1"),
          sym("http://www.w3.org/1999/02/22-rdf-syntax-ns#type"),
          sym("http://schema.org/Recipe"),
        ),
      ]);
    });

    it("finds types of a URI", () => {
      const recipe1classes = store.findTypes("http://recipe.test/1");
      expect(recipe1classes).toEqual(["http://schema.org/Recipe"]);
      const recipe2classes = store.findTypes("http://recipe.test/2");
      expect(recipe2classes).toContain("http://schema.org/Recipe");
      expect(recipe2classes).toContain("http://recipe.test/RecipeClass");
      expect(recipe2classes).not.toContain(["http://movie.test/MovieClass"]);
    });

    it("supports named nodes as argument", () => {
      const recipe1classes = store.findTypes(sym("http://recipe.test/1"));
      expect(recipe1classes).toEqual(["http://schema.org/Recipe"]);
    });

    it("supports blank nodes as argument", () => {
      const classes = store.findTypes(blankNode("1"));
      expect(classes).toEqual(["http://schema.org/Recipe"]);
    });
  });

  describe("preferencesQuery", () => {
    it("instantiates PreferencesQuery using provided internal store", () => {
      const internalStore = graph();
      const store = new Store(
        {} as PodOsSession,
        undefined,
        undefined,
        internalStore,
      );
      const webId = "https://pod.test/alice/profile/card#me";
      const preferencesDoc = "https://pod.test/alice/settings/prefs.ttl";
      internalStore.add(
        sym(webId),
        sym("http://www.w3.org/ns/solid/terms#privateTypeIndex"),
        sym("https://pod.test/alice/settings/privateTypeIndex.ttl"),
        sym(preferencesDoc),
      );
      const query = store.preferencesQuery(webId, preferencesDoc);
      const result = query.queryPrivateTypeIndex();
      expect(result).toEqual(
        sym("https://pod.test/alice/settings/privateTypeIndex.ttl"),
      );
    });

    it("supports named nodes as arguments", () => {
      const internalStore = graph();
      const store = new Store(
        {} as PodOsSession,
        undefined,
        undefined,
        internalStore,
      );
      const webIdNode = sym("https://pod.test/alice/profile/card#me");
      const preferencesDocNode = sym(
        "https://pod.test/alice/settings/prefs.ttl",
      );
      internalStore.add(
        webIdNode,
        sym("http://www.w3.org/ns/solid/terms#privateTypeIndex"),
        sym("https://pod.test/alice/settings/privateTypeIndex.ttl"),
        preferencesDocNode,
      );
      const query = store.preferencesQuery(webIdNode, preferencesDocNode);
      const result = query.queryPrivateTypeIndex();
      expect(result).toEqual(
        sym("https://pod.test/alice/settings/privateTypeIndex.ttl"),
      );
    });
  });

  describe("profileQuery", () => {
    it("instantiates ProfileQuery using provided internal store", () => {
      const internalStore = graph();
      const store = new Store(
        {} as PodOsSession,
        undefined,
        undefined,
        internalStore,
      );
      const webId = "https://pod.test/alice/profile/card#me";
      internalStore.add(
        sym(webId),
        sym("http://www.w3.org/ns/solid/terms#publicTypeIndex"),
        sym("https://pod.test/alice/settings/publicTypeIndex.ttl"),
        sym(webId).doc(),
      );
      const query = store.profileQuery(webId);
      const result = query.queryPublicTypeIndex();
      expect(result).toEqual(
        sym("https://pod.test/alice/settings/publicTypeIndex.ttl"),
      );
    });

    it("supports named node as argument", () => {
      const internalStore = graph();
      const store = new Store(
        {} as PodOsSession,
        undefined,
        undefined,
        internalStore,
      );
      const webIdNode = sym("https://pod.test/alice/profile/card#me");
      internalStore.add(
        webIdNode,
        sym("http://www.w3.org/ns/solid/terms#publicTypeIndex"),
        sym("https://pod.test/alice/settings/publicTypeIndex.ttl"),
        webIdNode.doc(),
      );
      const query = store.profileQuery(webIdNode);
      const result = query.queryPublicTypeIndex();
      expect(result).toEqual(
        sym("https://pod.test/alice/settings/publicTypeIndex.ttl"),
      );
    });
  });
});

export function thenSparqlUpdateIsSentToUrl(
  fetchMock: Mock,
  url: string,
  query: string,
) {
  expect(fetchMock).toHaveBeenCalled();

  const parser = new SparqlParser();

  const calls = fetchMock.mock.calls;
  const sparqlUpdateCall = calls.find(
    (it) => it[0] === url && it[1].method === "PATCH",
  );

  expect(
    sparqlUpdateCall,
    `PATCH request to ${url} expected but not found.`,
  ).toBeDefined();

  const body = sparqlUpdateCall![1].body;
  const actualQuery = parser.parse(body) as Update;
  const expectedQuery = parser.parse(query) as Update;
  expect(actualQuery).toEqual(expectedQuery);
}
