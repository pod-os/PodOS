import {
  ExtendedResponse,
  Fetcher,
  graph,
  IndexedFormula,
  lit,
  NamedNode,
  st,
  Statement,
  sym,
  UpdateManager,
} from "rdflib";
import { PodOsSession } from "./authentication";
import { Thing } from "./thing";
import {
  executeUpdate,
  ModuleConfig,
  PreferencesQuery,
  ProfileQuery,
  UpdateOperation,
} from "@solid-data-modules/rdflib-utils";
import {
  AssumeAlwaysOnline,
  NoOfflineCache,
  OfflineCache,
  OfflineCapableFetcher,
  OnlineStatus,
} from "./offline-cache";
import {
  distinctUntilChanged,
  filter,
  map,
  merge,
  Observable,
  startWith,
  Subject,
} from "rxjs";
import {
  BlankNode,
  Quad,
  Quad_Graph,
  Quad_Object,
  Quad_Predicate,
  Quad_Subject,
  Term,
} from "rdflib/lib/tf-types";
import { iana, internal } from "./namespaces";
export { Quad } from "rdflib/lib/tf-types";

/**
 * The Store contains all data that is known locally.
 * It can be used to fetch additional data from the web and also update data and sync it back to editable resources.
 */
export class Store {
  private readonly fetcher: Fetcher;
  private readonly updater: UpdateManager;
  additions$: Subject<Quad>;
  removals$: Subject<Quad>;

  private readonly internalStore: IndexedFormula;

  constructor(
    session: PodOsSession,
    offlineCache: OfflineCache = new NoOfflineCache(),
    onlineStatus: OnlineStatus = new AssumeAlwaysOnline(),
    internalStore: IndexedFormula = graph(),
  ) {
    this.internalStore = internalStore;
    this.fetcher = new OfflineCapableFetcher(this.internalStore, {
      fetch: session.authenticatedFetch,
      offlineCache,
      isOnline: onlineStatus.isOnline,
    });
    this.updater = new UpdateManager(this.internalStore);
    this.additions$ = new Subject<Quad>();
    this.removals$ = new Subject<Quad>();
    this.internalStore.addDataCallback((quad) => this.additions$.next(quad));
    this.internalStore.addDataRemovalCallback((quad) =>
      this.removals$.next(quad),
    );
  }

  readonly DESCRIBEDBY = iana("describedby");

  /**
   * Fetch data for the given URI to the internalStore.
   * If the response includes a Link header with rel="describedby",
   * the metadata document will also be fetched automatically.
   * @param uri
   */
  async fetch(uri: string) {
    const response: ExtendedResponse = await this.fetcher.load(sym(uri), {
      // explicitly omit credentials due to
      // https://github.com/pod-os/PodOS/issues/17
      credentials: "omit",
    });

    // Auto-follow describedby link already parsed from Link headers by rdflib
    const descriptionResourceUri = this.internalStore.any(
      sym(uri),
      this.DESCRIBEDBY,
      null,
      response.req,
    );
    if (descriptionResourceUri) {
      try {
        await this.fetcher.load(sym(descriptionResourceUri.value), {
          credentials: "omit",
        });
      } catch {
        // Gracefully ignore failures to fetch metadata documents
      } finally {
        this.internalStore.add(
          sym(uri),
          this.DESCRIBEDBY,
          sym(descriptionResourceUri.value),
          internal(),
        );
      }
    }
  }

  /**
   * Force re-fetches the RDF document of the given thing
   * @param uri The URI of the thing whose document to refresh
   */
  async refreshDocument(uri: string) {
    const rdfDocument = this.get(uri).rdfDocument();
    if (!rdfDocument) return;
    await this.fetcher.load(sym(rdfDocument), {
      // explicitly omit credentials due to
      // https://github.com/pod-os/PodOS/issues/17
      credentials: "omit",
      force: true,
      clearPreviousData: true,
    });
  }

  /**
   * Fetch all the given URIs in parallel and put the data to the internalStore
   * @param uris
   */
  fetchAll(uris: string[]) {
    const responses = uris.map((uri) => this.fetch(uri));
    return Promise.allSettled(responses);
  }

  /**
   * Retrieve the thing identified by the given URI from the internalStore
   * @param uri
   */
  get(uri: string) {
    const editable = !!this.updater.editable(uri);
    return new Thing(uri, this, editable);
  }

  /**
   * Adds a new value to the property of the given thing
   * @param thing
   * @param property
   * @param value
   */
  async addPropertyValue(thing: Thing, property: string, value: string) {
    const docUrl = this.determineDocumentToUpdate(thing);
    return this.insert(
      st(sym(thing.uri), sym(property), lit(value), sym(docUrl)),
    );
  }

  /**
   * Updates the value of the given property of the given thing to the new value
   * @param thing
   * @param property
   * @param oldValue
   * @param newValue
   */
  async editPropertyValue(
    thing: Thing,
    property: string,
    oldValue: string,
    newValue: string,
  ) {
    const docUrl = this.determineDocumentToUpdate(thing);
    const remove = st(
      sym(thing.uri),
      sym(property),
      lit(oldValue),
      sym(docUrl),
    );
    const insert = st(
      sym(thing.uri),
      sym(property),
      lit(newValue),
      sym(docUrl),
    );
    return this.updater.update([remove], [insert], undefined, false, {
      // explicitly omit credentials due to
      // https://github.com/pod-os/PodOS/issues/17
      credentials: "omit",
    });
  }

  private insert(statement: Statement) {
    return this.updater.update([], [statement], undefined, false, {
      // explicitly omit credentials due to
      // https://github.com/pod-os/PodOS/issues/17
      credentials: "omit",
    });
  }

  /**
   * Adds a new relation (link) from the thing to the given uri using the property
   * @param thing
   * @param property
   * @param uri
   */
  async addRelation(
    thing: Thing,
    property: string,
    uri: string,
  ): Promise<void> {
    const docUrl = this.determineDocumentToUpdate(thing);
    return this.insert(
      st(sym(thing.uri), sym(property), sym(uri), sym(docUrl)),
    );
  }

  private determineDocumentToUpdate(thing: Thing) {
    const docUrl = thing.rdfDocument();
    if (!docUrl) {
      throw new Error("Could not determine document to update");
    }
    return docUrl;
  }

  async addNewThing(uri: string, name: string, type?: string): Promise<void> {
    const typeInsertion = type
      ? [
          st(
            sym(uri),
            sym("http://www.w3.org/1999/02/22-rdf-syntax-ns#type"),
            sym(type),
            sym(uri).doc(),
          ),
        ]
      : [];

    const insertions = [
      ...typeInsertion,
      st(
        sym(uri),
        sym("http://www.w3.org/2000/01/rdf-schema#label"),
        lit(name),
        sym(uri).doc(),
      ),
    ];
    await this.updater.update([], insertions, undefined, false, {
      // explicitly omit credentials due to
      // https://github.com/pod-os/PodOS/issues/17
      credentials: "omit",
    });
  }

  async executeUpdate(operation: UpdateOperation) {
    await executeUpdate(this.fetcher, this.updater, operation);
  }

  flagAuthorizationMetadata() {
    this.updater.flagAuthorizationMetadata();
  }

  loadModule<T>(module: PodOsModule<T>) {
    return new module.default({
      store: this.internalStore,
      fetcher: this.fetcher,
      updater: this.updater,
    });
  }

  /**
   * Finds instances of the given class or its sub-classes
   * @param {string} classUri
   * @returns {string[]} An array of URIs
   */
  findMembers(classUri: string): string[] {
    return Object.keys(this.internalStore.findMemberURIs(sym(classUri)));
  }

  /**
   * Get an Observable that will push new results from {@link findMembers} when it changes
   * @param {string} classUri
   * @returns {Observable<string[]>} Observable that pushes an array of URIs of instances of the given class or its sub-classes
   */
  observeFindMembers(classUri: string): Observable<string[]> {
    return merge(this.additions$, this.removals$).pipe(
      filter(
        (quad) =>
          quad.predicate.value ==
            "http://www.w3.org/1999/02/22-rdf-syntax-ns#type" ||
          quad.predicate.value ==
            "http://www.w3.org/2000/01/rdf-schema#subClassOf",
      ),
      map(() => this.findMembers(classUri)),
      startWith(this.findMembers(classUri)),
      distinctUntilChanged((prev, curr) => prev.length === curr.length),
    );
  }

  /**
   * Finds types of the given resource
   *
   * @param {string|NamedNode|BlankNode} uri String or RDF/JS object
   * @returns {string[]} An array of URIs of types
   */
  findTypes(uri: string | NamedNode | BlankNode): string[] {
    if (typeof uri === "string") uri = sym(uri);
    return Object.keys(this.internalStore.findTypeURIs(uri));
  }

  /**
   * Determines whether the store includes a certain quad pattern, returning true or false as appropriate.
   *
   * @param {Quad_Subject|null|undefined} subject
   * @param {Quad_Predicate|null|undefined} predicate
   * @param {Quad_Object|null|undefined} object
   * @param {Quad_Graph|null|undefined} graph
   * @returns {boolean} Whether the store includes the quad pattern
   */
  holds(
    subject?: Quad_Subject | null | undefined,
    predicate?: Quad_Predicate | null | undefined,
    object?: Quad_Object | null | undefined,
    graph?: Quad_Graph | null | undefined,
  ): boolean {
    return this.internalStore.holds(subject, predicate, object, graph);
  }

  /**
   * Statements matching the provided quad pattern
   *
   * @param {Quad_Subject|null|undefined} subject
   * @param {Quad_Predicate|null|undefined} predicate
   * @param {Quad_Object|null|undefined} object
   * @param {Quad_Graph|null|undefined} graph
   * @returns {Quad[]} Array of statements
   */
  statementsMatching(
    subject?: Quad_Subject | null | undefined,
    predicate?: Quad_Predicate | null | undefined,
    object?: Quad_Object | null | undefined,
    graph?: Quad_Graph | null | undefined,
  ): Statement[] {
    return this.internalStore.statementsMatching(
      subject,
      predicate,
      object,
      graph,
    );
  }

  /**
   * RDF/JS terms matching the first wildcard in the provided quad pattern
   *
   * @param {Quad_Subject|null|undefined} subject
   * @param {Quad_Predicate|null|undefined} predicate
   * @param {Quad_Object|null|undefined} object
   * @param {Quad_Graph|null|undefined} graph
   * @returns {Term[]} Array of terms
   */
  each(
    subject?: Quad_Subject | null | undefined,
    predicate?: Quad_Predicate | null | undefined,
    object?: Quad_Object | null | undefined,
    graph?: Quad_Graph | null | undefined,
  ): Term[] {
    const statements = this.statementsMatching(
      subject,
      predicate,
      object,
      graph,
    );
    if (!subject) {
      return statements.map((statement) => statement.subject);
    } else if (!predicate) {
      return statements.map((statement) => statement.predicate);
    } else if (!object) {
      return statements.map((statement) => statement.object);
    } else if (!graph) {
      return statements.map((statement) => statement.graph);
    }
    throw new Error("No wildcard specified");
  }

  /**
   * Any one RDF/JS term matching the first wildcard in the provided quad pattern
   *
   * @param {Quad_Subject|null|undefined} subject
   * @param {Quad_Predicate|null|undefined} predicate
   * @param {Quad_Object|null|undefined} object
   * @param {Quad_Graph|null|undefined} graph
   * @returns {Term | null} RDF/JS term
   */
  any(
    subject?: Quad_Subject | null | undefined,
    predicate?: Quad_Predicate | null | undefined,
    object?: Quad_Object | null | undefined,
    graph?: Quad_Graph | null | undefined,
  ): Term | null {
    const justOne = true;
    const statements = this.internalStore.statementsMatching(
      subject,
      predicate,
      object,
      graph,
      justOne,
    );
    if (statements.length === 0) return null;
    if (!subject) {
      return statements[0].subject;
    } else if (!predicate) {
      return statements[0].predicate;
    } else if (!object) {
      return statements[0].object;
    } else if (!graph) {
      return statements[0].graph;
    }
    throw new Error("No wildcard specified");
  }

  /**
   * Value of any one RDF/JS term matching the first wildcard in the provided quad pattern
   *
   * @param {Quad_Subject|null|undefined} subject
   * @param {Quad_Predicate|null|undefined} predicate
   * @param {Quad_Object|null|undefined} object
   * @param {Quad_Graph|null|undefined} graph
   * @returns {string | undefined} value of RDF/JS term
   */
  anyValue(
    subject?: Quad_Subject | null | undefined,
    predicate?: Quad_Predicate | null | undefined,
    object?: Quad_Object | null | undefined,
    graph?: Quad_Graph | null | undefined,
  ): string | undefined {
    return this.any(subject, predicate, object, graph)?.value;
  }

  /**
   * Create a query to fetch information from a user's preferences file
   * 
   * @param webId 
   * @param preferencesDoc 
   * @returns {PreferencesQuery} PreferencesQuery instance. See [@solid-data-modules/rdflib-utils
](https://solid-contrib.github.io/data-modules/rdflib-utils/classes/index.PreferencesQuery.html)
   */
  preferencesQuery(
    webId: string | NamedNode,
    preferencesDoc: string | NamedNode,
  ): PreferencesQuery {
    if (typeof webId === "string") webId = sym(webId);
    if (typeof preferencesDoc === "string")
      preferencesDoc = sym(preferencesDoc);
    return new PreferencesQuery(this.internalStore, webId, preferencesDoc);
  }

  /**
   * Create a query to fetch information from a user's profile document
   * 
   * @param webId 
   * @returns {ProfileQuery} ProfileQuery instance. See [@solid-data-modules/rdflib-utils
](https://solid-contrib.github.io/data-modules/rdflib-utils/classes/index.ProfileQuery.html)
   */
  profileQuery(webId: string | NamedNode): ProfileQuery {
    if (typeof webId === "string") webId = sym(webId);
    return new ProfileQuery(webId, this.internalStore);
  }
}

export interface PodOsModule<T> {
  readonly default: new (config: ModuleConfig) => T;
}
